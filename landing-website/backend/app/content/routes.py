from __future__ import annotations

import secrets
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import FileResponse
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.jwt import access_token_from_request, decode_token_by_type, security
from app.config import settings
from app.content.schemas import (
    ArticleCommentAdminListResponse,
    ArticleCommentAdminResponse,
    AdminInsightArticleListResponse,
    ArticleCommentCreate,
    ArticleCommentListResponse,
    ArticleCommentModerationPayload,
    ArticleCommentResponse,
    DeleteInsightArticleResponse,
    InsightArticleListResponse,
    InsightArticleResponse,
    ManagedInsightArticlePayload,
    ManagedInsightArticleResponse,
    SupportedContentLocale,
)
from app.content.store import content_store, utc_now_iso
from app.database.connection import get_db
from app.database.models import ArticleComment, User
from app.admin.access import is_primary_admin


router = APIRouter(prefix="/content", tags=["内容发布"])
PUBLIC_ASSET_MEDIA_TYPES = {
    ".gif": "image/gif",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
    ".png": "image/png",
    ".srt": "application/x-subrip",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
}


def _comment_response(comment: ArticleComment) -> ArticleCommentResponse:
    created_at = comment.created_at.isoformat() if comment.created_at else utc_now_iso()
    if comment.created_at and comment.created_at.tzinfo is None:
        created_at = f"{created_at}Z"

    return ArticleCommentResponse(
        id=comment.id,
        slug=comment.slug,
        locale=comment.locale,
        authorName=comment.author_name,
        body=comment.body,
        createdAt=created_at,
    )


def _comment_admin_response(comment: ArticleComment) -> ArticleCommentAdminResponse:
    status_value = comment.status if comment.status in {"pending", "approved", "hidden"} else "pending"
    return ArticleCommentAdminResponse(
        **_comment_response(comment).model_dump(),
        email=comment.email,
        status=status_value,
    )


def _request_ip(request: Request) -> str | None:
    if request.client is None:
        return None
    return request.client.host


async def _resolve_admin_user(
    request: Request,
    db: AsyncSession,
    credentials: Optional[HTTPAuthorizationCredentials],
) -> User | None:
    token = access_token_from_request(request, credentials)
    if token is None:
        return None

    payload = decode_token_by_type(token, "access")
    if payload is None:
        return None

    user_id = payload.get("sub")
    try:
        user_id_int = int(user_id)
    except (TypeError, ValueError):
        return None

    result = await db.execute(select(User).where(User.id == user_id_int))
    user = result.scalar_one_or_none()
    if user and user.is_active and is_primary_admin(user):
        return user
    return None


async def require_content_admin(
    request: Request,
    db: AsyncSession = Depends(get_db),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    content_token: Optional[str] = Header(default=None, alias="X-Content-Admin-Token"),
):
    configured_token = settings.CONTENT_ADMIN_TOKEN.strip()
    provided_token = (content_token or "").strip()

    if configured_token and provided_token and secrets.compare_digest(configured_token, provided_token):
        return {"mode": "token"}

    admin_user = await _resolve_admin_user(request, db, credentials)
    if admin_user is not None:
        return {"mode": "session", "user_id": admin_user.id}

    detail = (
        "invalid content admin token"
        if configured_token
        else "admin authentication required or configure CONTENT_ADMIN_TOKEN"
    )
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


@router.get("/articles", response_model=InsightArticleListResponse)
async def list_articles(
    locale: SupportedContentLocale = Query("en"),
):
    items = content_store.list_published_articles(locale)
    return InsightArticleListResponse(
        items=[InsightArticleResponse(**item) for item in items],
        locale=locale,
        total=len(items),
        asOf=utc_now_iso(),
    )


@router.get("/articles/{slug}", response_model=InsightArticleResponse)
async def get_article(
    slug: str,
    locale: SupportedContentLocale = Query("en"),
):
    article = content_store.get_published_article(slug, locale)
    if article is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="article not found")
    return InsightArticleResponse(**article)


@router.get("/articles/{slug}/comments", response_model=ArticleCommentListResponse)
async def list_article_comments(
    slug: str,
    locale: SupportedContentLocale = Query("en"),
    db: AsyncSession = Depends(get_db),
):
    article = content_store.get_published_article(slug, locale)
    if article is None or not article.get("commentsEnabled", False):
        return ArticleCommentListResponse(items=[], total=0, asOf=utc_now_iso())

    result = await db.execute(
        select(ArticleComment)
        .where(
            ArticleComment.slug == slug,
            ArticleComment.locale == locale,
            ArticleComment.status == "approved",
        )
        .order_by(ArticleComment.created_at.asc(), ArticleComment.id.asc())
    )
    items = [_comment_response(comment) for comment in result.scalars().all()]
    return ArticleCommentListResponse(items=items, total=len(items), asOf=utc_now_iso())


@router.post("/articles/{slug}/comments", response_model=ArticleCommentResponse, status_code=status.HTTP_201_CREATED)
async def create_article_comment(
    slug: str,
    payload: ArticleCommentCreate,
    request: Request,
    locale: SupportedContentLocale = Query("en"),
    db: AsyncSession = Depends(get_db),
):
    article = content_store.get_published_article(slug, locale)
    if article is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="article not found")
    if not article.get("commentsEnabled", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="comments are not enabled for this article")
    if (payload.website or "").strip():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="comment rejected")

    body = payload.body.strip()
    author_name = payload.authorName.strip()
    if not body or not author_name:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="comment author and body are required")

    comment = ArticleComment(
        slug=slug,
        locale=locale,
        author_name=author_name,
        email=(payload.email or "").strip() or None,
        body=body,
        status="pending",
        ip=_request_ip(request),
        user_agent=(request.headers.get("user-agent") or "")[:255] or None,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return _comment_response(comment)


@router.get("/admin/comments", response_model=ArticleCommentAdminListResponse)
async def list_admin_comments(
    comment_status: Optional[str] = Query("pending", alias="status"),
    slug: Optional[str] = Query(None),
    locale: Optional[SupportedContentLocale] = Query(None),
    limit: int = Query(100, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _admin=Depends(require_content_admin),
):
    allowed_statuses = {"pending", "approved", "hidden"}
    filters = []

    if comment_status and comment_status != "all":
        if comment_status not in allowed_statuses:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="invalid comment status")
        filters.append(ArticleComment.status == comment_status)
    if slug:
        filters.append(ArticleComment.slug == slug)
    if locale:
        filters.append(ArticleComment.locale == locale)

    query = select(ArticleComment).order_by(ArticleComment.created_at.desc(), ArticleComment.id.desc()).limit(limit)
    if filters:
        query = query.where(*filters)

    result = await db.execute(query)
    items = [_comment_admin_response(comment) for comment in result.scalars().all()]
    return ArticleCommentAdminListResponse(items=items, total=len(items), asOf=utc_now_iso())


@router.patch("/admin/comments/{comment_id}", response_model=ArticleCommentAdminResponse)
async def moderate_admin_comment(
    comment_id: int,
    payload: ArticleCommentModerationPayload,
    db: AsyncSession = Depends(get_db),
    _admin=Depends(require_content_admin),
):
    result = await db.execute(select(ArticleComment).where(ArticleComment.id == comment_id))
    comment = result.scalar_one_or_none()
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="comment not found")

    comment.status = payload.status
    await db.commit()
    await db.refresh(comment)
    return _comment_admin_response(comment)


@router.get("/assets/{asset_path:path}")
async def get_content_asset(asset_path: str):
    safe_parts = [part for part in asset_path.split("/") if part and part not in {".", ".."}]
    if len(safe_parts) != len([part for part in asset_path.split("/") if part]):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="asset not found")

    root = content_store.path.parent / "content_assets"
    target = (root / Path(*safe_parts)).resolve()
    root_resolved = root.resolve()
    if root_resolved not in target.parents and target != root_resolved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="asset not found")
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="asset not found")

    media_type = PUBLIC_ASSET_MEDIA_TYPES.get(target.suffix.lower())
    if media_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="asset not found")

    return FileResponse(
        target,
        media_type=media_type,
        headers={"X-Robots-Tag": "noindex, nofollow, noarchive"},
    )


@router.get("/admin/articles", response_model=AdminInsightArticleListResponse)
async def list_admin_articles(
    _admin=Depends(require_content_admin),
):
    items = content_store.list_all_articles()
    return AdminInsightArticleListResponse(
        items=[ManagedInsightArticleResponse(**item) for item in items],
        total=len(items),
        asOf=utc_now_iso(),
    )


@router.post("/admin/articles/upsert", response_model=ManagedInsightArticleResponse)
async def upsert_admin_article(
    payload: ManagedInsightArticlePayload,
    _admin=Depends(require_content_admin),
):
    saved = await content_store.upsert_article(payload)
    return ManagedInsightArticleResponse(**saved)


@router.post("/admin/research/articles/upsert", response_model=ManagedInsightArticleResponse)
async def upsert_admin_research_article(
    payload: ManagedInsightArticlePayload,
    _admin=Depends(require_content_admin),
):
    saved = await content_store.upsert_article(payload)
    return ManagedInsightArticleResponse(**saved)


@router.delete("/admin/articles/{slug}", response_model=DeleteInsightArticleResponse)
async def delete_admin_article(
    slug: str,
    locale: SupportedContentLocale = Query("en"),
    _admin=Depends(require_content_admin),
):
    deleted = await content_store.delete_article(slug, locale)
    return DeleteInsightArticleResponse(deleted=deleted, slug=slug, locale=locale)

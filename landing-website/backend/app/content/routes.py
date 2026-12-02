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
    if user and user.is_active and bool(getattr(user, "is_admin", False)):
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

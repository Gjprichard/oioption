from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config import settings
from app.content.schemas import ManagedInsightArticlePayload, SupportedContentLocale


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def utc_today() -> str:
    return datetime.now(timezone.utc).date().isoformat()


class ContentStore:
    def __init__(self) -> None:
        self.path = Path(settings.CONTENT_STORAGE_PATH)
        self._lock = asyncio.Lock()

    def _ensure_store_file(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self.path.write_text(
                json.dumps({"version": 1, "articles": []}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )

    def _load(self) -> dict[str, Any]:
        self._ensure_store_file()
        raw = self.path.read_text(encoding="utf-8").strip()
        if not raw:
            return {"version": 1, "articles": []}

        payload = json.loads(raw)
        if not isinstance(payload, dict):
            return {"version": 1, "articles": []}

        payload.setdefault("version", 1)
        payload.setdefault("articles", [])
        if not isinstance(payload["articles"], list):
            payload["articles"] = []
        return payload

    def _save(self, payload: dict[str, Any]) -> None:
        self._ensure_store_file()
        self.path.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    @staticmethod
    def _sort_articles(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return sorted(
            items,
            key=lambda item: (
                item.get("publishedAt") or "",
                item.get("updatedAt") or "",
                item.get("slug") or "",
            ),
            reverse=True,
        )

    @staticmethod
    def _public_shape(item: dict[str, Any]) -> dict[str, Any]:
        return {
            "slug": item["slug"],
            "title": item["title"],
            "description": item["description"],
            "publishedAt": item["publishedAt"],
            "updatedAt": item.get("updatedAt"),
            "author": item["author"],
            "authorSlug": item.get("authorSlug"),
            "category": item["category"],
            "readTime": item["readTime"],
            "heroEyebrow": item["heroEyebrow"],
            "intro": item.get("intro", []),
            "marketStance": item.get("marketStance"),
            "stanceConfidence": item.get("stanceConfidence"),
            "sections": item.get("sections", []),
            "takeawayTitle": item["takeawayTitle"],
            "takeaways": item.get("takeaways", []),
            "relatedPages": item.get("relatedPages", []),
            "pillar": item.get("pillar", "daily_research"),
            "commentsEnabled": item.get("commentsEnabled", False),
            "requiresEditorialReview": item.get("requiresEditorialReview", False),
            "reportType": item.get("reportType", "Market Research Brief"),
            "primaryTopicCluster": item.get("primaryTopicCluster"),
            "topicClusters": item.get("topicClusters", []),
            "topicalKeywords": item.get("topicalKeywords", []),
            "sourceLanguage": item.get("sourceLanguage", "en"),
            "translationStatus": item.get("translationStatus", "original"),
            "reviewStatus": item.get("reviewStatus", "needs_review"),
            "reviewedBy": item.get("reviewedBy"),
            "reviewedAt": item.get("reviewedAt"),
            "approvalNotes": item.get("approvalNotes"),
            "methodologyTitle": item.get("methodologyTitle"),
            "methodology": item.get("methodology", []),
            "citationsTitle": item.get("citationsTitle"),
            "disclaimerTitle": item.get("disclaimerTitle"),
            "disclaimer": item.get("disclaimer", []),
            "citations": item.get("citations", []),
            "charts": item.get("charts", []),
            "locale": item.get("locale", "en"),
        }

    def list_published_articles(self, locale: SupportedContentLocale) -> list[dict[str, Any]]:
        payload = self._load()
        records = [
            item
            for item in payload["articles"]
            if isinstance(item, dict) and item.get("status", "published") == "published"
        ]

        if locale == "en":
            english_items = [self._public_shape(item) for item in records if item.get("locale", "en") == "en"]
            return self._sort_articles(english_items)

        merged: dict[str, dict[str, Any]] = {}

        for item in records:
            if item.get("locale", "en") == "en":
                merged[item["slug"]] = self._public_shape(item)

        for item in records:
            if item.get("locale") == locale:
                merged[item["slug"]] = self._public_shape(item)

        return self._sort_articles(list(merged.values()))

    def get_published_article(self, slug: str, locale: SupportedContentLocale) -> dict[str, Any] | None:
        payload = self._load()
        records = [
            item
            for item in payload["articles"]
            if isinstance(item, dict)
            and item.get("slug") == slug
            and item.get("status", "published") == "published"
        ]

        if locale != "en":
            for item in records:
                if item.get("locale") == locale:
                    return self._public_shape(item)

        for item in records:
            if item.get("locale", "en") == "en":
                return self._public_shape(item)

        return None

    def list_all_articles(self) -> list[dict[str, Any]]:
        payload = self._load()
        records = [item for item in payload["articles"] if isinstance(item, dict)]
        normalized = []
        for item in records:
            copy = dict(item)
            copy.setdefault("locale", "en")
            copy.setdefault("status", "published")
            copy.setdefault("updatedAt", None)
            copy.setdefault("savedAt", "")
            copy.setdefault("authorSlug", None)
            copy.setdefault("marketStance", None)
            copy.setdefault("stanceConfidence", None)
            copy.setdefault("pillar", "daily_research")
            copy.setdefault("commentsEnabled", False)
            copy.setdefault("requiresEditorialReview", False)
            copy.setdefault("reportType", "Market Research Brief")
            copy.setdefault("primaryTopicCluster", None)
            copy.setdefault("topicClusters", [])
            copy.setdefault("topicalKeywords", [])
            copy.setdefault("sourceLanguage", "en")
            copy.setdefault("translationStatus", "original")
            copy.setdefault("reviewStatus", "needs_review")
            copy.setdefault("reviewedBy", None)
            copy.setdefault("reviewedAt", None)
            copy.setdefault("approvalNotes", None)
            copy.setdefault("methodologyTitle", None)
            copy.setdefault("methodology", [])
            copy.setdefault("citationsTitle", None)
            copy.setdefault("disclaimerTitle", None)
            copy.setdefault("disclaimer", [])
            copy.setdefault("citations", [])
            copy.setdefault("charts", [])
            normalized.append(copy)
        return self._sort_articles(normalized)

    async def upsert_article(self, article: ManagedInsightArticlePayload) -> dict[str, Any]:
        async with self._lock:
            payload = self._load()
            records = [item for item in payload["articles"] if isinstance(item, dict)]

            saved_at = utc_now_iso()
            article_data = article.model_dump()
            article_data["updatedAt"] = article.updatedAt or utc_today()
            article_data["savedAt"] = saved_at

            replaced = False
            for index, existing in enumerate(records):
                if existing.get("slug") == article.slug and existing.get("locale", "en") == article.locale:
                    records[index] = article_data
                    replaced = True
                    break

            if not replaced:
                records.append(article_data)

            payload["articles"] = records
            self._save(payload)
            return article_data

    async def delete_article(self, slug: str, locale: SupportedContentLocale) -> bool:
        async with self._lock:
            payload = self._load()
            before = len(payload["articles"])
            payload["articles"] = [
                item
                for item in payload["articles"]
                if not (
                    isinstance(item, dict)
                    and item.get("slug") == slug
                    and item.get("locale", "en") == locale
                )
            ]
            deleted = len(payload["articles"]) != before
            if deleted:
                self._save(payload)
            return deleted


content_store = ContentStore()

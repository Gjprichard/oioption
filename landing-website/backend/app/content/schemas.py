from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


SupportedContentLocale = Literal["zh", "en", "ko", "ja", "es", "fr", "ru", "pt"]
ArticleStatus = Literal["draft", "published"]
ArticleCommentStatus = Literal["pending", "approved", "hidden"]
ReviewStatus = Literal["needs_review", "approved", "changes_requested"]
TranslationStatus = Literal["original", "localized", "hybrid_review_required"]
InsightPillar = Literal["daily_research", "us_equity_research", "macro", "trading_cognition"]
ResearchStance = Literal["long", "short", "neutral"]
TopicClusterKey = Literal[
    "crypto-options",
    "bitcoin-options",
    "ethereum-options",
    "us-equity-options",
    "institutional-crypto-execution",
    "institutional-crypto-options",
]


class InsightSectionPayload(BaseModel):
    heading: str = Field(..., min_length=1, max_length=200)
    paragraphs: list[str] = Field(default_factory=list)
    bullets: Optional[list[str]] = None


class InsightRelatedPagePayload(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    href: str = Field(..., min_length=1, max_length=255)


class InsightCitationPayload(BaseModel):
    label: str = Field(..., min_length=1, max_length=200)
    href: str = Field(..., min_length=1, max_length=500)


class InsightChartPayload(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    description: str = Field(..., min_length=1, max_length=320)
    imageUrl: str = Field(..., min_length=1, max_length=500)
    alt: str = Field(..., min_length=1, max_length=320)


class InsightArticlePayload(BaseModel):
    slug: str = Field(..., min_length=1, max_length=160)
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=320)
    publishedAt: str = Field(..., min_length=10, max_length=10)
    updatedAt: Optional[str] = Field(default=None, min_length=10, max_length=10)
    author: str = Field(..., min_length=1, max_length=120)
    authorSlug: Optional[str] = Field(default=None, min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=120)
    readTime: str = Field(..., min_length=1, max_length=40)
    heroEyebrow: str = Field(..., min_length=1, max_length=80)
    intro: list[str] = Field(default_factory=list)
    marketStance: Optional[ResearchStance] = None
    stanceConfidence: Optional[int] = Field(default=None, ge=0, le=100)
    sections: list[InsightSectionPayload] = Field(default_factory=list)
    takeawayTitle: str = Field(..., min_length=1, max_length=120)
    takeaways: list[str] = Field(default_factory=list)
    relatedPages: list[InsightRelatedPagePayload] = Field(default_factory=list)
    pillar: InsightPillar = "daily_research"
    commentsEnabled: bool = False
    requiresEditorialReview: bool = False
    reportType: str = Field(default="Market Research Brief", min_length=1, max_length=120)
    primaryTopicCluster: Optional[TopicClusterKey] = None
    topicClusters: list[TopicClusterKey] = Field(default_factory=list)
    topicalKeywords: list[str] = Field(default_factory=list)
    sourceLanguage: SupportedContentLocale = "en"
    translationStatus: TranslationStatus = "original"
    reviewStatus: ReviewStatus = "needs_review"
    reviewedBy: Optional[str] = Field(default=None, min_length=1, max_length=120)
    reviewedAt: Optional[str] = Field(default=None, min_length=10, max_length=40)
    approvalNotes: Optional[str] = Field(default=None, min_length=1, max_length=500)
    methodologyTitle: Optional[str] = Field(default=None, min_length=1, max_length=120)
    methodology: list[str] = Field(default_factory=list)
    citationsTitle: Optional[str] = Field(default=None, min_length=1, max_length=120)
    disclaimerTitle: Optional[str] = Field(default=None, min_length=1, max_length=120)
    disclaimer: list[str] = Field(default_factory=list)
    citations: list[InsightCitationPayload] = Field(default_factory=list)
    charts: list[InsightChartPayload] = Field(default_factory=list)


class ManagedInsightArticlePayload(InsightArticlePayload):
    locale: SupportedContentLocale = "en"
    status: ArticleStatus = "published"

    @model_validator(mode="after")
    def validate_publication_rules(self) -> "ManagedInsightArticlePayload":
        if self.reviewStatus == "approved" and (not self.reviewedBy or not self.reviewedAt):
            raise ValueError("approved research articles must include reviewedBy and reviewedAt")

        if self.status != "published":
            return self

        if self.reviewStatus != "approved":
            raise ValueError("published research articles must be approved before release")
        if not self.citations:
            raise ValueError("published research articles must include citations")
        if not self.methodology:
            raise ValueError("published research articles must include methodology notes")
        if not self.disclaimer:
            raise ValueError("published research articles must include a disclosure section")
        if self.locale != self.sourceLanguage and self.translationStatus != "localized":
            raise ValueError("published localized research articles must be fully localized before release")
        return self


class ManagedInsightArticleResponse(ManagedInsightArticlePayload):
    savedAt: str


class InsightArticleResponse(InsightArticlePayload):
    locale: SupportedContentLocale = "en"


class InsightArticleListResponse(BaseModel):
    items: list[InsightArticleResponse]
    locale: SupportedContentLocale
    total: int
    asOf: str


class AdminInsightArticleListResponse(BaseModel):
    items: list[ManagedInsightArticleResponse]
    total: int
    asOf: str


class DeleteInsightArticleResponse(BaseModel):
    deleted: bool
    slug: str
    locale: SupportedContentLocale


class ArticleCommentCreate(BaseModel):
    authorName: str = Field(..., min_length=1, max_length=80)
    email: Optional[str] = Field(default=None, max_length=255)
    body: str = Field(..., min_length=2, max_length=2000)
    website: Optional[str] = Field(default=None, max_length=255)


class ArticleCommentResponse(BaseModel):
    id: int
    slug: str
    locale: SupportedContentLocale
    authorName: str
    body: str
    createdAt: str


class ArticleCommentListResponse(BaseModel):
    items: list[ArticleCommentResponse]
    total: int
    asOf: str


class ArticleCommentAdminResponse(ArticleCommentResponse):
    email: Optional[str] = None
    status: ArticleCommentStatus


class ArticleCommentAdminListResponse(BaseModel):
    items: list[ArticleCommentAdminResponse]
    total: int
    asOf: str


class ArticleCommentModerationPayload(BaseModel):
    status: ArticleCommentStatus

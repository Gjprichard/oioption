from __future__ import annotations

from typing import cast

from app.content.schemas import SupportedContentLocale


SUPPORTED_LOCALIZATION_LOCALES: tuple[SupportedContentLocale, ...] = (
    "zh",
    "en",
    "ko",
    "ja",
    "es",
    "fr",
    "ru",
    "pt",
)


def parse_content_locales(raw: str | None, default: str = "en") -> list[SupportedContentLocale]:
    source = raw or default
    locales: list[SupportedContentLocale] = []
    for item in source.split(","):
        locale = item.strip().lower()
        if not locale:
            continue
        if locale not in SUPPORTED_LOCALIZATION_LOCALES:
            supported = ", ".join(SUPPORTED_LOCALIZATION_LOCALES)
            raise ValueError(f"Unsupported content locale '{locale}'. Supported locales: {supported}")
        if locale not in locales:
            locales.append(cast(SupportedContentLocale, locale))
    return locales or ["en"]

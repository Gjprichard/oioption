from __future__ import annotations

import re
from datetime import date
from typing import Literal


ResearchStance = Literal["long", "short", "neutral"]
MIN_RESEARCH_BODY_UNITS = 3000
AUTHOR_SLUGS = ("richard_hardwell", "heidegger_softstrong")


def research_body_units(parts: list[str], locale: str) -> int:
    text = " ".join(part.strip() for part in parts if part and part.strip())
    if locale in {"zh", "ko", "ja"}:
        return sum(1 for character in text if not character.isspace())
    return len(re.findall(r"\b[\w][\w'’-]*\b", text, flags=re.UNICODE))


def assert_minimum_research_length(parts: list[str], locale: str, minimum: int = MIN_RESEARCH_BODY_UNITS) -> int:
    units = research_body_units(parts, locale)
    if units < minimum:
        raise ValueError(f"research article is below the {minimum}-unit minimum: {units} ({locale})")
    return units


def daily_author_slug(as_of: date) -> str:
    return AUTHOR_SLUGS[as_of.toordinal() % len(AUTHOR_SLUGS)]


def research_read_time(parts: list[str], locale: str) -> str:
    minutes = max(8, round(research_body_units(parts, locale) / 220))
    labels = {
        "en": f"{minutes} min read",
        "zh": f"约 {minutes} 分钟阅读",
        "ko": f"약 {minutes}분 읽기",
        "ja": f"約 {minutes}分",
        "es": f"lectura de {minutes} min",
        "fr": f"lecture de {minutes} min",
        "ru": f"чтение {minutes} мин",
        "pt": f"leitura de {minutes} min",
    }
    return labels.get(locale, labels["en"])


def stance_from_scores(bull_score: float, bear_score: float, neutral_band: float = 1.0) -> ResearchStance:
    difference = bull_score - bear_score
    if difference > neutral_band:
        return "long"
    if difference < -neutral_band:
        return "short"
    return "neutral"

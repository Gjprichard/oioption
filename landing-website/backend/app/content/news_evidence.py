from __future__ import annotations

import asyncio
import html
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
from xml.etree import ElementTree

import httpx


MAX_NEWS_AGE = timedelta(hours=24)
MAX_FUTURE_SKEW = timedelta(minutes=5)
TRUSTED_SOURCES = {
    "associated press": "AP",
    "ap news": "AP",
    "bloomberg": "Bloomberg",
    "cnbc": "CNBC",
    "federal reserve": "Federal Reserve",
    "reuters": "Reuters",
    "sec": "SEC",
    "u.s. securities and exchange commission": "SEC",
}
NEWS_FEEDS = (
    ("Federal Reserve", "https://www.federalreserve.gov/feeds/press_all.xml"),
    ("SEC", "https://www.sec.gov/news/pressreleases.rss"),
    (
        "Google News",
        "https://news.google.com/rss/search?q=site%3Areuters.com%20bitcoin%20OR%20ethereum%20OR%20crypto%20OR%20Federal%20Reserve%20when%3A1d&hl=en-US&gl=US&ceid=US%3Aen",
    ),
    (
        "Google News",
        "https://news.google.com/rss/search?q=site%3Abloomberg.com%20bitcoin%20OR%20ethereum%20OR%20crypto%20OR%20markets%20when%3A1d&hl=en-US&gl=US&ceid=US%3Aen",
    ),
    (
        "Google News",
        "https://news.google.com/rss/search?q=site%3Acnbc.com%20bitcoin%20OR%20ethereum%20OR%20crypto%20OR%20Federal%20Reserve%20when%3A1d&hl=en-US&gl=US&ceid=US%3Aen",
    ),
    (
        "Google News",
        "https://news.google.com/rss/search?q=site%3Areuters.com%20White%20House%20OR%20election%20OR%20tariff%20OR%20sanction%20OR%20geopolitical%20when%3A1d&hl=en-US&gl=US&ceid=US%3Aen",
    ),
    (
        "Google News",
        "https://news.google.com/rss/search?q=site%3Aapnews.com%20White%20House%20OR%20election%20OR%20tariff%20OR%20sanction%20when%3A1d&hl=en-US&gl=US&ceid=US%3Aen",
    ),
)
RELEVANT_TERMS = (
    "bitcoin",
    "btc",
    "crypto",
    "ethereum",
    "ether",
    "federal reserve",
    "fed ",
    "interest rate",
    "inflation",
    "treasury",
    "sec ",
    "regulation",
    "etf",
    "white house",
    "election",
    "tariff",
    "sanction",
    "geopolit",
)


@dataclass(frozen=True)
class NewsEvidence:
    source: str
    title: str
    url: str
    published_at: datetime
    fetched_at: datetime
    topic: str

    def metadata(self) -> dict[str, str]:
        return {
            "source": self.source,
            "title": self.title,
            "url": self.url,
            "publishedAt": self.published_at.isoformat(),
            "fetchedAt": self.fetched_at.isoformat(),
            "topic": self.topic,
        }


def _clean(value: str | None, limit: int = 300) -> str:
    normalized = html.unescape(re.sub(r"\s+", " ", (value or "").strip()))
    return normalized[:limit].strip()


def _child_text(element: ElementTree.Element, *names: str) -> str:
    wanted = {name.casefold() for name in names}
    for child in list(element):
        if child.tag.rsplit("}", 1)[-1].casefold() in wanted:
            return _clean(child.text or child.attrib.get("href"))
    return ""


def _published_at(raw: str) -> datetime | None:
    if not raw:
        return None
    try:
        parsed = parsedate_to_datetime(raw)
    except (TypeError, ValueError):
        try:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except ValueError:
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _canonical_source(raw: str, feed_label: str) -> str | None:
    candidate = _clean(raw, 100).casefold()
    if not candidate and feed_label != "Google News":
        candidate = feed_label.casefold()
    for marker, canonical in TRUSTED_SOURCES.items():
        if candidate == marker or candidate.startswith(f"{marker} ") or candidate.startswith(f"{marker}."):
            return canonical
    return None


def _topic(title: str) -> str | None:
    lower = f" {title.casefold()} "
    if not any(term in lower for term in RELEVANT_TERMS):
        return None
    if any(term in lower for term in ("fed ", "federal reserve", "interest rate", "inflation", "treasury")):
        return "macro"
    if any(term in lower for term in ("sec ", "regulation", "white house", "election", "tariff", "sanction", "geopolit")):
        return "policy"
    return "crypto"


def parse_news_feed(feed_label: str, raw_xml: str, fetched_at: datetime) -> list[NewsEvidence]:
    root = ElementTree.fromstring(raw_xml)
    entries = [item for item in root.iter() if item.tag.rsplit("}", 1)[-1].casefold() in {"item", "entry"}]
    evidence: list[NewsEvidence] = []
    for entry in entries[:24]:
        title = _child_text(entry, "title")
        url = _child_text(entry, "link")
        source = _canonical_source(_child_text(entry, "source"), feed_label)
        published_at = _published_at(_child_text(entry, "pubDate", "published", "updated"))
        topic = _topic(f"{source or ''} {title}")
        parsed_url = urlparse(url)
        if not title or source is None or published_at is None or topic is None:
            continue
        if parsed_url.scheme != "https" or not parsed_url.netloc:
            continue
        age = fetched_at - published_at
        if age < -MAX_FUTURE_SKEW or age > MAX_NEWS_AGE:
            continue
        evidence.append(
            NewsEvidence(
                source=source,
                title=title,
                url=url,
                published_at=published_at,
                fetched_at=fetched_at,
                topic=topic,
            )
        )
    return evidence


async def fetch_current_news(client: httpx.AsyncClient, now: datetime | None = None) -> list[NewsEvidence]:
    fetched_at = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    responses = await asyncio.gather(*(client.get(url) for _, url in NEWS_FEEDS), return_exceptions=True)
    candidates: list[NewsEvidence] = []
    for (label, _), response in zip(NEWS_FEEDS, responses):
        if isinstance(response, BaseException):
            continue
        try:
            response.raise_for_status()
            candidates.extend(parse_news_feed(label, response.text, fetched_at))
        except (httpx.HTTPError, ElementTree.ParseError):
            continue

    seen: set[str] = set()
    selected: list[NewsEvidence] = []
    for item in sorted(candidates, key=lambda candidate: candidate.published_at, reverse=True):
        key = re.sub(r"\W+", " ", item.title.casefold()).strip()
        if not key or key in seen:
            continue
        seen.add(key)
        selected.append(item)
        if len(selected) == 8:
            break
    return selected

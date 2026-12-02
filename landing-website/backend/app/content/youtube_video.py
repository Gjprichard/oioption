from __future__ import annotations

import json
import os
import shutil
import subprocess
import textwrap
import hashlib
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

import httpx
from PIL import Image, ImageDraw, ImageFont

from app.content.protection_report import (
    DailyProtectionReport,
    ProtectionSnapshot,
    _fmt_money,
    _fmt_oi,
    _fmt_pct,
    _fmt_plain_pct,
    _nearest_wall,
    _risk_points,
    _response_points,
)


WIDTH = 1920
HEIGHT = 1080
FPS = 30
WORDS_PER_MINUTE = 132
CHANNEL_URL = "https://www.youtube.com/@OIOption"
MUSIC_LIBRARY_EXTENSIONS = {".aac", ".flac", ".m4a", ".mp3", ".ogg", ".wav"}
DEFAULT_SLIDE_ORDER = (
    "cover",
    "market_pulse",
    "asset_structure",
    "level_proximity",
    "liquidity_walls",
    "volatility_value",
    "expiry_pressure",
    "macro_risk",
    "execution_playbook",
    "close",
)


@dataclass(frozen=True)
class VideoTemplate:
    key: str
    accent: str
    accent_alt: str
    bg: str
    panel: str
    outline: str
    title: str
    cover_subtitle: str
    opening: str
    btc_bridge: str
    eth_bridge: str
    liquidity_bridge: str
    macro_bridge: str
    response_bridge: str
    closing: str
    asset_order: tuple[str, str] = ("BTC", "ETH")
    analysis_lens: str = "market structure"
    title_suffix: str = "Options Market Structure"
    slide_order: tuple[str, ...] = DEFAULT_SLIDE_ORDER


VIDEO_TEMPLATES: tuple[VideoTemplate, ...] = (
    VideoTemplate(
        key="desk-map",
        accent="#69e394",
        accent_alt="#f7c948",
        bg="#06120c",
        panel="#0b1e12",
        outline="#1b5a32",
        title="BTC & ETH Market Structure",
        cover_subtitle="Liquidity walls, support/resistance, IV/RV spread and response measures.",
        opening=(
            "This session focuses on the crypto options market structure for Bitcoin and Ethereum. "
            "The purpose is not to force a forecast. The purpose is to locate spot, identify visible support "
            "and resistance, map the options liquidity walls, and define how a desk should respond if those "
            "levels begin to fail."
        ),
        btc_bridge="Bitcoin is the first risk anchor because it sets the beta and liquidity tone for the rest of the book.",
        eth_bridge="Ethereum remains the higher-beta expression, so the same map has to be read with more sensitivity to liquidity and spread quality.",
        liquidity_bridge="The liquidity wall map is the key visual. These levels are not guaranteed reversal points; they are zones where hedging, rolling and execution sensitivity can increase.",
        macro_bridge="The macro environment is balanced rather than generous. Crypto is still reacting to dollar liquidity, rates expectations, ETF flow data and policy headlines.",
        response_bridge="The response is conditional rather than predictive.",
        closing=(
            "The summary is simple. As long as spot stays inside the current map, execution discipline matters more "
            "than directional conviction. If spot breaks the map with volume and volatility expansion, the desk should "
            "reduce exposure, move protection closer to the active zone, or wait for spreads to normalize before adding risk."
        ),
    ),
    VideoTemplate(
        key="risk-committee",
        accent="#7ad7ff",
        accent_alt="#ffb86b",
        bg="#061018",
        panel="#0a1b28",
        outline="#1f5f79",
        title="Options Risk Committee Brief",
        cover_subtitle="Support, resistance, liquidity walls, volatility pricing and execution risk.",
        opening=(
            "This is a risk-committee style read of BTC and ETH options. The question is not whether the market "
            "sounds bullish or bearish. The question is where the book is vulnerable, where liquidity is concentrated, "
            "and where protection becomes attractive, fair, or already too expensive."
        ),
        btc_bridge="Bitcoin defines the first layer of market risk because it carries the deepest options liquidity and the cleanest institutional reference points.",
        eth_bridge="Ethereum is the second layer. It can recover quickly when BTC is stable, but it can also lose depth faster when beta turns negative.",
        liquidity_bridge="Open-interest walls should be treated as decision zones. They matter most when price approaches them with volume, quote quality and volatility confirmation.",
        macro_bridge="Macro is not a separate story here. It enters the trade through liquidity, funding conditions, ETF flows, policy headlines and the speed of implied-volatility repricing.",
        response_bridge="The desk response should be staged before the market tests the level.",
        closing=(
            "The practical conclusion is to separate price levels from execution quality. A good level with poor liquidity "
            "can still be a bad trade. A clean break with improving volume and controlled spreads deserves respect."
        ),
        asset_order=("ETH", "BTC"),
    ),
    VideoTemplate(
        key="execution-ledger",
        accent="#f0d36a",
        accent_alt="#70d6a3",
        bg="#120f07",
        panel="#211a0c",
        outline="#6b5220",
        title="Crypto Options Execution Ledger",
        cover_subtitle="Where structure, volatility and liquidity decide execution quality.",
        opening=(
            "This brief starts from execution. For a large book, the cost of being wrong is not only price movement. "
            "It is also paying for protection after the spread has widened, hedging after liquidity has disappeared, "
            "or adding risk into a level that no longer has confirmation."
        ),
        btc_bridge="Bitcoin is where the execution ledger starts because BTC levels usually define whether the broader crypto tape has structure or stress.",
        eth_bridge="Ethereum is where slippage risk needs more attention. ETH can look orderly until BTC structure fails, then quotes can move quickly.",
        liquidity_bridge="Liquidity walls are useful because they show where the market has already built positioning. The desk still needs confirmation before treating them as support or resistance.",
        macro_bridge="The macro tape is a constraint on execution quality. Rates, the dollar, ETF flows and policy headlines can change realized volatility faster than option markets reprice.",
        response_bridge="The right response is to predefine when to protect, when to wait, and when to avoid paying through poor liquidity.",
        closing=(
            "The key is not to predict every tick. The key is to know where the market structure changes, and to avoid "
            "being forced into an expensive trade after volatility and spreads have already moved."
        ),
        analysis_lens="execution quality",
        title_suffix="Execution Ledger",
        slide_order=(
            "cover",
            "execution_playbook",
            "market_pulse",
            "asset_structure",
            "liquidity_walls",
            "level_proximity",
            "volatility_value",
            "expiry_pressure",
            "macro_risk",
            "close",
        ),
    ),
    VideoTemplate(
        key="fragility-map",
        accent="#ff6f61",
        accent_alt="#ffd166",
        bg="#140708",
        panel="#241012",
        outline="#743239",
        title="Crypto Fragility Map",
        cover_subtitle="Where spot is close to failure points, liquidity walls and fast-volatility repricing zones.",
        opening=(
            "This brief reads the market through fragility. A fragile tape does not need a large shock. "
            "It needs spot near an important level, liquidity concentrated at the wrong strike, and volatility priced too calmly for the move that can follow."
        ),
        btc_bridge="Bitcoin is the first fragility gauge because thin liquidity or a failed level there can transmit into the whole crypto book.",
        eth_bridge="Ethereum is the second fragility gauge because beta and depth can change faster once BTC loses structure.",
        liquidity_bridge="The wall map shows where positioning is concentrated. Fragility rises when spot trades close to a wall and the market starts paying for speed rather than depth.",
        macro_bridge="Macro is treated as a trigger filter. A rates, dollar, ETF-flow or policy impulse matters most when the local structure is already close to breaking.",
        response_bridge="The desk response should be prepared before the break, not improvised after spreads widen.",
        closing=(
            "The takeaway is to identify the point where a small liquidity impulse can create a large price response. "
            "If that point is close, protection and execution discipline have more value than a late directional opinion."
        ),
        analysis_lens="market fragility",
        title_suffix="Fragility Map",
        slide_order=(
            "cover",
            "market_pulse",
            "level_proximity",
            "liquidity_walls",
            "volatility_value",
            "asset_structure",
            "expiry_pressure",
            "execution_playbook",
            "macro_risk",
            "close",
        ),
    ),
    VideoTemplate(
        key="vol-value-desk",
        accent="#b8f2e6",
        accent_alt="#ffa69e",
        bg="#061112",
        panel="#0b2024",
        outline="#1f6670",
        title="Volatility Value Desk",
        cover_subtitle="Implied volatility, forecast realized volatility and when option premium is worth paying.",
        opening=(
            "This brief starts from volatility value. Direction can be right and the trade can still be wrong if the option premium is already too rich. "
            "The first question is whether implied volatility is cheap, fair or expensive against the movement the market is likely to realize."
        ),
        btc_bridge="Bitcoin gives the cleanest read on premium because BTC options are usually the deepest institutional reference market.",
        eth_bridge="Ethereum often carries more convexity, but that also means premium and slippage must be checked before the trade is attractive.",
        liquidity_bridge="Liquidity walls matter because option value is not only IV. A cheap option with poor exit liquidity can become expensive at the exact moment the desk needs to monetize it.",
        macro_bridge="Macro enters through realized volatility. A shock-sensitive tape can make cheap implied volatility valuable, while a calm tape can make expensive premium decay quickly.",
        response_bridge="The response is to separate protection value from headline fear.",
        closing=(
            "The practical rule is premium discipline. Pay for protection when volatility is underpriced or the book is exposed near failure points. "
            "Avoid paying any price simply because the market feels uncomfortable."
        ),
        analysis_lens="volatility value",
        title_suffix="Volatility Value",
        slide_order=(
            "cover",
            "volatility_value",
            "market_pulse",
            "level_proximity",
            "liquidity_walls",
            "asset_structure",
            "expiry_pressure",
            "macro_risk",
            "execution_playbook",
            "close",
        ),
    ),
    VideoTemplate(
        key="liquidity-wall-tape",
        accent="#4cc9f0",
        accent_alt="#f72585",
        bg="#070b18",
        panel="#10172a",
        outline="#254a88",
        title="Liquidity Wall Tape",
        cover_subtitle="Put walls, call walls, spot distance and whether levels are tradable or only visible.",
        opening=(
            "This brief reads the tape through options liquidity walls. The important question is not whether a wall exists. "
            "The important question is whether spot is close enough, volume is active enough, and quote quality is good enough for that wall to matter."
        ),
        btc_bridge="Bitcoin is the lead wall map because large BTC strikes often define where dealers, hedgers and systematic books become active.",
        eth_bridge="Ethereum needs the same map, but with more attention to slippage because depth can disappear faster around stress.",
        liquidity_bridge="A wall is a decision zone, not a guarantee. The closer spot trades to a wall, the more the desk should monitor hedging flow and execution quality.",
        macro_bridge="Macro is the outside force that decides whether a wall absorbs flow or breaks under it.",
        response_bridge="The response should be level-based, staged and liquidity-aware.",
        closing=(
            "The final read is whether liquidity is supporting the level or warning that the level is crowded. "
            "That distinction is what separates a useful map from a late reaction."
        ),
        analysis_lens="liquidity walls",
        title_suffix="Liquidity Wall Tape",
        slide_order=(
            "cover",
            "liquidity_walls",
            "level_proximity",
            "market_pulse",
            "asset_structure",
            "volatility_value",
            "expiry_pressure",
            "execution_playbook",
            "macro_risk",
            "close",
        ),
    ),
    VideoTemplate(
        key="macro-shock-filter",
        accent="#cdb4db",
        accent_alt="#ffc8dd",
        bg="#100916",
        panel="#1d1027",
        outline="#59306b",
        title="Macro Shock Filter",
        cover_subtitle="How macro impulse, volatility pricing and local crypto structure interact.",
        opening=(
            "This brief treats macro as a shock filter. Crypto can look local until a dollar, rates, ETF-flow or policy impulse changes liquidity. "
            "The useful read is whether the local structure is strong enough to absorb that impulse."
        ),
        btc_bridge="Bitcoin is the macro transmission point because it concentrates the institutional flow and options reference levels.",
        eth_bridge="Ethereum is the beta expression, so macro pressure can show up as faster realized movement and less forgiving liquidity.",
        liquidity_bridge="Liquidity walls define where macro pressure may convert into forced hedging or failed breakout behavior.",
        macro_bridge="The macro tape should not override the map. It should tell the desk how much respect to give a level when it is tested.",
        response_bridge="The desk response is to keep macro risk linked to executable levels.",
        closing=(
            "The conclusion is conditional. If macro is calm, levels can hold longer. If macro turns hostile while spot is near a wall, "
            "the desk should assume speed and slippage can rise together."
        ),
        asset_order=("ETH", "BTC"),
        analysis_lens="macro shock filter",
        title_suffix="Macro Shock Filter",
        slide_order=(
            "cover",
            "macro_risk",
            "market_pulse",
            "level_proximity",
            "volatility_value",
            "liquidity_walls",
            "asset_structure",
            "expiry_pressure",
            "execution_playbook",
            "close",
        ),
    ),
    VideoTemplate(
        key="expiry-pressure-board",
        accent="#90be6d",
        accent_alt="#f8961e",
        bg="#0b1007",
        panel="#151d0e",
        outline="#3f5f27",
        title="Expiry Pressure Board",
        cover_subtitle="Front-expiry concentration, put/call balance and where short-dated pressure can accelerate.",
        opening=(
            "This brief focuses on expiry pressure. Short-dated options can make the market look calm and then force a faster adjustment when spot reaches a crowded zone. "
            "The desk needs to know where front-expiry concentration sits before the move starts."
        ),
        btc_bridge="Bitcoin is the main expiry pressure board because front-end BTC positioning often defines the broader hedge response.",
        eth_bridge="Ethereum can carry sharper expiry pressure because smaller changes in depth can produce larger beta moves.",
        liquidity_bridge="Liquidity walls become more important when front-expiry concentration is high. That is when hedging and rolling activity can amplify a move.",
        macro_bridge="Macro matters if it hits during a crowded expiry window, because realized volatility can arrive before the book has time to roll.",
        response_bridge="The response is to reduce expiry surprise, not to forecast every settlement print.",
        closing=(
            "The institutional read is to respect crowded short-dated structure. If front-end pressure is high and spot is near a wall, "
            "the cost of waiting can be higher than the visible premium."
        ),
        analysis_lens="expiry pressure",
        title_suffix="Expiry Pressure Board",
        slide_order=(
            "cover",
            "expiry_pressure",
            "market_pulse",
            "liquidity_walls",
            "level_proximity",
            "volatility_value",
            "asset_structure",
            "macro_risk",
            "execution_playbook",
            "close",
        ),
    ),
    VideoTemplate(
        key="portfolio-protection-brief",
        accent="#ffe066",
        accent_alt="#8ecae6",
        bg="#111007",
        panel="#211f0d",
        outline="#6a621f",
        title="Portfolio Protection Brief",
        cover_subtitle="When a large spot book should pay for convexity and when it should wait.",
        opening=(
            "This brief is written for a large spot book. The question is not whether the market is exciting. "
            "The question is whether the book can sleep through the next volatility impulse without being forced to hedge at the worst moment."
        ),
        btc_bridge="Bitcoin defines the core portfolio hedge because it is usually the deepest options market and the cleanest source of convexity.",
        eth_bridge="Ethereum protection is more tactical. It can be valuable when beta risk is high, but execution quality must justify the premium.",
        liquidity_bridge="Liquidity walls tell the desk where protection may become urgent and where monetization may become possible.",
        macro_bridge="Macro risk is relevant because the book does not choose when the next shock appears. It only chooses whether protection is already in place.",
        response_bridge="The response should balance premium cost against the cost of being unprotected.",
        closing=(
            "The final point is cost. Free risk management is usually the most expensive kind. "
            "A disciplined hedge budget is not a drag when it prevents forced execution during a disorderly move."
        ),
        analysis_lens="portfolio protection",
        title_suffix="Portfolio Protection",
        slide_order=(
            "cover",
            "market_pulse",
            "volatility_value",
            "level_proximity",
            "liquidity_walls",
            "expiry_pressure",
            "asset_structure",
            "macro_risk",
            "execution_playbook",
            "close",
        ),
    ),
)


@dataclass
class VideoPackage:
    output_dir: Path
    video_path: Path | None
    voiceover_path: Path | None
    script_path: Path
    subtitle_path: Path
    thumbnail_path: Path
    metadata_path: Path
    intro_music_path: Path | None
    outro_music_path: Path | None
    background_music_path: Path | None
    frame_paths: list[Path]
    duration_seconds: int
    has_voiceover: bool


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Library/Fonts/Arial Unicode.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if path and Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def _wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, width: int) -> list[str]:
    lines: list[str] = []
    for paragraph in text.split("\n"):
        words = paragraph.split()
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            bbox = draw.textbbox((0, 0), candidate, font=font)
            if bbox[2] - bbox[0] <= width:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
    return lines


def _draw_wrapped(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    font: ImageFont.ImageFont,
    fill: str,
    width: int,
    line_gap: int = 10,
) -> int:
    x, y = xy
    for line in _wrap(draw, text, font, width):
        draw.text((x, y), line, font=font, fill=fill)
        y += font.size + line_gap
    return y


def _video_template_for_date(as_of: date) -> VideoTemplate:
    return VIDEO_TEMPLATES[as_of.toordinal() % len(VIDEO_TEMPLATES)]


def _base_slide(
    title: str,
    subtitle: str | None = None,
    template: VideoTemplate | None = None,
) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    template = template or VIDEO_TEMPLATES[0]
    img = Image.new("RGB", (WIDTH, HEIGHT), template.bg)
    draw = ImageDraw.Draw(img)
    for i in range(0, WIDTH, 8):
        shade = int(8 + i / WIDTH * 16)
        draw.line([(i, 0), (i, HEIGHT)], fill=(shade, 24, 18))
    draw.ellipse((WIDTH - 520, -260, WIDTH + 220, 480), fill=template.panel)
    draw.ellipse((-300, HEIGHT - 250, 420, HEIGHT + 260), fill=template.outline)
    draw.text((86, 70), "OIOption", font=_font(26, True), fill=template.accent)
    draw.text((86, 128), title, font=_font(58, True), fill="#f4fff7")
    if subtitle:
        _draw_wrapped(draw, (90, 210), subtitle, _font(27), "#aebdaf", 1240, 12)
    return img, draw


def _save_slide(img: Image.Image, path: Path) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG", optimize=True)
    return path


def _metric_card(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    title: str,
    value: str,
    caption: str = "",
    template: VideoTemplate | None = None,
) -> None:
    template = template or VIDEO_TEMPLATES[0]
    draw.rounded_rectangle((x, y, x + 375, y + 164), radius=28, fill=template.panel, outline=template.outline, width=2)
    draw.text((x + 28, y + 26), title.upper(), font=_font(18, True), fill=template.accent)
    draw.text((x + 28, y + 64), value, font=_font(40, True), fill="#f4fff7")
    if caption:
        _draw_wrapped(draw, (x + 28, y + 116), caption, _font(18), "#a9b9ad", 310, 6)


def _bar(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, value: float, max_value: float, color: str) -> None:
    fill_width = max(4, int(width * value / max_value)) if max_value > 0 else 4
    draw.rounded_rectangle((x, y, x + width, y + 24), radius=12, fill="#17241a")
    draw.rounded_rectangle((x, y, x + fill_width, y + 24), radius=12, fill=color)


def _ratio(value: float | None, lower: float, upper: float) -> float:
    if value is None or upper <= lower:
        return 0.5
    return max(0.0, min(1.0, (value - lower) / (upper - lower)))


def _draw_badge(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    template: VideoTemplate,
    fill: str | None = None,
) -> None:
    color = fill or template.accent
    width = max(150, min(520, 26 + len(text) * 11))
    draw.rounded_rectangle((x, y, x + width, y + 42), radius=21, fill=template.panel, outline=color, width=2)
    draw.text((x + 18, y + 10), text.upper(), font=_font(15, True), fill=color)


def _draw_risk_meter(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, value: float, template: VideoTemplate) -> None:
    segments = [
        (0.0, 0.45, "#5bd489"),
        (0.45, 0.70, "#f7c948"),
        (0.70, 1.0, "#ef6f7a"),
    ]
    draw.text((x, y - 36), "RISK HEAT", font=_font(18, True), fill=template.accent)
    for start, end, color in segments:
        draw.rounded_rectangle(
            (x + int(width * start), y, x + int(width * end), y + 28),
            radius=14,
            fill=color,
        )
    marker_x = x + int(width * _ratio(value, 0, 100))
    draw.polygon([(marker_x, y - 10), (marker_x - 12, y - 28), (marker_x + 12, y - 28)], fill="#f4fff7")
    draw.text((marker_x - 32, y + 42), f"{value:.0f}/100", font=_font(20, True), fill="#f4fff7")


def _draw_level_axis(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, item: ProtectionSnapshot, template: VideoTemplate) -> None:
    levels = [value for value in [item.support_level, item.spot, item.resistance_level] if value is not None]
    if len(levels) < 2:
        return
    lower = min(levels) * 0.995
    upper = max(levels) * 1.005
    draw.text((x, y - 42), f"{item.underlying} STRUCTURE AXIS", font=_font(18, True), fill=template.accent)
    draw.line((x, y, x + width, y), fill=template.outline, width=5)
    markers = [
        ("SUPPORT", item.support_level, "#ef6f7a"),
        ("SPOT", item.spot, "#f4fff7"),
        ("RESIST", item.resistance_level, "#5bd489"),
    ]
    for label, level, color in markers:
        if level is None:
            continue
        px = x + int(width * _ratio(level, lower, upper))
        draw.line((px, y - 22, px, y + 22), fill=color, width=5)
        draw.ellipse((px - 11, y - 11, px + 11, y + 11), fill=color)
        draw.text((px - 52, y + 34), label, font=_font(15, True), fill=color)
        draw.text((px - 66, y + 58), _fmt_money(level), font=_font(18, True), fill="#f4fff7")


def _draw_vol_spread_gauge(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, item: ProtectionSnapshot, template: VideoTemplate) -> None:
    draw.text((x, y - 38), "IV / RV VALUE METER", font=_font(18, True), fill=template.accent)
    draw.rounded_rectangle((x, y, x + width, y + 34), radius=17, fill="#17241a", outline=template.outline, width=2)
    zero_x = x + int(width * _ratio(0, -15, 20))
    draw.line((zero_x, y - 8, zero_x, y + 42), fill="#f4fff7", width=2)
    cheap_x = x + int(width * _ratio(-7, -15, 20))
    rich_x = x + int(width * _ratio(12, -15, 20))
    draw.rounded_rectangle((x, y, cheap_x, y + 34), radius=17, fill="#3fbf7f")
    draw.rounded_rectangle((rich_x, y, x + width, y + 34), radius=17, fill="#8d3340")
    marker_x = x + int(width * _ratio(item.iv_rv_spread, -15, 20))
    draw.ellipse((marker_x - 13, y - 10, marker_x + 13, y + 16), fill=template.accent_alt)
    draw.text((x, y + 56), "CHEAP", font=_font(15, True), fill="#5bd489")
    draw.text((zero_x - 18, y + 56), "FAIR", font=_font(15, True), fill="#f4fff7")
    draw.text((x + width - 45, y + 56), "RICH", font=_font(15, True), fill="#ef6f7a")
    draw.text((marker_x - 40, y - 72), _fmt_pct(item.iv_rv_spread), font=_font(22, True), fill="#f4fff7")


def _draw_wall_ladder(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, item: ProtectionSnapshot, template: VideoTemplate) -> None:
    walls = item.liquidity_walls[:6]
    if not walls:
        _draw_wrapped(draw, (x, y), "No visible wall in the current snapshot.", _font(22), "#d7e8da", width, 8)
        return
    max_oi = max([wall.open_interest for wall in walls] or [1.0])
    draw.text((x, y - 42), f"{item.underlying} WALL LADDER", font=_font(18, True), fill=template.accent)
    for idx, wall in enumerate(walls):
        row_y = y + idx * 54
        color = "#ef6f7a" if wall.option_type == "P" else "#5bd489"
        label = "PUT" if wall.option_type == "P" else "CALL"
        fill_width = int((width - 230) * wall.open_interest / max_oi)
        draw.rounded_rectangle((x, row_y, x + width, row_y + 38), radius=18, fill=template.panel, outline=template.outline, width=1)
        draw.text((x + 16, row_y + 10), label, font=_font(15, True), fill=color)
        draw.text((x + 72, row_y + 8), _fmt_money(wall.strike), font=_font(18, True), fill="#f4fff7")
        draw.rounded_rectangle((x + 190, row_y + 10, x + 190 + fill_width, row_y + 28), radius=9, fill=color)
        draw.text((x + width - 118, row_y + 8), _fmt_oi(wall.open_interest), font=_font(18, True), fill="#f4fff7")


def _draw_expiry_stack(draw: ImageDraw.ImageDraw, x: int, y: int, item: ProtectionSnapshot, template: VideoTemplate) -> None:
    front = item.front_expiry_share or 0.0
    far = max(0.0, 100.0 - front)
    total_h = 250
    front_h = int(total_h * min(front, 100.0) / 100.0)
    far_h = total_h - front_h
    draw.text((x, y - 42), "EXPIRY OI STACK", font=_font(18, True), fill=template.accent)
    draw.rounded_rectangle((x, y, x + 120, y + total_h), radius=28, fill=template.panel, outline=template.outline, width=2)
    draw.rounded_rectangle((x, y + far_h, x + 120, y + total_h), radius=28, fill=template.accent_alt)
    draw.rounded_rectangle((x, y, x + 120, y + far_h), radius=28, fill="#253026")
    draw.text((x + 150, y + 34), f"FRONT {front:.1f}%", font=_font(25, True), fill=template.accent_alt)
    draw.text((x + 150, y + 82), f"BACK {far:.1f}%", font=_font(25, True), fill="#d7e8da")
    draw.text((x + 150, y + 150), _expiry_pressure_label(item), font=_font(23, True), fill="#f4fff7")


def _draw_execution_matrix(draw: ImageDraw.ImageDraw, x: int, y: int, item: ProtectionSnapshot, template: VideoTemplate) -> None:
    checks = [
        ("Level", _level_proximity_label(item), min(_abs_pct_distance(item.support_level, item.spot) or 99, _abs_pct_distance(item.resistance_level, item.spot) or 99) <= 3.5),
        ("Vol", _vol_value_label(item), (item.iv_rv_spread or 99) <= 3),
        ("Liquidity", _execution_quality_label(item), any(leg.liquidity_score >= 60 for leg in item.legs)),
    ]
    draw.text((x, y - 42), f"{item.underlying} EXECUTION MATRIX", font=_font(18, True), fill=template.accent)
    for idx, (label, text, active) in enumerate(checks):
        row_y = y + idx * 86
        color = "#5bd489" if active else "#f7c948"
        draw.rounded_rectangle((x, row_y, x + 650, row_y + 64), radius=24, fill=template.panel, outline=color, width=2)
        draw.ellipse((x + 22, row_y + 20, x + 46, row_y + 44), fill=color)
        draw.text((x + 66, row_y + 12), label.upper(), font=_font(18, True), fill=color)
        _draw_wrapped(draw, (x + 175, row_y + 12), text, _font(18), "#f4fff7", 440, 5)


def _snapshot_by_symbol(report: DailyProtectionReport, symbol: str) -> ProtectionSnapshot:
    return next(item for item in report.snapshots if item.underlying == symbol)


def _pct_distance(level: float | None, spot: float | None) -> float | None:
    if level is None or spot in (None, 0):
        return None
    return (level / spot - 1.0) * 100.0


def _abs_pct_distance(level: float | None, spot: float | None) -> float | None:
    distance = _pct_distance(level, spot)
    return abs(distance) if distance is not None else None


def _fmt_distance(value: float | None) -> str:
    if value is None:
        return "n/a"
    return f"{abs(value):.1f}%"


def _nearest_wall_distance(item: ProtectionSnapshot, option_type: str) -> tuple[Any | None, float | None]:
    wall = _nearest_wall(item.liquidity_walls, item.spot, option_type)
    return wall, _abs_pct_distance(wall.strike if wall else None, item.spot)


def _vol_value_label(item: ProtectionSnapshot) -> str:
    spread = item.iv_rv_spread
    if spread is None:
        return "Vol pricing incomplete"
    if spread <= -7:
        return "Options screen cheap vs forecast movement"
    if spread <= 3:
        return "Premium is near fair value"
    if spread <= 12:
        return "Premium carries a modest vol markup"
    return "Options are expensive; execution must be selective"


def _tail_regime_label(item: ProtectionSnapshot) -> str:
    if item.tail_risk_score >= 75:
        return "High tail-pressure regime"
    if item.tail_risk_score >= 60:
        return "Elevated but tradable risk"
    if item.tail_risk_score >= 45:
        return "Balanced risk regime"
    return "Low visible tail pressure"


def _expiry_pressure_label(item: ProtectionSnapshot) -> str:
    front = item.front_expiry_share
    pcr = item.put_call_ratio
    if front is not None and front >= 40:
        return "Front-expiry positioning is crowded"
    if pcr is not None and pcr >= 1.15:
        return "Put-side positioning is heavier than calls"
    if pcr is not None and pcr <= 0.75:
        return "Call-side positioning is heavier than puts"
    return "Expiry pressure is not extreme"


def _level_proximity_label(item: ProtectionSnapshot) -> str:
    support_distance = _abs_pct_distance(item.support_level, item.spot)
    resistance_distance = _abs_pct_distance(item.resistance_level, item.spot)
    nearest = min([value for value in [support_distance, resistance_distance] if value is not None] or [99.0])
    if nearest <= 1.5:
        return "Spot is close to a structure failure point"
    if nearest <= 3.5:
        return "Spot is within active decision distance"
    return "Spot still has room before the next structure test"


def _execution_quality_label(item: ProtectionSnapshot) -> str:
    liquid_legs = [leg for leg in item.legs if leg.liquidity_score >= 60]
    if item.iv_rv_spread is not None and item.iv_rv_spread >= 12:
        return "Use patience; premium and spread quality both matter"
    if liquid_legs:
        best = max(liquid_legs, key=lambda leg: leg.liquidity_score)
        return f"Best visible hedge row: {best.expiry} {_fmt_money(best.strike)} put, liquidity {best.liquidity_score:.0f}/100"
    return "No strong hedge row; avoid forcing size into weak quotes"


def _market_pulse(report: DailyProtectionReport) -> dict[str, str]:
    avg_risk = sum(item.tail_risk_score for item in report.snapshots) / max(1, len(report.snapshots))
    spreads = [item.iv_rv_spread for item in report.snapshots if item.iv_rv_spread is not None]
    avg_spread = sum(spreads) / len(spreads) if spreads else None
    if avg_risk >= 70:
        regime = "Defensive"
    elif avg_spread is not None and avg_spread <= -5:
        regime = "Convexity-friendly"
    elif avg_spread is not None and avg_spread >= 12:
        regime = "Premium-rich"
    else:
        regime = "Structure-led"
    return {
        "regime": regime,
        "avg_risk": f"{avg_risk:.0f}/100",
        "avg_iv_rv": _fmt_pct(avg_spread),
        "desk_read": "Let levels, liquidity and vol value decide sequence; avoid headline-only risk taking.",
    }


def build_voiceover_script(report: DailyProtectionReport) -> str:
    template = _video_template_for_date(report.as_of)
    btc = _snapshot_by_symbol(report, "BTC")
    eth = _snapshot_by_symbol(report, "ETH")
    pulse = _market_pulse(report)
    risk_points = (_risk_points(report) + ["Spreads can widen exactly when protection is needed most."])[:4]
    response_points = (
        _response_points(report)
        + [
            "Keep hedge sizing conditional on liquidity rather than headline conviction.",
            "Avoid adding size when the level is obvious but quote quality is deteriorating.",
        ]
    )[:4]

    by_symbol = {"BTC": btc, "ETH": eth}
    paragraphs: list[str] = [
        template.opening,
        (
            f"This session uses the {template.analysis_lens} lens. The combined desk regime is {pulse['regime']}. "
            f"Average market-risk pressure across BTC and ETH is {pulse['avg_risk']}, and the average IV minus forecast realized-volatility spread is {pulse['avg_iv_rv']}. "
            f"The operating rule is: {pulse['desk_read']}"
        ),
    ]

    for symbol in template.asset_order:
        item = by_symbol[symbol]
        put_wall = _nearest_wall(item.liquidity_walls, item.spot, "P")
        call_wall = _nearest_wall(item.liquidity_walls, item.spot, "C")
        support_distance = _abs_pct_distance(item.support_level, item.spot)
        resistance_distance = _abs_pct_distance(item.resistance_level, item.spot)
        put_distance = _abs_pct_distance(put_wall.strike if put_wall else None, item.spot)
        call_distance = _abs_pct_distance(call_wall.strike if call_wall else None, item.spot)
        pcr_text = f"{item.put_call_ratio:.2f}" if item.put_call_ratio is not None else "not available"
        bridge = template.btc_bridge if symbol == "BTC" else template.eth_bridge
        paragraphs.append(
            f"{bridge} {symbol} is trading near {_fmt_money(item.spot)}. "
            f"The commonly watched support zone is around {_fmt_money(item.support_level)}, about {_fmt_distance(support_distance)} away, "
            f"while resistance is around {_fmt_money(item.resistance_level)}, about {_fmt_distance(resistance_distance)} away. "
            f"On the options side, the nearest downside put wall is around {_fmt_money(put_wall.strike if put_wall else None)}, "
            f"about {_fmt_distance(put_distance)} from spot, and the nearest upside call wall is around {_fmt_money(call_wall.strike if call_wall else None)}, "
            f"about {_fmt_distance(call_distance)} from spot. "
            f"The level read is: {_level_proximity_label(item)}. The live stance is: {item.protection_stance}"
        )
        paragraphs.append(
            f"For {symbol} volatility, ATM implied volatility is {_fmt_plain_pct(item.atm_iv)}, "
            f"while forecast realized volatility is {_fmt_plain_pct(item.forecast_rv)}. "
            f"The IV minus realized-volatility spread is {_fmt_pct(item.iv_rv_spread)}. "
            f"The value label is: {_vol_value_label(item)}. "
            f"Front-expiry share is {_fmt_plain_pct(item.front_expiry_share)}, and put-call open-interest ratio is {pcr_text}."
        )
        paragraphs.append(
            f"For {symbol}, the tail regime is {_tail_regime_label(item)} and expiry pressure reads: {_expiry_pressure_label(item)}. "
            f"Execution read: {_execution_quality_label(item)}. "
            "This does not predict direction by itself. It tells the desk whether premium, liquidity and level proximity justify action before a forced move."
        )

    paragraphs.extend(
        [
            (
                f"{template.liquidity_bridge} Put walls show where downside positioning is concentrated. "
                "Call walls show where upside positioning is concentrated. If price approaches a wall with strong volume "
                "and orderly spreads, the level can become a decision point. If price approaches the same wall with poor "
                "liquidity and widening spreads, execution risk becomes more important than the level itself."
            ),
            (
                f"{template.macro_bridge} A supportive macro tape can help spot defend support, but it does not remove "
                "the need to monitor liquidity. A negative macro surprise can push realized volatility higher before "
                "implied volatility fully adjusts, especially if the move happens during thin liquidity."
            ),
            (
                f"The first risk point is this: {risk_points[0]} The second risk point is: {risk_points[1]} "
                f"The third risk point is: {risk_points[2]} The fourth risk point is: {risk_points[3]}"
            ),
            (
                f"{template.response_bridge} {response_points[0]} {response_points[1]} {response_points[2]} "
                f"{response_points[3]} For large books, the priority is not to predict every tick. The priority is to "
                "know which levels matter, where liquidity is concentrated, and how to respond before the market forces a bad execution."
            ),
            template.closing,
        ]
    )

    return "\n\n".join(paragraphs)


def _seconds_for_text(text: str) -> int:
    words = len(text.split())
    return max(270, min(360, int(words / WORDS_PER_MINUTE * 60) + 12))


def _srt_timestamp(seconds: float) -> str:
    millis = int((seconds - int(seconds)) * 1000)
    total = int(seconds)
    h = total // 3600
    m = (total % 3600) // 60
    s = total % 60
    return f"{h:02d}:{m:02d}:{s:02d},{millis:03d}"


def build_srt(script: str, duration_seconds: int) -> str:
    sentences = [item.strip() for item in script.replace("\n", " ").split(". ") if item.strip()]
    total_words = max(1, sum(len(sentence.split()) for sentence in sentences))
    cursor = 0.0
    blocks = []
    for index, sentence in enumerate(sentences, start=1):
        if not sentence.endswith("."):
            sentence = f"{sentence}."
        words = len(sentence.split())
        span = max(3.0, duration_seconds * words / total_words)
        start = cursor
        end = min(duration_seconds, cursor + span)
        blocks.append(f"{index}\n{_srt_timestamp(start)} --> {_srt_timestamp(end)}\n{sentence}\n")
        cursor = end
    return "\n".join(blocks)


def build_youtube_metadata(
    report: DailyProtectionReport,
    video_path: Path | None,
    thumbnail_path: Path,
    intro_music_path: Path | None = None,
    outro_music_path: Path | None = None,
    background_music_path: Path | None = None,
) -> dict[str, Any]:
    btc = _snapshot_by_symbol(report, "BTC")
    eth = _snapshot_by_symbol(report, "ETH")
    template = _video_template_for_date(report.as_of)
    pulse = _market_pulse(report)
    title = f"BTC & ETH Options {template.title_suffix}: {pulse['regime']} Desk Read | {report.as_of.isoformat()}"
    description = textwrap.dedent(
        f"""
        Daily OIOption {template.analysis_lens} brief for BTC and ETH options.

        In this video:
        - Desk regime: {pulse['regime']} with average risk pressure {pulse['avg_risk']}
        - BTC support / resistance: {_fmt_money(btc.support_level)} / {_fmt_money(btc.resistance_level)}
        - ETH support / resistance: {_fmt_money(eth.support_level)} / {_fmt_money(eth.resistance_level)}
        - BTC ATM IV vs forecast RV: {_fmt_plain_pct(btc.atm_iv)} vs {_fmt_plain_pct(btc.forecast_rv)}
        - ETH ATM IV vs forecast RV: {_fmt_plain_pct(eth.atm_iv)} vs {_fmt_plain_pct(eth.forecast_rv)}
        - Visible put and call liquidity walls
        - Macro risk points and response measures

        Research page:
        https://oioption.com/insights/crypto-options-market-structure-{report.as_of.isoformat()}

        OIOption channel:
        {CHANNEL_URL}

        Disclosure: This video is for market-structure analysis and product education. It is not investment advice, a solicitation, or a guarantee of execution quality.
        """
    ).strip()
    return {
        "channelUrl": CHANNEL_URL,
        "title": title[:100],
        "description": description,
        "tags": [
            "BTC options",
            "ETH options",
            "crypto options",
            "liquidity walls",
            "open interest",
            "implied volatility",
            "realized volatility",
            "crypto market structure",
            template.analysis_lens,
            pulse["regime"],
            "OIOption",
        ],
        "categoryId": "28",
        "privacyStatus": "public",
        "madeForKids": False,
        "template": template.key,
        "videoPath": str(video_path) if video_path else None,
        "thumbnailPath": str(thumbnail_path),
        "introMusicPath": str(intro_music_path) if intro_music_path else None,
        "outroMusicPath": str(outro_music_path) if outro_music_path else None,
        "backgroundMusicPath": str(background_music_path) if background_music_path else None,
    }


def render_video_frames(report: DailyProtectionReport, output_dir: Path) -> list[Path]:
    template = _video_template_for_date(report.as_of)
    frames_dir = output_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    btc = _snapshot_by_symbol(report, "BTC")
    eth = _snapshot_by_symbol(report, "ETH")
    ordered_snapshots = [{"BTC": btc, "ETH": eth}[symbol] for symbol in template.asset_order]
    pulse = _market_pulse(report)
    frames: list[Path] = []

    def save(name: str, img: Image.Image) -> None:
        frames.append(_save_slide(img, frames_dir / f"{len(frames) + 1:02d}_{name}.png"))

    def bullet_list(draw: ImageDraw.ImageDraw, bullets: list[str], y: int = 310, width: int = 1450) -> None:
        for bullet in bullets:
            draw.text((110, y), "-", font=_font(34, True), fill=template.accent)
            y = _draw_wrapped(draw, (150, y), bullet, _font(30), "#f4fff7", width, 12) + 16

    def slide_cover() -> None:
        img, draw = _base_slide(
            template.title,
            f"{template.cover_subtitle} {report.as_of.isoformat()}",
            template,
        )
        _metric_card(draw, 90, 390, "Desk regime", pulse["regime"], f"Lens: {template.analysis_lens}", template)
        _metric_card(draw, 500, 390, "Avg risk", pulse["avg_risk"], "BTC / ETH combined pressure", template)
        _metric_card(draw, 910, 390, "Avg IV-RV", pulse["avg_iv_rv"], "Premium value screen", template)
        _metric_card(draw, 1320, 390, "Lens", template.analysis_lens.title(), "Primary analysis angle", template)
        _draw_wrapped(draw, (100, 635), pulse["desk_read"], _font(32), "#d7e8da", 1500, 14)
        _draw_badge(draw, 90, 760, "BTC " + _tail_regime_label(btc), template, "#5bd489" if btc.tail_risk_score < 60 else "#f7c948")
        _draw_badge(draw, 520, 760, "ETH " + _tail_regime_label(eth), template, "#5bd489" if eth.tail_risk_score < 60 else "#f7c948")
        _draw_risk_meter(draw, 980, 775, 520, (btc.tail_risk_score + eth.tail_risk_score) / 2, template)
        save("cover", img)

    def slide_market_pulse() -> None:
        img, draw = _base_slide("Desk Market Pulse", "Price pressure, volatility value and risk score in one operating view.", template)
        for col, item in enumerate(ordered_snapshots):
            x = 110 + col * 860
            _metric_card(draw, x, 315, f"{item.underlying} spot", _fmt_money(item.spot), f"Day {_fmt_pct(item.day_change_pct)} / week {_fmt_pct(item.week_change_pct)}", template)
            _metric_card(draw, x + 410, 315, "Tail regime", f"{item.tail_risk_score:.0f}/100", _tail_regime_label(item), template)
            _metric_card(draw, x, 520, "Vol value", _fmt_pct(item.iv_rv_spread), _vol_value_label(item), template)
            _metric_card(draw, x + 410, 520, "Expiry pressure", _fmt_plain_pct(item.front_expiry_share), _expiry_pressure_label(item), template)
            _draw_risk_meter(draw, x + 30, 755, 680, item.tail_risk_score, template)
        save("market_pulse", img)

    def slide_asset_structure() -> None:
        img, draw = _base_slide("Asset Structure", "Spot context, support/resistance and live protection stance.", template)
        for col, item in enumerate(ordered_snapshots):
            x = 110 + col * 860
            draw.text((x, 315), item.underlying, font=_font(50, True), fill="#f4fff7")
            _metric_card(draw, x, 390, "Spot", _fmt_money(item.spot), f"Day {_fmt_pct(item.day_change_pct)}", template)
            _metric_card(draw, x + 410, 390, "Support", _fmt_money(item.support_level), f"{_fmt_distance(_abs_pct_distance(item.support_level, item.spot))} away", template)
            _metric_card(draw, x, 595, "Resistance", _fmt_money(item.resistance_level), f"{_fmt_distance(_abs_pct_distance(item.resistance_level, item.spot))} away", template)
            _metric_card(draw, x + 410, 595, "Protection", _tail_regime_label(item), item.protection_stance, template)
            _draw_level_axis(draw, x, 820, 730, item, template)
        save("asset_structure", img)

    def slide_level_proximity() -> None:
        img, draw = _base_slide("Level Proximity", "How close spot is to structure failure points and decision zones.", template)
        max_distance = 10.0
        for col, item in enumerate(ordered_snapshots):
            x = 150 + col * 820
            draw.text((x, 310), item.underlying, font=_font(48, True), fill="#f4fff7")
            rows = [
                ("Support distance", _abs_pct_distance(item.support_level, item.spot), "#ef6f7a", _fmt_money(item.support_level)),
                ("Resistance distance", _abs_pct_distance(item.resistance_level, item.spot), "#5bd489", _fmt_money(item.resistance_level)),
            ]
            put_wall, put_distance = _nearest_wall_distance(item, "P")
            call_wall, call_distance = _nearest_wall_distance(item, "C")
            rows.extend(
                [
                    ("Nearest put wall", put_distance, "#ff8a80", _fmt_money(put_wall.strike if put_wall else None)),
                    ("Nearest call wall", call_distance, "#7ee2a8", _fmt_money(call_wall.strike if call_wall else None)),
                ]
            )
            for idx, (label, distance, color, level) in enumerate(rows):
                y = 390 + idx * 92
                draw.text((x, y), label, font=_font(25, True), fill="#d7e8da")
                _bar(draw, x + 260, y + 7, 340, distance or 0, max_distance, color)
                draw.text((x + 625, y - 2), f"{level} / {_fmt_distance(distance)}", font=_font(25, True), fill="#f4fff7")
            _draw_wrapped(draw, (x, 770), _level_proximity_label(item), _font(28), template.accent, 690, 10)
            _draw_badge(draw, x, 875, "decision distance", template, "#f7c948")
        save("level_proximity", img)

    def slide_liquidity_walls() -> None:
        img, draw = _base_slide("Liquidity Wall Map", "Visible put and call open-interest walls around spot.", template)
        for col, item in enumerate(ordered_snapshots):
            x = 110 + col * 860
            _draw_wall_ladder(draw, x, 360, 760, item, template)
            put_wall, put_distance = _nearest_wall_distance(item, "P")
            call_wall, call_distance = _nearest_wall_distance(item, "C")
            _draw_badge(draw, x, 735, f"nearest put { _fmt_money(put_wall.strike if put_wall else None) } / { _fmt_distance(put_distance) }", template, "#ef6f7a")
            _draw_badge(draw, x, 790, f"nearest call { _fmt_money(call_wall.strike if call_wall else None) } / { _fmt_distance(call_distance) }", template, "#5bd489")
        save("liquidity_walls", img)

    def slide_volatility_value() -> None:
        img, draw = _base_slide("Volatility Value", "ATM implied volatility versus forecast realized volatility.", template)
        max_vol = max([btc.atm_iv or 0, btc.forecast_rv or 0, eth.atm_iv or 0, eth.forecast_rv or 0, 80])
        for col, item in enumerate(ordered_snapshots):
            x = 190 + col * 820
            draw.text((x, 320), item.underlying, font=_font(46, True), fill="#f4fff7")
            draw.text((x, 395), "ATM IV", font=_font(25, True), fill=template.accent)
            _bar(draw, x + 180, 402, 400, item.atm_iv or 0, max_vol, template.accent)
            draw.text((x + 610, 390), _fmt_plain_pct(item.atm_iv), font=_font(28, True), fill="#f4fff7")
            draw.text((x, 475), "Forecast RV", font=_font(25, True), fill=template.accent_alt)
            _bar(draw, x + 180, 482, 400, item.forecast_rv or 0, max_vol, template.accent_alt)
            draw.text((x + 610, 470), _fmt_plain_pct(item.forecast_rv), font=_font(28, True), fill="#f4fff7")
            _metric_card(draw, x, 585, "IV-RV spread", _fmt_pct(item.iv_rv_spread), _vol_value_label(item), template)
            _draw_vol_spread_gauge(draw, x, 800, 630, item, template)
        save("volatility_value", img)

    def slide_expiry_pressure() -> None:
        img, draw = _base_slide("Expiry Pressure", "Front-expiry concentration and put-call open-interest balance.", template)
        for col, item in enumerate(ordered_snapshots):
            x = 120 + col * 860
            draw.text((x, 315), item.underlying, font=_font(48, True), fill="#f4fff7")
            _metric_card(draw, x, 390, "Front expiry", _fmt_plain_pct(item.front_expiry_share), "Share of OI expiring inside one week", template)
            _metric_card(draw, x + 410, 390, "Put/Call OI", f"{item.put_call_ratio:.2f}" if item.put_call_ratio is not None else "n/a", "Positioning balance", template)
            _draw_expiry_stack(draw, x, 645, item, template)
        save("expiry_pressure", img)

    def slide_macro_risk() -> None:
        img, draw = _base_slide("Macro and Risk Points", "Macro matters through liquidity, volatility and execution quality.", template)
        bullets = [
            "Rates, dollar direction, ETF flow and policy headlines remain the main macro inputs.",
            *_risk_points(report)[:4],
        ]
        bullet_list(draw, bullets[:3], y=300, width=960)
        _draw_risk_meter(draw, 1180, 360, 520, (btc.tail_risk_score + eth.tail_risk_score) / 2, template)
        _draw_badge(draw, 1180, 510, "macro filter", template, template.accent_alt)
        _draw_wrapped(draw, (1180, 585), "A shock matters most when spot is already close to a wall, premium is still fair, and quote depth starts to thin.", _font(27), "#f4fff7", 560, 12)
        save("macro_risk", img)

    def slide_execution_playbook() -> None:
        img, draw = _base_slide("Execution Playbook", "What the desk should do before liquidity forces a worse trade.", template)
        _draw_execution_matrix(draw, 110, 340, ordered_snapshots[0], template)
        _draw_execution_matrix(draw, 1010, 340, ordered_snapshots[1], template)
        _draw_badge(draw, 110, 820, "only scale when level + vol + liquidity agree", template, template.accent_alt)
        _draw_wrapped(draw, (110, 885), "Execution is not a price opinion. It is a permission system: level confirmation, premium value and quote quality must align before size increases.", _font(28), "#f4fff7", 1450, 12)
        save("execution_playbook", img)

    def slide_close() -> None:
        img, draw = _base_slide("OIOption Research", "Structure first. Execution only after liquidity confirms.", template)
        _draw_wrapped(draw, (100, 350), f"Full research note: oioption.com/insights/crypto-options-market-structure-{report.as_of.isoformat()}", _font(34), "#f4fff7", 1450, 16)
        _draw_wrapped(draw, (100, 485), f"Daily lens: {template.analysis_lens}. Desk regime: {pulse['regime']}.", _font(34, True), template.accent, 1450, 16)
        _draw_wrapped(draw, (100, 610), CHANNEL_URL, _font(34, True), template.accent_alt, 1450, 16)
        save("close", img)

    slide_builders = {
        "cover": slide_cover,
        "market_pulse": slide_market_pulse,
        "asset_structure": slide_asset_structure,
        "level_proximity": slide_level_proximity,
        "liquidity_walls": slide_liquidity_walls,
        "volatility_value": slide_volatility_value,
        "expiry_pressure": slide_expiry_pressure,
        "macro_risk": slide_macro_risk,
        "execution_playbook": slide_execution_playbook,
        "close": slide_close,
    }
    seen: set[str] = set()
    for slide_key in template.slide_order:
        builder = slide_builders.get(slide_key)
        if builder is None or slide_key in seen:
            continue
        builder()
        seen.add(slide_key)
    for slide_key in DEFAULT_SLIDE_ORDER:
        if slide_key not in seen:
            slide_builders[slide_key]()

    return frames


async def _openai_tts(text: str, output_path: Path) -> Path:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is required for voiceover generation in production.")

    chunks = textwrap.wrap(text, width=3200, break_long_words=False, break_on_hyphens=False)
    part_paths: list[Path] = []
    async with httpx.AsyncClient(timeout=120.0) as client:
        for index, chunk in enumerate(chunks, start=1):
            part_path = output_path.with_name(f"{output_path.stem}.part{index}.mp3")
            response = await client.post(
                "https://api.openai.com/v1/audio/speech",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts"),
                    "voice": os.getenv("OPENAI_TTS_VOICE", "verse"),
                    "format": "mp3",
                    "input": chunk,
                    "instructions": "Read as a calm institutional crypto options market analyst. Clear pacing, no hype.",
                },
            )
            response.raise_for_status()
            part_path.write_bytes(response.content)
            part_paths.append(part_path)

    if len(part_paths) == 1:
        part_paths[0].replace(output_path)
        return output_path

    concat_file = output_path.with_suffix(".concat.txt")
    concat_file.write_text("\n".join(f"file '{path}'" for path in part_paths), encoding="utf-8")
    _run_ffmpeg(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(output_path)])
    return output_path


def _run_ffmpeg(args: list[str]) -> None:
    if shutil.which(args[0]) is None:
        raise RuntimeError("ffmpeg is required to render the YouTube video package.")
    subprocess.run(args, check=True)


def _audio_duration(path: Path) -> float | None:
    if shutil.which("ffprobe") is None:
        return None
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        check=False,
        capture_output=True,
        text=True,
    )
    try:
        return float(result.stdout.strip())
    except ValueError:
        return None


def _generate_music_bed(output_dir: Path, name: str, seconds: int, frequency: int) -> Path:
    path = output_dir / f"{name}.mp3"
    fade_out_start = max(1, seconds - 3)
    _run_ffmpeg(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency={frequency}:sample_rate=44100:duration={seconds}",
            "-af",
            f"volume=0.9,afade=t=in:st=0:d=1.2,afade=t=out:st={fade_out_start}:d=3,loudnorm=I=-18:LRA=7:TP=-2",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "5",
            str(path),
        ]
    )
    return path


def _find_music_library_tracks(library_dir: Path) -> list[Path]:
    if not library_dir.exists():
        return []
    return sorted(
        path
        for path in library_dir.rglob("*")
        if path.is_file() and path.suffix.lower() in MUSIC_LIBRARY_EXTENSIONS
    )


def _daily_music_track(library_dir: Path, seed: str) -> Path | None:
    tracks = _find_music_library_tracks(library_dir)
    if not tracks:
        return None
    digest = hashlib.sha256(seed.encode("utf-8")).hexdigest()
    return tracks[int(digest[:12], 16) % len(tracks)]


def _prepare_library_background_music(
    source_path: Path,
    output_dir: Path,
    duration_seconds: int,
    has_voiceover: bool,
) -> Path:
    path = output_dir / "background_music.mp3"
    fade_out_start = max(1, duration_seconds - 5)
    target_lufs = "-23" if has_voiceover else "-18"
    _run_ffmpeg(
        [
            "ffmpeg",
            "-y",
            "-stream_loop",
            "-1",
            "-i",
            str(source_path),
            "-t",
            str(duration_seconds),
            "-af",
            f"afade=t=in:st=0:d=2,afade=t=out:st={fade_out_start}:d=5,loudnorm=I={target_lufs}:LRA=7:TP=-2",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "4",
            str(path),
        ]
    )
    return path


def _generate_background_music(output_dir: Path, duration_seconds: int) -> Path:
    path = output_dir / "background_music.mp3"
    fade_out_start = max(1, duration_seconds - 5)
    _run_ffmpeg(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=110:sample_rate=44100:duration={duration_seconds}",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=146:sample_rate=44100:duration={duration_seconds}",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=220:sample_rate=44100:duration={duration_seconds}",
            "-filter_complex",
            (
                "[0:a]volume=0.75[a0];"
                "[1:a]volume=0.55[a1];"
                "[2:a]volume=0.35[a2];"
                "[a0][a1][a2]amix=inputs=3:duration=longest,"
                f"afade=t=in:st=0:d=2,afade=t=out:st={fade_out_start}:d=5,"
                "loudnorm=I=-18:LRA=7:TP=-2[audio]"
            ),
            "-map",
            "[audio]",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "5",
            str(path),
        ]
    )
    return path


def _generate_intro_outro_music(output_dir: Path) -> tuple[Path, Path]:
    return (
        _generate_music_bed(output_dir, "intro_music", seconds=12, frequency=146),
        _generate_music_bed(output_dir, "outro_music", seconds=14, frequency=196),
    )


def _generate_silent_voiceover(output_dir: Path, duration_seconds: int) -> Path:
    path = output_dir / "voiceover_silent.mp3"
    _run_ffmpeg(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"anullsrc=channel_layout=stereo:sample_rate=44100",
            "-t",
            str(duration_seconds),
            "-c:a",
            "libmp3lame",
            "-q:a",
            "9",
            str(path),
        ]
    )
    return path


def _render_video(
    frame_paths: list[Path],
    voiceover_path: Path,
    output_path: Path,
    target_duration: int,
    intro_music_path: Path | None = None,
    outro_music_path: Path | None = None,
    background_music_path: Path | None = None,
    has_voiceover: bool = True,
) -> Path:
    duration = _audio_duration(voiceover_path) or target_duration
    per_slide = max(12.0, duration / len(frame_paths))
    concat_file = output_path.with_suffix(".frames.txt")
    lines: list[str] = []
    for frame in frame_paths:
        lines.append(f"file '{frame}'")
        lines.append(f"duration {per_slide:.3f}")
    lines.append(f"file '{frame_paths[-1]}'")
    concat_file.write_text("\n".join(lines), encoding="utf-8")

    video_args = [
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-tune",
        "stillimage",
        "-b:v",
        "8000k",
        "-minrate",
        "8000k",
        "-maxrate",
        "8000k",
        "-bufsize",
        "16000k",
        "-x264-params",
        "nal-hrd=cbr:force-cfr=1",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(FPS),
    ]

    if intro_music_path and outro_music_path and background_music_path:
        outro_delay_ms = max(0, int((duration - 14) * 1000))
        background_volume = "0.055" if has_voiceover else "1.0"
        _run_ffmpeg(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_file),
                "-i",
                str(voiceover_path),
                "-i",
                str(intro_music_path),
                "-i",
                str(outro_music_path),
                "-i",
                str(background_music_path),
                "-filter_complex",
                (
                    f"[1:a]volume=1.0[a_voice];"
                    f"[2:a]volume=0.55[a_intro];"
                    f"[3:a]adelay={outro_delay_ms}|{outro_delay_ms},volume=0.55[a_outro];"
                    f"[4:a]volume={background_volume}[a_bg];"
                    "[a_voice][a_bg][a_intro][a_outro]amix=inputs=4:duration=longest:dropout_transition=0:normalize=0,"
                    "alimiter=limit=0.95[audio]"
                ),
                "-map",
                "0:v:0",
                "-map",
                "[audio]",
                *video_args,
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-t",
                f"{duration:.3f}",
                "-shortest",
                str(output_path),
            ]
        )
        return output_path

    _run_ffmpeg(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_file),
            "-i",
            str(voiceover_path),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            *video_args,
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-t",
            f"{duration:.3f}",
            "-shortest",
            str(output_path),
        ]
    )
    return output_path


async def build_youtube_video_package(
    report: DailyProtectionReport,
    data_root: Path,
    render_video: bool = True,
    render_voiceover: bool = True,
) -> VideoPackage:
    slug = f"{report.as_of.isoformat()}-crypto-options-market-structure"
    output_dir = data_root / "content_assets" / "youtube" / slug
    output_dir.mkdir(parents=True, exist_ok=True)
    script = build_voiceover_script(report)
    duration_seconds = _seconds_for_text(script)
    script_path = output_dir / "voiceover.txt"
    subtitle_path = output_dir / "subtitles.srt"
    script_path.write_text(script, encoding="utf-8")
    subtitle_path.write_text(build_srt(script, duration_seconds), encoding="utf-8")
    frame_paths = render_video_frames(report, output_dir)
    thumbnail_path = output_dir / "thumbnail.png"
    shutil.copyfile(frame_paths[0], thumbnail_path)

    voiceover_path: Path | None = None
    video_path: Path | None = None
    intro_music_path: Path | None = None
    outro_music_path: Path | None = None
    background_music_path: Path | None = None
    has_voiceover = False
    if render_voiceover:
        voiceover_path = await _openai_tts(script, output_dir / "voiceover.mp3")
        has_voiceover = True
    if render_video and voiceover_path is not None:
        intro_music_path, outro_music_path = _generate_intro_outro_music(output_dir)
        library_track = _daily_music_track(
            data_root / "content_assets" / "music_library",
            f"{report.as_of.isoformat()}:{','.join(item.underlying for item in report.snapshots)}",
        )
        background_music_path = (
            _prepare_library_background_music(library_track, output_dir, duration_seconds, has_voiceover)
            if library_track
            else _generate_background_music(output_dir, duration_seconds)
        )
        video_path = _render_video(
            frame_paths,
            voiceover_path,
            output_dir / "youtube-video.mp4",
            duration_seconds,
            intro_music_path=intro_music_path,
            outro_music_path=outro_music_path,
            background_music_path=background_music_path,
            has_voiceover=has_voiceover,
        )
    elif render_video and not render_voiceover:
        voiceover_path = _generate_silent_voiceover(output_dir, duration_seconds)
        intro_music_path, outro_music_path = _generate_intro_outro_music(output_dir)
        library_track = _daily_music_track(
            data_root / "content_assets" / "music_library",
            f"{report.as_of.isoformat()}:{','.join(item.underlying for item in report.snapshots)}",
        )
        background_music_path = (
            _prepare_library_background_music(library_track, output_dir, duration_seconds, has_voiceover)
            if library_track
            else _generate_background_music(output_dir, duration_seconds)
        )
        video_path = _render_video(
            frame_paths,
            voiceover_path,
            output_dir / "youtube-video.mp4",
            duration_seconds,
            intro_music_path=intro_music_path,
            outro_music_path=outro_music_path,
            background_music_path=background_music_path,
            has_voiceover=has_voiceover,
        )

    metadata_path = output_dir / "youtube_metadata.json"
    metadata_path.write_text(
        json.dumps(
            build_youtube_metadata(
                report,
                video_path,
                thumbnail_path,
                intro_music_path,
                outro_music_path,
                background_music_path,
            ),
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    return VideoPackage(
        output_dir=output_dir,
        video_path=video_path,
        voiceover_path=voiceover_path,
        script_path=script_path,
        subtitle_path=subtitle_path,
        thumbnail_path=thumbnail_path,
        metadata_path=metadata_path,
        intro_music_path=intro_music_path,
        outro_music_path=outro_music_path,
        background_music_path=background_music_path,
        frame_paths=frame_paths,
        duration_seconds=duration_seconds,
        has_voiceover=has_voiceover,
    )

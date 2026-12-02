from __future__ import annotations

from fastapi import APIRouter, Response

from app.onchain_whale.schemas import WhalePublicResponse
from app.onchain_whale.service import onchain_whale_service


router = APIRouter(prefix="/onchain-whale", tags=["链上大户雷达"])


@router.get("/public", response_model=WhalePublicResponse)
async def public_whale_flow_radar(response: Response):
    payload = await onchain_whale_service.get_public_payload()
    response.headers["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    response.headers["X-Research-View"] = "public-delayed"
    return payload


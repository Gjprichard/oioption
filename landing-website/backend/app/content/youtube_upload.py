from __future__ import annotations

import json
import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs
from wsgiref.simple_server import WSGIRequestHandler, make_server

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload


YOUTUBE_UPLOAD_SCOPE = "https://www.googleapis.com/auth/youtube.upload"
YOUTUBE_API_SERVICE = "youtube"
YOUTUBE_API_VERSION = "v3"


@dataclass
class YouTubeUploadResult:
    video_id: str
    video_url: str
    privacy_status: str
    response_path: Path
    thumbnail_set: bool
    thumbnail_error: str | None


@dataclass
class YouTubeVideoCleanupResult:
    scanned: int
    deleted: int
    bytes_deleted: int
    retention_days: int
    skipped_without_upload_response: int
    deleted_paths: list[str]


def default_client_secret_path() -> Path:
    return Path(os.getenv("YOUTUBE_CLIENT_SECRET_FILE", "/data/secrets/youtube_client_secret.json"))


def default_token_path() -> Path:
    return Path(os.getenv("YOUTUBE_TOKEN_FILE", "/data/secrets/youtube_token.json"))


def authorize_youtube_upload(
    client_secret_path: Path,
    token_path: Path,
    port: int = 8088,
    open_browser: bool = True,
    host: str = "localhost",
    redirect_host: str = "localhost",
) -> Path:
    if not client_secret_path.exists():
        raise FileNotFoundError(f"YouTube OAuth client secret file not found: {client_secret_path}")

    token_path.parent.mkdir(parents=True, exist_ok=True)
    flow = InstalledAppFlow.from_client_secrets_file(str(client_secret_path), scopes=[YOUTUBE_UPLOAD_SCOPE])
    if host != redirect_host:
        credentials = _run_forwarded_oauth_server(flow, bind_host=host, redirect_host=redirect_host, port=port)
        token_path.write_text(credentials.to_json(), encoding="utf-8")
        return token_path

    credentials = flow.run_local_server(
        host=host,
        port=port,
        open_browser=open_browser,
        authorization_prompt_message="Open this URL in the channel owner's browser and approve YouTube upload access:\n{url}\n",
        success_message="YouTube upload authorization completed. You can close this browser tab.",
    )
    token_path.write_text(credentials.to_json(), encoding="utf-8")
    return token_path


class _QuietOAuthHandler(WSGIRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        return


def _run_forwarded_oauth_server(flow: InstalledAppFlow, bind_host: str, redirect_host: str, port: int) -> Credentials:
    flow.redirect_uri = f"http://{redirect_host}:{port}/"
    authorization_url, _state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    print("Open this URL in the channel owner's browser and approve YouTube upload access:", flush=True)
    print(authorization_url, flush=True)

    result: dict[str, str] = {}

    def app(environ: dict[str, Any], start_response: Any) -> list[bytes]:
        params = parse_qs(environ.get("QUERY_STRING", ""))
        if "error" in params:
            result["error"] = params["error"][0]
            start_response("400 Bad Request", [("Content-Type", "text/plain; charset=utf-8")])
            return [f"YouTube authorization failed: {result['error']}".encode("utf-8")]
        if "code" in params:
            result["code"] = params["code"][0]
            start_response("200 OK", [("Content-Type", "text/plain; charset=utf-8")])
            return [b"YouTube upload authorization completed. You can close this browser tab."]
        start_response("400 Bad Request", [("Content-Type", "text/plain; charset=utf-8")])
        return [b"Missing OAuth authorization code."]

    with make_server(bind_host, port, app, handler_class=_QuietOAuthHandler) as server:
        server.handle_request()

    if result.get("error"):
        raise RuntimeError(f"YouTube authorization failed: {result['error']}")
    if not result.get("code"):
        raise RuntimeError("YouTube authorization did not return an authorization code.")

    flow.fetch_token(code=result["code"])
    return flow.credentials


def _load_credentials(token_path: Path) -> Credentials:
    if not token_path.exists():
        raise FileNotFoundError(
            f"YouTube OAuth token file not found: {token_path}. Run scripts/youtube_oauth_bootstrap.py once first."
        )

    credentials = Credentials.from_authorized_user_file(str(token_path), scopes=[YOUTUBE_UPLOAD_SCOPE])
    if credentials.expired and credentials.refresh_token:
        credentials.refresh(Request())
        token_path.write_text(credentials.to_json(), encoding="utf-8")
    if not credentials.valid:
        raise RuntimeError(f"YouTube OAuth token is invalid or missing refresh access: {token_path}")
    return credentials


def _load_metadata(metadata_path: Path) -> dict[str, Any]:
    if not metadata_path.exists():
        raise FileNotFoundError(f"YouTube metadata file not found: {metadata_path}")
    return json.loads(metadata_path.read_text(encoding="utf-8"))


def _resolve_video_path(metadata: dict[str, Any], metadata_path: Path, override: Path | None = None) -> Path:
    if override:
        video_path = override
    elif metadata.get("videoPath"):
        video_path = Path(str(metadata["videoPath"]))
    else:
        video_path = metadata_path.parent / "youtube-video.mp4"

    if not video_path.exists():
        raise FileNotFoundError(f"YouTube video file not found: {video_path}")
    return video_path


def _existing_upload_result(metadata_path: Path) -> YouTubeUploadResult | None:
    response_path = metadata_path.with_name("youtube_upload_response.json")
    if not response_path.exists():
        return None

    try:
        payload = json.loads(response_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None

    video_id = str(payload.get("videoId") or "").strip()
    video_url = str(payload.get("videoUrl") or "").strip()
    privacy_status = str(payload.get("privacyStatus") or "").strip()
    if not video_id or not video_url or not privacy_status:
        return None

    return YouTubeUploadResult(
        video_id=video_id,
        video_url=video_url,
        privacy_status=privacy_status,
        response_path=response_path,
        thumbnail_set=bool(payload.get("thumbnailSet", False)),
        thumbnail_error=str(payload["thumbnailError"]) if payload.get("thumbnailError") else None,
    )


def upload_youtube_video(
    metadata_path: Path,
    token_path: Path | None = None,
    video_path: Path | None = None,
    privacy_status: str | None = None,
    notify_subscribers: bool = False,
    upload_thumbnail: bool = True,
) -> YouTubeUploadResult:
    metadata = _load_metadata(metadata_path)
    existing_result = _existing_upload_result(metadata_path)
    if existing_result is not None:
        return existing_result
    resolved_video_path = _resolve_video_path(metadata, metadata_path, video_path)
    resolved_token_path = token_path or default_token_path()
    credentials = _load_credentials(resolved_token_path)
    service = build(YOUTUBE_API_SERVICE, YOUTUBE_API_VERSION, credentials=credentials)

    requested_privacy = privacy_status or str(metadata.get("privacyStatus") or "unlisted")
    body = {
        "snippet": {
            "title": str(metadata["title"])[:100],
            "description": str(metadata.get("description") or ""),
            "categoryId": str(metadata.get("categoryId") or "28"),
            "tags": list(metadata.get("tags") or []),
        },
        "status": {
            "privacyStatus": requested_privacy,
            "selfDeclaredMadeForKids": bool(metadata.get("madeForKids", False)),
            "containsSyntheticMedia": True,
        },
    }

    media = MediaFileUpload(str(resolved_video_path), mimetype="video/*", chunksize=8 * 1024 * 1024, resumable=True)
    request = service.videos().insert(
        part="snippet,status",
        body=body,
        media_body=media,
        notifySubscribers=notify_subscribers,
    )

    response: dict[str, Any] | None = None
    while response is None:
        try:
            _status, response = request.next_chunk()
        except HttpError as exc:
            raise RuntimeError(f"YouTube upload failed: {exc}") from exc

    video_id = str(response["id"])
    thumbnail_set = False
    thumbnail_error: str | None = None

    thumbnail_path = Path(str(metadata.get("thumbnailPath") or metadata_path.parent / "thumbnail.png"))
    if upload_thumbnail and thumbnail_path.exists():
        try:
            thumbnail_media = MediaFileUpload(str(thumbnail_path), mimetype="image/png", resumable=False)
            service.thumbnails().set(videoId=video_id, media_body=thumbnail_media).execute()
            thumbnail_set = True
        except HttpError as exc:
            thumbnail_error = f"YouTube thumbnail upload failed: {exc}"

    response_path = metadata_path.with_name("youtube_upload_response.json")
    response_payload = {
        "videoId": video_id,
        "videoUrl": f"https://www.youtube.com/watch?v={video_id}",
        "privacyStatus": requested_privacy,
        "metadataPath": str(metadata_path),
        "videoPath": str(resolved_video_path),
        "thumbnailPath": str(thumbnail_path) if thumbnail_path.exists() else None,
        "thumbnailSet": thumbnail_set,
        "thumbnailError": thumbnail_error,
        "notifySubscribers": notify_subscribers,
        "response": response,
    }
    response_path.write_text(json.dumps(response_payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return YouTubeUploadResult(
        video_id=video_id,
        video_url=response_payload["videoUrl"],
        privacy_status=requested_privacy,
        response_path=response_path,
        thumbnail_set=thumbnail_set,
        thumbnail_error=thumbnail_error,
    )


def cleanup_uploaded_youtube_videos(
    youtube_root: Path,
    retention_days: int = 1,
) -> YouTubeVideoCleanupResult:
    retention_days = max(0, retention_days)
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    scanned = 0
    deleted = 0
    bytes_deleted = 0
    skipped_without_upload_response = 0
    deleted_paths: list[str] = []

    if not youtube_root.exists():
        return YouTubeVideoCleanupResult(
            scanned=0,
            deleted=0,
            bytes_deleted=0,
            retention_days=retention_days,
            skipped_without_upload_response=0,
            deleted_paths=[],
        )

    for video_path in sorted(youtube_root.glob("*/youtube-video.mp4")):
        scanned += 1
        upload_response_path = video_path.with_name("youtube_upload_response.json")
        if not upload_response_path.exists():
            skipped_without_upload_response += 1
            continue
        try:
            stat = video_path.stat()
        except FileNotFoundError:
            continue
        modified_at = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)
        if modified_at >= cutoff:
            continue
        try:
            video_path.unlink()
        except FileNotFoundError:
            continue
        deleted += 1
        bytes_deleted += stat.st_size
        deleted_paths.append(str(video_path))

    return YouTubeVideoCleanupResult(
        scanned=scanned,
        deleted=deleted,
        bytes_deleted=bytes_deleted,
        retention_days=retention_days,
        skipped_without_upload_response=skipped_without_upload_response,
        deleted_paths=deleted_paths,
    )

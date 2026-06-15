from __future__ import annotations

import hashlib
from pathlib import Path
from uuid import uuid4

from app.core.config import settings
from fastapi import UploadFile


class StorageService:
    def save_upload(self, upload_file: UploadFile) -> tuple[Path, bytes, str]:
        payload = upload_file.file.read()
        digest = hashlib.sha256(payload).hexdigest()
        suffix = Path(upload_file.filename or "upload.bin").suffix.lower()
        filename = f"{uuid4()}{suffix}"
        target_path = settings.uploads_path / filename
        target_path.write_bytes(payload)
        return target_path, payload, digest

    def build_media_url(self, path: str | None) -> str | None:
        if not path:
            return None
        normalized = Path(path).as_posix()
        if "storage/" in normalized:
            normalized = normalized.split("storage/", maxsplit=1)[1]
        return f"/media/{normalized}"


storage_service = StorageService()

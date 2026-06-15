from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from app.core.config import settings
from PIL import ExifTags, Image, ImageOps

try:
    from imquality import brisque as brisque_module
except Exception:  # pragma: no cover - optional dependency
    brisque_module = None


@dataclass
class AnalysisArtifacts:
    metadata: dict[str, Any]
    thumbnail_path: str
    blur_score: float
    exposure_score: float
    resolution_score: float
    brisque_score: float | None
    quality_score: float


class ImageAnalysisService:
    def open_image(self, payload: bytes) -> Image.Image:
        image = Image.open(BytesIO(payload))
        return ImageOps.exif_transpose(image)

    def create_thumbnail(self, image: Image.Image, source_path: Path) -> str:
        thumbnail = image.copy()
        thumbnail.thumbnail((settings.thumbnail_max_size, settings.thumbnail_max_size))
        target = settings.thumbnails_path / f"{source_path.stem}.jpg"
        thumbnail.convert("RGB").save(target, format="JPEG", quality=88)
        return str(target)

    def extract_metadata(self, image: Image.Image, upload_filename: str, file_size: int) -> dict[str, Any]:
        exif_data = image.getexif()
        exif_mapped = {
            ExifTags.TAGS.get(key, str(key)): value
            for key, value in exif_data.items()
            if isinstance(value, (str, int, float))
        }
        captured_at = self._parse_exif_datetime(exif_mapped.get("DateTimeOriginal"))
        return {
            "filename": upload_filename,
            "format": image.format or Path(upload_filename).suffix.lstrip(".").upper() or "UNKNOWN",
            "width": image.width,
            "height": image.height,
            "file_size_bytes": file_size,
            "captured_at": captured_at.isoformat() if captured_at else None,
            "exif": exif_mapped,
        }

    def analyze(self, payload: bytes, upload_filename: str, source_path: Path) -> AnalysisArtifacts:
        image = self.open_image(payload)
        thumbnail_path = self.create_thumbnail(image, source_path)
        metadata = self.extract_metadata(image, upload_filename, len(payload))
        cv_image = cv2.cvtColor(np.array(image.convert("RGB")), cv2.COLOR_RGB2BGR)
        gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
        blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        mean_luma = float(np.mean(gray))
        exposure_score = max(0.0, 1.0 - abs(mean_luma - 127.5) / 127.5)
        megapixels = (image.width * image.height) / 1_000_000
        resolution_score = min(megapixels / 12.0, 1.0)
        brisque_score = self._compute_brisque(image)
        quality_score = self._combine_quality(blur_score, exposure_score, resolution_score, brisque_score)
        return AnalysisArtifacts(
            metadata=metadata,
            thumbnail_path=thumbnail_path,
            blur_score=blur_score,
            exposure_score=exposure_score,
            resolution_score=resolution_score,
            brisque_score=brisque_score,
            quality_score=quality_score,
        )

    def _combine_quality(
        self,
        blur_score: float,
        exposure_score: float,
        resolution_score: float,
        brisque_score: float | None,
    ) -> float:
        blur_component = min(blur_score / max(settings.blur_min_score * 2, 1.0), 1.0)
        brisque_component = 1.0 if brisque_score is None else max(0.0, 1.0 - min(brisque_score / 100.0, 1.0))
        score = (blur_component * 0.45) + (exposure_score * 0.25) + (resolution_score * 0.2) + (
            brisque_component * 0.1
        )
        return round(min(max(score, 0.0), 1.0), 4)

    def _compute_brisque(self, image: Image.Image) -> float | None:
        if not settings.enable_brisque or brisque_module is None:
            return None
        try:
            return float(brisque_module.score(image.convert("RGB")))
        except Exception:
            return None

    def _parse_exif_datetime(self, value: Any) -> datetime | None:
        if not isinstance(value, str):
            return None
        for fmt in ("%Y:%m:%d %H:%M:%S", "%Y-%m-%d %H:%M:%S"):
            try:
                return datetime.strptime(value, fmt)
            except ValueError:
                continue
        return None


image_analysis_service = ImageAnalysisService()

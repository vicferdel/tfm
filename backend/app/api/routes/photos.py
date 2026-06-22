from uuid import UUID

from app.db.session import SessionLocal, get_db
from app.models import DecisionType, ProcessingStatus
from app.schemas.photo import (
    BulkPhotoDeletePayload,
    BulkPhotoDeleteResponse,
    DecisionPayload,
    DecisionResponse,
    PhotosListResponse,
    SimilarPhotoRead,
    SimilarPhotosResponse,
)
from app.services.grouping import grouping_service
from app.services.photo_service import photo_service
from app.services.storage import storage_service
from app.services.vector_store import vector_store_service
from app.tasks.photo_tasks import analyze_photo_task
from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

router = APIRouter()


def _refresh_similarity_state() -> None:
    db = SessionLocal()
    try:
        grouping_service.refresh_neighbors_and_groups(db)
    finally:
        db.close()


@router.post("/upload", response_model=DecisionResponse, status_code=status.HTTP_202_ACCEPTED)
def upload_photo(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos de imagen.")
    storage_path, payload, digest = storage_service.save_upload(file)
    existing_photo = photo_service.get_photo_by_sha256(db, digest)
    if existing_photo is not None:
        if storage_path.exists():
            storage_path.unlink()
        return DecisionResponse(
            photo_id=existing_photo.id,
            decision_type=DecisionType.ignore,
            protected_from_deletion=photo_service.serialize_photo(existing_photo).protected_from_deletion,
            message="La imagen ya existia en la galeria.",
        )
    photo = photo_service.create_photo(
        db,
        original_filename=file.filename or storage_path.name,
        storage_path=str(storage_path),
        sha256=digest,
        mime_type=file.content_type,
        file_size_bytes=len(payload),
    )
    analyze_photo_task.delay(str(photo.id))
    return DecisionResponse(
        photo_id=photo.id,
        decision_type=DecisionType.ignore,
        protected_from_deletion=False,
        message="Imagen subida y enviada a análisis.",
    )


@router.get("", response_model=PhotosListResponse)
def list_photos(db: Session = Depends(get_db)):
    photos = photo_service.list_photos(db)
    return PhotosListResponse(items=[photo_service.serialize_photo(photo) for photo in photos])


@router.get("/{photo_id}/similar", response_model=SimilarPhotosResponse)
def list_similar_photos(photo_id: UUID, db: Session = Depends(get_db)):
    photo = photo_service.get_photo(db, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Foto no encontrada.")
    if photo.processing_status != ProcessingStatus.ready or photo.quality_metrics is None:
        raise HTTPException(status_code=409, detail="La foto todavía no está lista para calcular similitud.")

    ready_photos = photo_service.list_ready_photos(db)
    photos_by_id = {current.id: current for current in ready_photos}
    items = []
    for related_photo, score in photo_service.list_similar_photos(photo, photos_by_id):
        group_type = grouping_service.relation_type(score)
        if group_type is None:
            continue
        items.append(
            SimilarPhotoRead(
                photo=photo_service.serialize_photo(related_photo),
                similarity_score=score,
                group_type=group_type,
            )
        )
    return SimilarPhotosResponse(source_photo_id=photo_id, items=items)


@router.post("/bulk-delete", response_model=BulkPhotoDeleteResponse)
def bulk_delete_photos(
    payload: BulkPhotoDeletePayload,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if not payload.photo_ids:
        raise HTTPException(status_code=400, detail="Debes indicar al menos una foto.")

    photos = []
    for photo_id in payload.photo_ids:
        photo = photo_service.get_photo(db, photo_id)
        if photo is not None:
            photos.append(photo)

    deleted_ids = photo_service.delete_photos(db, photos)
    try:
        vector_store_service.delete_photo_embeddings(deleted_ids)
    except Exception:
        pass
    background_tasks.add_task(_refresh_similarity_state)
    return BulkPhotoDeleteResponse(
        deleted_count=len(deleted_ids),
        message=f"{len(deleted_ids)} fotos eliminadas.",
    )


@router.delete("/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_photo(
    photo_id: UUID,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    photo = photo_service.get_photo(db, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Foto no encontrada.")
    photo_service.delete_photo(db, photo)
    try:
        vector_store_service.delete_photo_embedding(photo_id)
    except Exception:
        pass
    background_tasks.add_task(_refresh_similarity_state)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{photo_id}/decision", response_model=DecisionResponse)
def create_decision(photo_id: UUID, payload: DecisionPayload, db: Session = Depends(get_db)):
    photo = photo_service.get_photo(db, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Foto no encontrada.")
    photo_service.create_decision(db, photo, payload.decision_type, payload.note)
    grouping_service.rebuild_groups(db)
    refreshed = photo_service.get_photo(db, photo_id)
    return DecisionResponse(
        photo_id=photo_id,
        decision_type=payload.decision_type,
        protected_from_deletion=photo_service.serialize_photo(refreshed).protected_from_deletion if refreshed else False,
        message="Decisión registrada.",
    )


@router.post("/{photo_id}/reanalyze", response_model=DecisionResponse, status_code=status.HTTP_202_ACCEPTED)
def reanalyze_photo(photo_id: UUID, db: Session = Depends(get_db)):
    photo = photo_service.get_photo(db, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Foto no encontrada.")
    analyze_photo_task.delay(str(photo_id))
    return DecisionResponse(
        photo_id=photo_id,
        decision_type=DecisionType.ignore,
        protected_from_deletion=photo_service.serialize_photo(photo).protected_from_deletion,
        message="Reanálisis programado.",
    )

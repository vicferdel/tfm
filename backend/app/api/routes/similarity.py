from app.db.session import get_db
from app.schemas.photo import DeletionSuggestionsResponse, SimilarityGroupsResponse
from app.services.photo_service import photo_service
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

router = APIRouter()


@router.get("/similarity-groups", response_model=SimilarityGroupsResponse)
def list_similarity_groups(db: Session = Depends(get_db)):
    groups = photo_service.list_groups(db)
    return SimilarityGroupsResponse(items=[photo_service.serialize_group(group) for group in groups])


@router.get("/deletion-suggestions", response_model=DeletionSuggestionsResponse)
def list_deletion_suggestions(db: Session = Depends(get_db)):
    suggestions = photo_service.list_suggestions(db)
    return DeletionSuggestionsResponse(
        items=[photo_service.serialize_suggestion(suggestion) for suggestion in suggestions]
    )

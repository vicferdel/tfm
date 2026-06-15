from app.core.config import settings
from celery import Celery


celery_app = Celery("photo_mvp", broker=settings.redis_url, backend=settings.redis_url)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    task_always_eager=settings.use_eager_tasks,
    task_eager_propagates=True,
)
celery_app.autodiscover_tasks(["app.tasks"])

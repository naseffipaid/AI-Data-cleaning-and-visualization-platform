from fastapi import FastAPI

from app.api.v1.routes.analysis import router as analysis_router
from app.api.v1.routes.cleaning import router as cleaning_router
from app.core.config import settings

app = FastAPI(title=settings.app_name)

app.include_router(analysis_router, prefix=settings.api_v1_prefix)
app.include_router(cleaning_router, prefix=settings.api_v1_prefix)


@app.get("/health")
def health():
    return {"status": "ok"}
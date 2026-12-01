import os
from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_session
from app.models import Opportunity

cors_origin = os.environ.get("CORS_ORIGIN", "http://localhost:5173").strip()
if not cors_origin:
    raise ValueError("CORS_ORIGIN must not be empty")

app = FastAPI(title="Robecruit API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[cors_origin],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


class OpportunityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    company_name: str | None
    status: str
    source: str | None
    created_at: datetime
    updated_at: datetime


class OpportunityCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    company_name: str | None = None
    source: str | None = None

    @field_validator("company_name", "source")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


@app.get("/api/opportunities", response_model=list[OpportunityResponse])
def list_opportunities(session: Annotated[Session, Depends(get_session)]) -> list[Opportunity]:
    return list(session.scalars(select(Opportunity).order_by(Opportunity.created_at, Opportunity.id)))


@app.post("/api/opportunities", response_model=OpportunityResponse, status_code=201)
def create_opportunity(
    payload: OpportunityCreate, session: Annotated[Session, Depends(get_session)]
) -> Opportunity:
    opportunity = Opportunity(**payload.model_dump())
    session.add(opportunity)
    session.commit()
    session.refresh(opportunity)
    return opportunity

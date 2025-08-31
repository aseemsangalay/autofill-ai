from pydantic import BaseModel, Field as PydanticField, validator
from typing import List, Optional, Literal
from datetime import datetime

class Field(BaseModel):
    label: str = PydanticField(..., description="Field label")
    value: str = PydanticField(..., description="Field value")

class IngestRequest(BaseModel):
    fields: List[Field] = PydanticField(..., description="List of fields to ingest")
    
    @validator('fields')
    def validate_fields_count(cls, v):
        if len(v) > 200:
            raise ValueError("Maximum 200 fields allowed")
        return v

class IngestResponse(BaseModel):
    success: bool = PydanticField(..., description="Operation success status")
    count: int = PydanticField(..., description="Number of fields processed")

class LearnRequest(BaseModel):
    fields: List[Field] = PydanticField(..., description="List of fields to learn")
    
    @validator('fields')
    def validate_fields_count(cls, v):
        if len(v) > 200:
            raise ValueError("Maximum 200 fields allowed")
        return v

class LearnResponse(BaseModel):
    success: bool = PydanticField(..., description="Operation success status")
    count: Optional[int] = PydanticField(None, description="Number of fields learned")

class PlanField(BaseModel):
    id: str = PydanticField(..., description="Field identifier")
    label: str = PydanticField(..., description="Field label")
    type: Optional[str] = PydanticField(None, description="Field type")
    nameAttr: Optional[str] = PydanticField(None, description="Name attribute")
    value: Optional[str] = PydanticField(None, description="Field value")

class PlanRequest(BaseModel):
    fields: List[PlanField] = PydanticField(..., description="List of fields to plan")
    
    @validator('fields')
    def validate_fields_count(cls, v):
        if len(v) > 200:
            raise ValueError("Maximum 200 fields allowed")
        return v

class PlanFieldResponse(BaseModel):
    id: str = PydanticField(..., description="Field identifier")
    value: str = PydanticField(..., description="Autofilled value")
    confidence: float = PydanticField(..., ge=0.0, le=1.0, description="Confidence score")
    source: Literal["profile", "llm", "unknown"] = PydanticField(..., description="Source of the value")

class PlanResponse(BaseModel):
    plan: List[PlanFieldResponse] = PydanticField(..., description="Autofill plan")

class PingResponse(BaseModel):
    status: str = PydanticField(..., description="Service status")
    version: str = PydanticField(..., description="API version")
    embed_model: str = PydanticField(..., description="Embedding model in use")
    llm_backend: str = PydanticField(..., description="LLM backend in use")

class KBEntry(BaseModel):
    id: str = PydanticField(..., description="Unique identifier")
    label: str = PydanticField(..., description="Field label")
    value: str = PydanticField(..., description="Field value")
    canonical: Optional[str] = PydanticField(None, description="Canonical field name")
    created_at: datetime = PydanticField(..., description="Creation timestamp")
    updated_at: datetime = PydanticField(..., description="Last update timestamp")
    learned: bool = PydanticField(False, description="Whether this was learned")

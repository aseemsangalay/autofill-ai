import logging
from typing import List, Dict
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from .config import config
from .models import (
    IngestRequest, IngestResponse, LearnRequest, LearnResponse,
    PlanRequest, PlanResponse, PingResponse, PlanFieldResponse
)
from .kb import get_kb
from .embedder import get_embedder
from .llm import get_llm_adapter
from .canonical import CanonicalField, get_canonical_for_label, get_synonyms_for_canonical
from .formatter import Formatter
from .seeds import seed_knowledge_base
from .logging_conf import setup_logging, get_logger

# Setup logging
setup_logging()

# Create FastAPI app
app = FastAPI(
    title="Autofill AI Backend",
    description="Intelligent form autofill backend with semantic search and LLM integration",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Get logger
logger = get_logger(__name__)

# Global instances
kb = None
embedder = None
llm_adapter = None

@app.on_event("startup")
async def startup_event():
    """Initialize components on startup."""
    global kb, embedder, llm_adapter
    
    try:
        logger.info("Starting Autofill AI Backend")
        
        # Initialize components
        kb = get_kb()
        embedder = get_embedder()
        llm_adapter = get_llm_adapter()
        
        # Seed knowledge base if empty
        seed_count = seed_knowledge_base()
        if seed_count > 0:
            logger.info(f"Seeded knowledge base with {seed_count} demo fields")
        
        logger.info("Autofill AI Backend started successfully")
        
    except Exception as e:
        logger.error(f"Failed to start application: {e}")
        raise

@app.get("/v1/ping", response_model=PingResponse)
async def ping():
    """Health check endpoint."""
    try:
        return PingResponse(
            status="ok",
            version="1.0.0",
            embed_model=embedder.get_model_name() if embedder else "unknown",
            llm_backend=config.LLM_BACKEND
        )
    except Exception as e:
        logger.error(f"Error in ping endpoint: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/v1/ingest", response_model=IngestResponse)
async def ingest_fields(request: IngestRequest):
    """Ingest fields into the knowledge base."""
    try:
        # Convert to list of dictionaries
        fields = [{"label": field.label, "value": field.value} for field in request.fields]
        
        # Upsert fields
        count = kb.upsert_fields(fields, learned=False)
        
        logger.info(f"Ingested {count} fields into knowledge base")
        
        return IngestResponse(success=True, count=count)
        
    except Exception as e:
        logger.error(f"Error in ingest endpoint: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/v1/learn", response_model=LearnResponse)
async def learn_fields(request: LearnRequest):
    """Learn fields and mark them as learned."""
    try:
        logger.info(f"Learning request received with {len(request.fields)} fields")
        
        # Convert to list of dictionaries
        fields = [{"label": field.label, "value": field.value} for field in request.fields]
        
        # Log what we're learning
        for field in fields:
            logger.info(f"Learning: {field['label']} = {field['value']}")
        
        # Upsert fields as learned
        count = kb.upsert_fields(fields, learned=True)
        
        logger.info(f"Successfully learned {count} fields")
        
        return LearnResponse(success=True, count=count)
        
    except Exception as e:
        logger.error(f"Error in learn endpoint: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/v1/plan", response_model=PlanResponse)
async def plan_autofill(request: PlanRequest):
    """Generate autofill plan for form fields."""
    try:
        plan = []
        
        # Extract labels for batch processing
        labels = [field.label for field in request.fields]
        
        # Batch embed all labels
        label_embeddings = embedder.encode(labels)
        
        for i, field in enumerate(request.fields):
            field_id = field.id
            field_label = field.label
            
            # Query knowledge base for similar fields
            similar_entries = kb.query_similar(field_label, n_results=3)
            
            best_match = None
            confidence = 0.0
            source = "unknown"
            
            if similar_entries:
                # Check if top similarity meets threshold
                top_entry = similar_entries[0]
                if top_entry["similarity"] >= config.SIM_THRESHOLD:
                    best_match = top_entry
                    confidence = top_entry["similarity"]
                    source = "profile"
            
            # If no good match found, try LLM mapping
            if not best_match and llm_adapter.is_available():
                try:
                    # Map label to canonical using LLM
                    mappings = llm_adapter.map_labels_to_canonical([field_label])
                    
                    if mappings:
                        mapping = mappings[0]
                        canonical = mapping.get("canonical")
                        llm_confidence = mapping.get("confidence", 0.0)
                        
                        if canonical and canonical != "OTHER":
                            # Search knowledge base by canonical
                            canonical_entries = kb.search_by_canonical(canonical, n_results=1)
                            
                            if canonical_entries:
                                best_match = canonical_entries[0]
                                # Combine LLM confidence with retrieval confidence
                                confidence = min(llm_confidence * 0.85, 1.0)
                                source = "llm"
                            else:
                                # Try searching by synonyms
                                synonyms = get_synonyms_for_canonical(CanonicalField(canonical))
                                for synonym in synonyms:
                                    synonym_entries = kb.query_similar(synonym, n_results=1)
                                    if synonym_entries and synonym_entries[0]["similarity"] >= 0.7:
                                        best_match = synonym_entries[0]
                                        confidence = min(llm_confidence * 0.85, 1.0)
                                        source = "llm"
                                        break
                
                except Exception as e:
                    logger.warning(f"LLM mapping failed for field {field_label}: {e}")
            
            # Get value and format it
            value = ""
            if best_match:
                value = best_match["value"]
                
                # Determine canonical field for formatting
                canonical = best_match.get("canonical")
                if not canonical:
                    canonical = get_canonical_for_label(field_label).value
                
                # Format the value
                formatted_value, confidence_adjustment = Formatter.format_field(
                    value, CanonicalField(canonical), field_label
                )
                
                # Apply confidence adjustment
                confidence *= confidence_adjustment
                value = formatted_value
            
            # Create plan field response
            plan_field = PlanFieldResponse(
                id=field_id,
                value=value,
                confidence=max(0.0, min(1.0, confidence)),  # Clamp to 0-1
                source=source
            )
            
            plan.append(plan_field)
        
        logger.info(f"Generated autofill plan for {len(plan)} fields")
        
        return PlanResponse(plan=plan)
        
    except Exception as e:
        logger.error(f"Error in plan endpoint: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler."""
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """HTTP exception handler."""
    logger.warning(f"HTTP exception: {exc.status_code} - {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=config.HOST,
        port=config.PORT,
        reload=True
    )

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
import logging
import sys, os

sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from database.connection import get_db
from security.auth import get_current_user
from nlp.extractor import nlp_extractor

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/nlp", tags=["NLP Pipeline"])


class ExtractRequest(BaseModel):
    clinical_text: str


class FormRequest(BaseModel):
    symptoms: List[str]
    age_range: Optional[str] = "unknown"
    sex: Optional[str] = "unknown"
    onset: Optional[str] = "unknown"
    family_history: Optional[bool] = False


@router.post("/extract")
async def extract_features(request: ExtractRequest, db: Session = Depends(get_db)):
    try:
        if not request.clinical_text or len(request.clinical_text.strip()) < 5:
            raise HTTPException(status_code=400, detail="Text too short")

        logger.info(f"Extracting from text: {request.clinical_text[:100]}...")
        features = nlp_extractor.extract(request.clinical_text)
        logger.info(f"Extracted {features['total_symptoms_found']} symptoms")

        return {
            "success":  True,
            "features": features,
            "text_length": len(request.clinical_text),
            "symptoms_found": features["total_symptoms_found"],
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"NLP extract error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/extract-from-form")
async def extract_from_form(request: FormRequest):
    try:
        features = nlp_extractor.extract_from_form(
            symptoms=request.symptoms,
            age_range=request.age_range,
            sex=request.sex,
            onset=request.onset,
            family_history=request.family_history,
        )
        return {"success": True, "features": features}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/test")
async def test_nlp():
    test_text = """
    Patient is a 10-year-old with progressive ataxia, seizures and cognitive decline.
    Muscle weakness noted. No hepatomegaly. No splenomegaly.
    Family history negative. Rapidly progressive course.
    """
    features = nlp_extractor.extract(test_text)
    return {
        "test_text":           test_text,
        "confirmed_symptoms":  [s["name"] for s in features["confirmed_symptoms"]],
        "negated_symptoms":    [s["name"] for s in features["negated_symptoms"]],
        "onset_age":           features["onset_age"],
        "total_symptoms_found": features["total_symptoms_found"],
    }


@router.get("/hpo/search/{symptom}")
async def search_hpo(symptom: str):
    try:
        hpo_map = nlp_extractor.hpo_loader.symptom_index or {}
        results = []
        sym_lower = symptom.lower()
        for term, code in hpo_map.items():
            if sym_lower in term.lower():
                results.append({"term": term, "hpo_code": code})
            if len(results) >= 10:
                break
        return {"symptom": symptom, "results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

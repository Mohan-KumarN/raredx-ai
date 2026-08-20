from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
import logging, uuid, json

from database.connection import get_db
from database.models import Case, Diagnosis, AgentOutput, AuditLog
from security.auth import get_current_user
from agents.discussion_engine import DiscussionEngine

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/agents", tags=["Agents"])

discussion_engine = DiscussionEngine()


class SymptomItem(BaseModel):
    name: str
    hpo_code: Optional[str] = "HP:0000001"
    source:   Optional[str] = "form"


class FamilyHistory(BaseModel):
    has_family_history: Optional[bool] = False
    consanguinity:      Optional[bool] = False


class PatientFeatures(BaseModel):
    confirmed_symptoms: Optional[List] = []
    negated_symptoms:   Optional[List] = []
    onset_age:          Optional[str]  = "unknown"
    family_history:     Optional[dict] = {}
    progression:        Optional[str]  = "progressive"
    total_symptoms_found: Optional[int] = 0


class AnalyzeRequest(BaseModel):
    patient_features: PatientFeatures
    case_id:          Optional[str] = None
    rag_results:      Optional[List] = []


def _save_case_to_db(db: Session, patient_features: dict, result: dict, case_id_str: str):
    try:
        # Check if case already exists
        existing = None
        try:
            existing = db.query(Case).filter(
                Case.id == case_id_str
            ).first()
        except Exception:
            pass

        if not existing:
            # Try to find by string match
            all_cases = db.query(Case).all()
            for c in all_cases:
                if str(c.id) == case_id_str:
                    existing = c
                    break

        symptoms = patient_features.get("confirmed_symptoms", [])
        onset    = patient_features.get("onset_age", "unknown")
        family   = patient_features.get("family_history", {})

        if existing:
            # Update existing case
            existing.symptoms       = symptoms
            existing.onset_age      = onset
            existing.family_history = family
            case_obj = existing
            logger.info(f"Updated existing case: {case_obj.id}")
        else:
            # Create new case
            new_id   = uuid.uuid4()
            case_obj = Case(
                id             = new_id,
                symptoms       = symptoms,
                hpo_codes      = [s.get("hpo_code","") if isinstance(s,dict) else "" for s in symptoms],
                onset_age      = onset,
                family_history = family,
                status         = "completed",
            )
            db.add(case_obj)
            db.flush()
            logger.info(f"Created new case: {case_obj.id}")

        # Save diagnosis
        fusion   = result.get("fusion_result", {})
        top5     = fusion.get("top5", [])
        top5_raw = []
        for item in top5:
            top5_raw.append({
                "rank":       item.get("rank", 1),
                "disease":    item.get("disease", "Unknown"),
                "confidence": item.get("confidence", 0),
                "orpha_code": item.get("orpha_code", ""),
            })

        # Check existing diagnosis
        existing_diag = None
        all_diags = db.query(Diagnosis).all()
        for d in all_diags:
            if str(d.case_id) == str(case_obj.id):
                existing_diag = d
                break

        if existing_diag:
            existing_diag.top5_final         = top5_raw
            existing_diag.uncertainty_flagged = fusion.get("uncertainty_flagged", False)
            diag_obj = existing_diag
        else:
            diag_obj = Diagnosis(
                id                 = uuid.uuid4(),
                case_id            = case_obj.id,
                top5_final         = top5_raw,
                uncertainty_flagged= fusion.get("uncertainty_flagged", False),
                clinician_approved = False,
                clinician_notes    = "",
            )
            db.add(diag_obj)

        # Save agent outputs
        for round_data in result.get("all_rounds", [])[:1]:
            for agent_name, agent_result in round_data.items():
                try:
                    ao = AgentOutput(
                        id                 = uuid.uuid4(),
                        case_id            = case_obj.id,
                        agent_name         = agent_name,
                        round_number       = 1,
                        top3_diseases      = agent_result.get("top3_diseases", []),
                        overall_confidence = agent_result.get("overall_confidence", 0),
                        specialist_notes   = agent_result.get("specialist_notes", {}),
                    )
                    db.add(ao)
                except Exception as ae:
                    logger.warning(f"Agent output save failed: {ae}")

        # Audit log
        try:
            log = AuditLog(
                id         = uuid.uuid4(),
                case_id    = case_obj.id,
                actor_id   = str(uuid.uuid4()),
                action     = "analysis_completed",
                details    = {
                    "rounds":     result.get("rounds_completed", 1),
                    "top_disease":top5_raw[0].get("disease","") if top5_raw else "",
                    "confidence": top5_raw[0].get("confidence",0) if top5_raw else 0,
                },
                ip_address = "127.0.0.1",
            )
            db.add(log)
        except Exception as le:
            logger.warning(f"Audit log failed: {le}")

        db.commit()
        logger.info(f"Case saved to DB: {case_obj.id}")
        return str(case_obj.id)

    except Exception as e:
        logger.error(f"Save case error: {e}")
        import traceback; traceback.print_exc()
        try:
            db.rollback()
        except Exception:
            pass
        return case_id_str


@router.post("/analyze")
async def analyze_case(
    request: AnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        features = request.patient_features.dict()
        logger.info(f"Analyzing case with {len(features.get('confirmed_symptoms', []))} symptoms")

        # Run AI discussion
        result = discussion_engine.run_discussion(
            patient_features = features,
            rag_results      = request.rag_results or [],
            case_id          = request.case_id,
        )

        # Save to database
        saved_id = _save_case_to_db(db, features, result, request.case_id or str(uuid.uuid4()))
        result["saved_case_id"] = saved_id

        logger.info(f"Analysis complete - saved case: {saved_id}")
        return result

    except Exception as e:
        logger.error(f"Analysis error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def get_status(current_user: dict = Depends(get_current_user)):
    agents = [
        {"name":"GP",           "status":"online","weight":1.0,"specialty":"General Practice"},
        {"name":"Neurologist",  "status":"online","weight":1.2,"specialty":"Neurology"},
        {"name":"Geneticist",   "status":"online","weight":1.5,"specialty":"Clinical Genetics"},
        {"name":"Radiologist",  "status":"online","weight":1.1,"specialty":"Radiology"},
        {"name":"Immunologist", "status":"online","weight":1.2,"specialty":"Immunology"},
        {"name":"Meta-Agent",   "status":"online","weight":1.3,"specialty":"Synthesis"},
    ]
    return {"agents": agents, "all_online": True, "total": len(agents)}


@router.post("/test")
async def test_agent(
    request: AnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    return await analyze_case(request, db, current_user)

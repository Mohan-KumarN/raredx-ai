from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import logging
import uuid
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(
    os.path.dirname(os.path.abspath(__file__)))))

from database.connection import get_db
from database.models import Feedback
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/feedback", tags=["Feedback & Learning"])


def safe_uuid(value: str) -> str:
    """Convert any string to valid UUID"""
    try:
        uuid.UUID(str(value))
        return str(value)
    except (ValueError, AttributeError):
        return str(uuid.uuid5(uuid.NAMESPACE_DNS, str(value)))


class FeedbackRequest(BaseModel):
    case_id: str
    diagnosis_id: Optional[str] = None
    system_top1: Optional[str] = None
    correct_diagnosis: Optional[str] = None
    was_top1_correct: Optional[bool] = None
    was_in_top5: Optional[bool] = None
    correct_rank: Optional[int] = None
    clinician_notes: Optional[str] = None
    kb_gap_flagged: Optional[bool] = False


@router.post("/submit")
async def submit_feedback(
    request: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Submit clinician feedback on a diagnosis"""
    try:
        feedback = Feedback(
            case_id=safe_uuid(request.case_id),
            diagnosis_id=safe_uuid(
                request.diagnosis_id or request.case_id
            ),
            clinician_id=safe_uuid(current_user.get("sub")),
            system_top1=request.system_top1,
            correct_diagnosis=request.correct_diagnosis,
            was_top1_correct=request.was_top1_correct,
            was_in_top5=request.was_in_top5,
            correct_rank=request.correct_rank,
            clinician_notes=request.clinician_notes,
            kb_gap_flagged=request.kb_gap_flagged or False,
        )
        db.add(feedback)
        db.commit()
        db.refresh(feedback)

        logger.info(
            f"Feedback saved for case {request.case_id} "
            f"correct: {request.was_top1_correct}"
        )

        return {
            "success": True,
            "feedback_id": str(feedback.id),
            "message": "Feedback saved successfully",
            "was_correct": request.was_top1_correct,
        }

    except Exception as e:
        db.rollback()
        logger.error(f"Feedback error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics")
async def get_metrics(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get system performance metrics from feedback"""
    try:
        all_feedback = db.query(Feedback).all()

        if not all_feedback:
            return {
                "total_cases": 0,
                "top1_accuracy": 0,
                "top5_accuracy": 0,
                "message": "No feedback data yet"
            }

        total = len(all_feedback)
        top1_correct = sum(
            1 for f in all_feedback if f.was_top1_correct is True
        )
        top5_correct = sum(
            1 for f in all_feedback if f.was_in_top5 is True
        )
        kb_gaps = sum(
            1 for f in all_feedback if f.kb_gap_flagged is True
        )

        ranks = [
            f.correct_rank for f in all_feedback
            if f.correct_rank is not None
        ]
        mrr = sum(1/r for r in ranks) / len(ranks) if ranks else 0

        return {
            "total_cases": total,
            "top1_accuracy": round(top1_correct / total * 100, 1),
            "top5_accuracy": round(top5_correct / total * 100, 1),
            "mrr": round(mrr, 3),
            "kb_gaps_found": kb_gaps,
            "feedback_coverage": f"{total} cases reviewed",
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/all")
async def get_all_feedback(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get all feedback records"""
    feedback_list = db.query(Feedback).order_by(
        Feedback.created_at.desc()
    ).limit(50).all()

    return {
        "feedback": [
            {
                "id": str(f.id),
                "case_id": str(f.case_id),
                "system_top1": f.system_top1,
                "correct_diagnosis": f.correct_diagnosis,
                "was_top1_correct": f.was_top1_correct,
                "was_in_top5": f.was_in_top5,
                "correct_rank": f.correct_rank,
                "kb_gap_flagged": f.kb_gap_flagged,
                "clinician_notes": f.clinician_notes,
                "created_at": str(f.created_at),
            }
            for f in feedback_list
        ],
        "total": len(feedback_list)
    }


@router.get("/monthly-report")
async def monthly_report(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Generate monthly performance report"""
    from datetime import timedelta
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)

    recent = db.query(Feedback).filter(
        Feedback.created_at >= thirty_days_ago
    ).all()

    if not recent:
        return {
            "period": "Last 30 days",
            "total_cases": 0,
            "message": "No feedback in last 30 days"
        }

    total = len(recent)
    top1 = sum(1 for f in recent if f.was_top1_correct)
    top5 = sum(1 for f in recent if f.was_in_top5)
    gaps = sum(1 for f in recent if f.kb_gap_flagged)

    misses = [
        f.correct_diagnosis for f in recent
        if not f.was_top1_correct and f.correct_diagnosis
    ]
    miss_counts = {}
    for m in misses:
        miss_counts[m] = miss_counts.get(m, 0) + 1

    common_misses = sorted(
        miss_counts.items(),
        key=lambda x: x[1], reverse=True
    )[:5]

    return {
        "period": "Last 30 days",
        "total_cases": total,
        "top1_accuracy": f"{round(top1/total*100, 1)}%",
        "top5_accuracy": f"{round(top5/total*100, 1)}%",
        "kb_gaps": gaps,
        "common_misses": [
            {"disease": d, "count": c} for d, c in common_misses
        ],
        "recommendation": (
            "System performing well"
            if top1/total > 0.6
            else "Consider expanding knowledge base"
        )
    }

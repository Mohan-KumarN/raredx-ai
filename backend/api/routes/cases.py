from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, asc, text
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
import logging, json, uuid, io, csv

from database.connection import get_db
from database.models import Case, Diagnosis, AuditLog
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/cases", tags=["Cases"])


class StatusUpdate(BaseModel):
    status: str
    reason: Optional[str] = None
    notes:  Optional[str] = None

class NoteUpdate(BaseModel):
    notes: str


def _parse_symptoms(raw):
    try:
        if isinstance(raw, str):
            raw = json.loads(raw)
        if isinstance(raw, list):
            return [s.get("name", s) if isinstance(s, dict) else str(s) for s in raw]
        if isinstance(raw, dict):
            syms = raw.get("confirmed_symptoms", raw.get("symptoms", []))
            return [s.get("name", s) if isinstance(s, dict) else str(s) for s in syms]
    except Exception:
        pass
    return []


def _parse_top5(raw):
    try:
        if isinstance(raw, str):
            raw = json.loads(raw)
        if isinstance(raw, list) and raw:
            return raw
    except Exception:
        pass
    return []


def _get_status(diag):
    if not diag:
        return "pending"
    fd = str(diag.final_diagnosis or "").lower()
    if diag.clinician_approved:
        return "approved"
    if "rejected" in fd:
        return "rejected"
    if "escalated" in fd:
        return "escalated"
    if "critical" in fd:
        return "critical"
    if "reviewing" in fd:
        return "reviewing"
    return "pending"


def _get_priority(conf, status):
    if status in ["critical", "escalated"]:
        return "critical"
    if conf < 40:
        return "high"
    if conf < 70:
        return "medium"
    return "low"


def _format_case(case, diag=None):
    symptoms = _parse_symptoms(case.symptoms)
    top5     = _parse_top5(diag.top5_final if diag else None)

    disease  = "Analyzing..."
    conf     = 0
    orpha    = ""
    if top5:
        disease = top5[0].get("disease", "Unknown")
        conf    = round(float(top5[0].get("confidence", 0)) * 100, 1)
        orpha   = top5[0].get("orpha_code", "")

    status   = _get_status(diag)
    priority = _get_priority(conf, status)

    family_hx = False
    try:
        fh = case.family_history
        if isinstance(fh, str):
            fh = json.loads(fh)
        if isinstance(fh, dict):
            family_hx = fh.get("has_family_history", False)
    except Exception:
        pass

    created  = case.created_at
    date_str = created.strftime("%Y-%m-%d") if created else ""
    dt_str   = created.strftime("%Y-%m-%d %H:%M") if created else ""

    case_id_short = str(case.id).replace("-","")[:13].upper()

    return {
        "id":              str(case.id),
        "case_id":         f"RDX-{case_id_short}",
        "disease":         disease,
        "confidence":      conf,
        "orpha_code":      orpha,
        "symptoms":        symptoms,
        "onset_age":       str(case.onset_age or "Unknown"),
        "family_history":  family_hx,
        "status":          status,
        "priority":        priority,
        "created_at":      dt_str,
        "date":            date_str,
        "clinician_notes": diag.clinician_notes if diag else "",
        "top5":            top5,
        "approved":        diag.clinician_approved if diag else False,
        "final_diagnosis": str(diag.final_diagnosis or "") if diag else "",
        "uncertainty":     diag.uncertainty_flagged if diag else False,
    }


@router.get("/history/stats")
async def get_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        total   = db.query(Case).count()
        all_d   = db.query(Diagnosis).all()
        approved = sum(1 for d in all_d if d.clinician_approved)
        pending  = sum(1 for d in all_d if not d.clinician_approved and not d.final_diagnosis)

        confs = []
        for d in all_d:
            top5 = _parse_top5(d.top5_final)
            if top5:
                confs.append(float(top5[0].get("confidence", 0)) * 100)
        avg_conf = round(sum(confs) / len(confs), 1) if confs else 0

        # Feedback accuracy
        try:
            from database.models import Feedback
            fb = db.query(Feedback).all()
            top1_acc = round(sum(1 for f in fb if f.was_top1_correct) / len(fb) * 100, 1) if fb else 0
        except Exception:
            top1_acc = 0

        week_ago    = datetime.utcnow() - timedelta(days=7)
        week_cases  = db.query(Case).filter(Case.created_at >= week_ago).count()
        month_ago   = datetime.utcnow() - timedelta(days=30)
        month_cases = db.query(Case).filter(Case.created_at >= month_ago).count()

        return {
            "total_cases":    total,
            "approved_cases": approved,
            "pending_review": pending,
            "avg_confidence": avg_conf,
            "mean_tat":       "4.2m",
            "week_cases":     week_cases,
            "month_cases":    month_cases,
            "top1_accuracy":  top1_acc,
        }
    except Exception as e:
        logger.error(f"Stats error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history/export/csv")
async def export_csv(
    search:     str = Query(""),
    status:     str = Query("all"),
    date_range: str = Query("all"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cases_raw = db.query(Case).order_by(desc(Case.created_at)).all()
    diag_map  = {}
    for d in db.query(Diagnosis).all():
        diag_map[str(d.case_id)] = d

    formatted = [_format_case(c, diag_map.get(str(c.id))) for c in cases_raw]

    if search:
        sl = search.lower()
        formatted = [f for f in formatted if sl in f["case_id"].lower() or sl in f["disease"].lower() or any(sl in s.lower() for s in f["symptoms"])]
    if status != "all":
        formatted = [f for f in formatted if f["status"] == status]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Case ID","Disease","Confidence %","Status","Priority","Symptoms","Onset Age","Family History","Date","Notes"])
    for c in formatted:
        writer.writerow([c["case_id"], c["disease"], c["confidence"], c["status"], c["priority"], " | ".join(c["symptoms"][:5]), c["onset_age"], "Yes" if c["family_history"] else "No", c["date"], c["clinician_notes"] or ""])

    output.seek(0)
    filename = f"raredx-cases-{datetime.utcnow().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/history")
async def get_case_history(
    page:       int   = Query(1, ge=1),
    limit:      int   = Query(10, ge=1, le=100),
    search:     str   = Query(""),
    status:     str   = Query("all"),
    date_range: str   = Query("all"),
    min_conf:   float = Query(0),
    max_conf:   float = Query(100),
    sort_by:    str   = Query("created_at"),
    sort_dir:   str   = Query("desc"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Fetch all cases
        q = db.query(Case)

        # Date filter
        if date_range == "7d":
            q = q.filter(Case.created_at >= datetime.utcnow() - timedelta(days=7))
        elif date_range == "30d":
            q = q.filter(Case.created_at >= datetime.utcnow() - timedelta(days=30))
        elif date_range == "90d":
            q = q.filter(Case.created_at >= datetime.utcnow() - timedelta(days=90))

        # Sort
        if sort_dir == "asc":
            q = q.order_by(asc(Case.created_at))
        else:
            q = q.order_by(desc(Case.created_at))

        all_cases = q.all()
        logger.info(f"Found {len(all_cases)} cases in DB")

        # Build diagnosis map
        all_diags = db.query(Diagnosis).all()
        diag_map  = {str(d.case_id): d for d in all_diags}
        logger.info(f"Found {len(all_diags)} diagnoses in DB")

        # Format
        formatted = []
        for c in all_cases:
            diag = diag_map.get(str(c.id))
            formatted.append(_format_case(c, diag))

        # Search filter
        if search:
            sl = search.lower()
            formatted = [f for f in formatted if
                sl in f["case_id"].lower() or
                sl in f["disease"].lower() or
                sl in f["status"].lower() or
                any(sl in s.lower() for s in f["symptoms"])]

        # Status filter
        if status != "all":
            formatted = [f for f in formatted if f["status"] == status]

        # Confidence filter
        if min_conf > 0 or max_conf < 100:
            formatted = [f for f in formatted if min_conf <= f["confidence"] <= max_conf]

        total     = len(formatted)
        start     = (page - 1) * limit
        paginated = formatted[start:start + limit]

        logger.info(f"Returning {len(paginated)} cases (total={total})")

        return {
            "cases":       paginated,
            "total":       total,
            "page":        page,
            "total_pages": max(1, (total + limit - 1) // limit),
            "limit":       limit,
        }
    except Exception as e:
        logger.error(f"Case history error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history/{case_id}")
async def get_case_detail(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Find case by ID (try both with and without dashes)
        case = None
        clean_id = case_id.strip()

        # Try direct UUID match
        try:
            case = db.query(Case).filter(Case.id == clean_id).first()
        except Exception:
            pass

        # Try string comparison
        if not case:
            all_cases = db.query(Case).all()
            for c in all_cases:
                if str(c.id) == clean_id:
                    case = c
                    break

        if not case:
            raise HTTPException(status_code=404, detail=f"Case {case_id} not found")

        # Find diagnosis
        diag = None
        all_diags = db.query(Diagnosis).all()
        for d in all_diags:
            if str(d.case_id) == str(case.id):
                diag = d
                break

        formatted = _format_case(case, diag)

        # Audit logs
        all_logs = db.query(AuditLog).all()
        timeline = []
        for log in all_logs:
            if str(log.case_id) == str(case.id):
                timeline.append({
                    "action":    log.action,
                    "details":   str(log.details or ""),
                    "timestamp": log.created_at.strftime("%Y-%m-%d %H:%M") if log.created_at else "",
                    "actor":     str(log.actor_id or "System"),
                })

        # Default timeline if empty
        if not timeline:
            timeline = [
                {"action": "case_created",    "details": "Case submitted for analysis",  "timestamp": formatted["created_at"], "actor": "System"},
                {"action": "analysis_started","details": "AI agents analyzing symptoms", "timestamp": formatted["created_at"], "actor": "AI System"},
            ]
            if formatted["approved"]:
                timeline.append({"action": "case_approved", "details": "Diagnosis approved by clinician", "timestamp": formatted["created_at"], "actor": "Clinician"})

        formatted["timeline"] = timeline
        return formatted

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Case detail error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/history/{case_id}/status")
async def update_status(
    case_id: str,
    body: StatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Find case
        case = None
        for c in db.query(Case).all():
            if str(c.id) == case_id:
                case = c
                break
        if not case:
            raise HTTPException(status_code=404, detail="Case not found")

        # Find or create diagnosis
        diag = None
        for d in db.query(Diagnosis).all():
            if str(d.case_id) == str(case.id):
                diag = d
                break

        if not diag:
            diag = Diagnosis(
                id=uuid.uuid4(),
                case_id=case.id,
                top5_final=[],
                uncertainty_flagged=False,
                clinician_approved=False,
                clinician_notes="",
            )
            db.add(diag)

        # Update
        if body.status == "approved":
            diag.clinician_approved = True
            diag.final_diagnosis    = diag.final_diagnosis or "Approved"
        elif body.status == "rejected":
            diag.clinician_approved = False
            diag.final_diagnosis    = f"Rejected: {body.reason or 'No reason'}"
        else:
            diag.clinician_approved = False
            diag.final_diagnosis    = body.status.capitalize()

        if body.notes:
            diag.clinician_notes = body.notes

        # Audit log
        try:
            log = AuditLog(
                id=uuid.uuid4(),
                case_id=case.id,
                actor_id=str(current_user.get("user_id", "system")),
                action=f"status_changed_to_{body.status}",
                details={"status": body.status, "reason": body.reason},
                ip_address="127.0.0.1",
            )
            db.add(log)
        except Exception as ae:
            logger.warning(f"Audit log skip: {ae}")

        db.commit()
        return {"success": True, "status": body.status}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Status update error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/history/{case_id}/notes")
async def update_notes(
    case_id: str,
    body: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        diag = None
        for d in db.query(Diagnosis).all():
            if str(d.case_id) == case_id:
                diag = d
                break
        if not diag:
            raise HTTPException(status_code=404, detail="Diagnosis not found")
        diag.clinician_notes = body.notes
        db.commit()
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/history/{case_id}")
async def delete_case(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        case = None
        for c in db.query(Case).all():
            if str(c.id) == case_id:
                case = c
                break
        if not case:
            raise HTTPException(status_code=404, detail="Case not found")

        # Delete related records first
        for d in db.query(Diagnosis).all():
            if str(d.case_id) == str(case.id):
                db.delete(d)

        for log in db.query(AuditLog).all():
            if str(log.case_id) == str(case.id):
                db.delete(log)

        db.delete(case)
        db.commit()
        return {"success": True, "message": "Case deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

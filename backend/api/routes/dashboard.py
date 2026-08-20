from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime, timedelta
import logging, json

from database.connection import get_db
from database.models import Case, Diagnosis, AgentOutput, Feedback, AuditLog
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _parse_top5(raw):
    try:
        if isinstance(raw, str):
            raw = json.loads(raw)
        return raw if isinstance(raw, list) else []
    except Exception:
        return []


def _time_ago(dt) -> str:
    if not dt:
        return ""
    diff = datetime.utcnow() - dt
    s = int(diff.total_seconds())
    if s < 60:   return f"{s}s ago"
    if s < 3600: return f"{s//60}m ago"
    if s < 86400:return f"{s//3600}h ago"
    return f"{s//86400}d ago"


def _conf_color(c: float) -> str:
    if c >= 0.7: return "green"
    if c >= 0.4: return "orange"
    return "red"


@router.get("/stats")
async def get_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Real counts
        total_cases  = db.query(Case).count()
        all_diags    = db.query(Diagnosis).all()
        all_feedback = db.query(Feedback).all()

        approved   = sum(1 for d in all_diags if d.clinician_approved)
        pending    = sum(1 for d in all_diags if not d.clinician_approved and not d.final_diagnosis)
        flagged    = sum(1 for d in all_diags if d.uncertainty_flagged)

        # Avg confidence
        confs = []
        for d in all_diags:
            top5 = _parse_top5(d.top5_final)
            if top5:
                c = float(top5[0].get("confidence", 0))
                if c > 0:
                    confs.append(c * 100)
        avg_conf = round(sum(confs)/len(confs), 1) if confs else 0

        # Top-1 accuracy from feedback
        total_fb   = len(all_feedback)
        correct_fb = sum(1 for f in all_feedback if f.was_top1_correct)
        accuracy   = round(correct_fb/total_fb*100, 1) if total_fb > 0 else 0

        # Cases in last 24h
        since_24h    = datetime.utcnow() - timedelta(hours=24)
        analyzing_now = db.query(Case).filter(Case.created_at >= since_24h).count()

        # Critical = uncertainty flagged + not approved
        critical = sum(1 for d in all_diags if d.uncertainty_flagged and not d.clinician_approved)

        # Active agents from Ollama
        active_agents = 0
        try:
            import requests as req
            r = req.get("http://localhost:11434/api/tags", timeout=2)
            if r.status_code == 200:
                active_agents = 6
        except Exception:
            active_agents = 0

        # Trends - last 7 days
        trends = []
        for i in range(6, -1, -1):
            day   = datetime.utcnow() - timedelta(days=i)
            start = day.replace(hour=0, minute=0, second=0)
            end   = day.replace(hour=23, minute=59, second=59)
            count = db.query(Case).filter(
                Case.created_at >= start,
                Case.created_at <= end
            ).count()
            trends.append({
                "day":   day.strftime("%a"),
                "date":  day.strftime("%Y-%m-%d"),
                "cases": count,
            })

        # Disease distribution from diagnoses
        from collections import Counter
        disease_counts = Counter()
        for d in all_diags:
            top5 = _parse_top5(d.top5_final)
            if top5:
                disease_counts[top5[0].get("disease", "Unknown")] += 1

        dist = []
        COLORS = ["#16a34a","#0ea5e9","#8b5cf6","#f59e0b","#ef4444","#6366f1"]
        for i, (disease, count) in enumerate(disease_counts.most_common(6)):
            dist.append({
                "name":  disease,
                "count": count,
                "color": COLORS[i % len(COLORS)],
            })

        return {
            "total_cases":    total_cases,
            "approved_cases": approved,
            "pending_review": pending,
            "avg_confidence": avg_conf,
            "top1_accuracy":  accuracy,
            "analyzing_now":  analyzing_now,
            "critical_cases": critical,
            "active_agents":  active_agents,
            "flagged_cases":  flagged,
            "total_feedback": total_fb,
            "has_data":       total_cases > 0,
            "trends":         trends,
            "disease_dist":   dist,
        }
    except Exception as e:
        logger.error(f"Stats error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recent-cases")
async def get_recent_cases(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        all_cases = db.query(Case).all()
        all_diags = {str(d.case_id): d for d in db.query(Diagnosis).all()}
        all_ao    = {}
        for ao in db.query(AgentOutput).all():
            cid = str(ao.case_id)
            if cid not in all_ao:
                all_ao[cid] = ao.agent_name

        cases_out = []
        for case in sorted(all_cases, key=lambda x: x.created_at or datetime.min, reverse=True)[:20]:
            cid  = str(case.id)
            diag = all_diags.get(cid)
            top5 = _parse_top5(diag.top5_final) if diag else []

            disease  = top5[0].get("disease", "Analyzing...") if top5 else "Analyzing..."
            conf     = round(float(top5[0].get("confidence", 0))*100, 1) if top5 else 0
            approved = diag.clinician_approved if diag else False
            flagged  = diag.uncertainty_flagged if diag else False
            agent    = all_ao.get(cid, "AI System")

            if approved:
                status = "approved"
            elif flagged:
                status = "critical"
            elif diag:
                status = "pending"
            else:
                status = "analyzing"

            cases_out.append({
                "id":       cid[:13],
                "full_id":  cid,
                "disease":  disease,
                "confidence": conf,
                "conf_color": _conf_color(conf/100),
                "agent":    agent,
                "status":   status,
                "approved": approved,
                "flagged":  flagged,
                "date":     case.created_at.strftime("%Y-%m-%d") if case.created_at else "",
                "time_ago": _time_ago(case.created_at),
            })

        return {
            "cases":   cases_out,
            "total":   len(all_cases),
            "has_data":len(cases_out) > 0,
        }
    except Exception as e:
        logger.error(f"Recent cases error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/activity")
async def get_activity(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        logs = db.query(AuditLog).order_by(
            desc(AuditLog.created_at)
        ).limit(15).all()

        events = []
        for log in logs:
            details = log.details or {}
            if isinstance(details, str):
                try:    details = json.loads(details)
                except: details = {}

            action = str(log.action or "")
            if "approved" in action:
                icon = "✅"; color = "#16a34a"
                msg  = f"{details.get('top_disease','Case')} approved"
            elif "rejected" in action:
                icon = "❌"; color = "#ef4444"
                msg  = f"Case rejected by clinician"
            elif "analysis" in action:
                icon = "🔬"; color = "#8b5cf6"
                td   = details.get("top_disease","")
                conf = details.get("confidence",0)
                if isinstance(conf, float) and conf < 1:
                    conf = round(conf*100)
                msg  = f"Analysis complete: {td} ({conf}%)" if td else "Analysis completed"
            elif "reanalyz" in action:
                icon = "🔄"; color = "#0ea5e9"
                msg  = "Case re-analyzed"
            elif "escalated" in action:
                icon = "⚠️"; color = "#f59e0b"
                msg  = "Case escalated for review"
            else:
                icon = "📋"; color = "#64748b"
                msg  = action.replace("_"," ").title()

            events.append({
                "icon":     icon,
                "color":    color,
                "message":  msg,
                "case_id":  str(log.case_id)[:13] if log.case_id else None,
                "time_ago": _time_ago(log.created_at),
                "datetime": log.created_at.strftime("%Y-%m-%d %H:%M") if log.created_at else "",
            })

        # If no audit logs, try agent_outputs
        if not events:
            all_ao    = db.query(AgentOutput).all()
            all_cases = {str(c.id): c for c in db.query(Case).all()}
            seen      = set()
            for ao in sorted(all_ao, key=lambda x: x.created_at if hasattr(x,"created_at") and x.created_at else datetime.min, reverse=True)[:10]:
                cid = str(ao.case_id)
                if cid in seen: continue
                seen.add(cid)
                top3 = _parse_top5(ao.top3_diseases)
                disease = top3[0].get("disease","Unknown") if top3 else "Unknown"
                conf    = round(float(ao.overall_confidence or 0)*100)
                case    = all_cases.get(cid)
                events.append({
                    "icon":     "🔬",
                    "color":    "#8b5cf6",
                    "message":  f"Analysis: {disease} ({conf}%)",
                    "case_id":  cid[:13],
                    "time_ago": _time_ago(case.created_at if case and case.created_at else None),
                    "datetime": case.created_at.strftime("%Y-%m-%d %H:%M") if case and case.created_at else "",
                })

        return {
            "events":   events,
            "has_data": len(events) > 0,
        }
    except Exception as e:
        logger.error(f"Activity error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/urgent")
async def get_urgent(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        all_diags = db.query(Diagnosis).all()
        all_cases = {str(c.id): c for c in db.query(Case).all()}
        urgent    = []

        for d in all_diags:
            if d.clinician_approved:
                continue
            top5 = _parse_top5(d.top5_final)
            if not top5:
                continue
            conf    = float(top5[0].get("confidence", 0))
            disease = top5[0].get("disease","Unknown")
            case    = all_cases.get(str(d.case_id))
            if not case:
                continue

            if d.uncertainty_flagged or conf < 0.5:
                priority = "CRITICAL" if conf < 0.35 else "HIGH" if conf < 0.5 else "MEDIUM"
                p_color  = "#ef4444" if priority=="CRITICAL" else "#f59e0b" if priority=="HIGH" else "#0ea5e9"
                urgent.append({
                    "case_id":  str(d.case_id)[:13],
                    "disease":  disease,
                    "conf":     round(conf*100,1),
                    "priority": priority,
                    "p_color":  p_color,
                    "time_ago": _time_ago(case.created_at) if case.created_at else "",
                })

        urgent.sort(key=lambda x: x["conf"])
        return {
            "urgent":   urgent[:6],
            "count":    len(urgent),
            "has_data": len(urgent) > 0,
        }
    except Exception as e:
        logger.error(f"Urgent error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/agent-performance")
async def get_agent_performance(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        all_ao = db.query(AgentOutput).all()
        from collections import defaultdict
        agent_data = defaultdict(lambda: {"cases":0,"confs":[]})

        for ao in all_ao:
            name = ao.agent_name
            agent_data[name]["cases"] += 1
            c = float(ao.overall_confidence or 0)
            if c > 0:
                agent_data[name]["confs"].append(c*100)

        AGENT_COLORS = {
            "GP":           "#16a34a",
            "Neurologist":  "#0ea5e9",
            "Geneticist":   "#8b5cf6",
            "Radiologist":  "#f59e0b",
            "Immunologist": "#ef4444",
            "Meta-Agent":   "#6366f1",
        }

        agents = []
        for name, data in sorted(agent_data.items(), key=lambda x: x[1]["cases"], reverse=True):
            confs   = data["confs"]
            avg_c   = round(sum(confs)/len(confs), 1) if confs else 0
            agents.append({
                "name":   name,
                "cases":  data["cases"],
                "avg_conf": avg_c,
                "color":  AGENT_COLORS.get(name, "#64748b"),
            })

        return {
            "agents":   agents,
            "has_data": len(agents) > 0,
        }
    except Exception as e:
        logger.error(f"Agent perf error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, text
from datetime import datetime, timedelta
import logging, json

from database.connection import get_db
from database.models import Case, Diagnosis, AgentOutput, Feedback, AuditLog
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analytics", tags=["Analytics"])


# ── Helpers ──────────────────────────────────────────────────────
def _get_date_filter(date_range: str):
    mapping = {
        "7d":  timedelta(days=7),
        "30d": timedelta(days=30),
        "90d": timedelta(days=90),
        "1yr": timedelta(days=365),
    }
    delta = mapping.get(date_range, timedelta(days=30))
    return datetime.utcnow() - delta


def _parse_top5(raw):
    try:
        if isinstance(raw, str):
            raw = json.loads(raw)
        if isinstance(raw, list) and raw:
            return raw
    except Exception:
        pass
    return []


def _classify_disease(disease_name: str) -> str:
    name = disease_name.lower()
    neurological = ["leukodystrophy","krabbe","tay-sachs","niemann-pick c","friedreich",
                    "ataxia","huntington","metachromatic","neuronal","batten","canavan"]
    storage      = ["gaucher","niemann-pick","fabry","mps","mucopolysaccharidosis",
                    "glycogen","acid lipase","wolman","pompe","glycogenosis"]
    muscle       = ["muscular dystrophy","spinal muscular","myopathy","myotonic",
                    "pompe","nemaline","bethlem"]
    kidney       = ["alport","cystinosis","nephronophthisis","hyperoxaluria",
                    "polycystic kidney","fabry"]

    if any(k in name for k in neurological):
        return "Neurological"
    if any(k in name for k in storage):
        return "Lysosomal Storage"
    if any(k in name for k in muscle):
        return "Muscular"
    if any(k in name for k in kidney):
        return "Renal"
    return "Other Rare"


def _time_ago(dt) -> str:
    if not dt:
        return "Unknown"
    diff = datetime.utcnow() - dt
    s    = int(diff.total_seconds())
    if s < 60:
        return f"{s}s ago"
    if s < 3600:
        return f"{s//60}m ago"
    if s < 86400:
        return f"{s//3600}h ago"
    return f"{s//86400}d ago"


# ── Overview ──────────────────────────────────────────────────────
@router.get("/overview")
async def get_overview(
    range: str = Query("30d"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        since = _get_date_filter(range)

        # Total cases in range
        total_cases = db.query(Case).filter(Case.created_at >= since).count()
        all_cases   = db.query(Case).count()

        # Diagnoses in range
        all_diags = db.query(Diagnosis).all()
        diags_in_range = []
        for d in all_diags:
            case = db.query(Case).filter(Case.id == d.case_id).first()
            if case and case.created_at and case.created_at >= since:
                diags_in_range.append(d)

        # Cases resolved (approved)
        resolved = sum(1 for d in diags_in_range if d.clinician_approved)

        # Avg confidence
        confs = []
        for d in diags_in_range:
            top5 = _parse_top5(d.top5_final)
            if top5:
                confs.append(float(top5[0].get("confidence", 0)) * 100)
        avg_conf = round(sum(confs) / len(confs), 1) if confs else 0

        # System accuracy from feedback
        fb_all = db.query(Feedback).all()
        fb_range = []
        for f in fb_all:
            case = db.query(Case).filter(Case.id == f.case_id).first() if f.case_id else None
            if not case or (case.created_at and case.created_at >= since):
                fb_range.append(f)

        total_fb   = len(fb_range)
        correct_fb = sum(1 for f in fb_range if f.was_top1_correct)
        accuracy   = round(correct_fb / total_fb * 100, 1) if total_fb > 0 else 0

        # Agent efficiency — how many cases had all agents participate
        ao_cases = set()
        for ao in db.query(AgentOutput).all():
            ao_cases.add(str(ao.case_id))
        efficiency = round(len(ao_cases) / all_cases * 100, 1) if all_cases > 0 else 0

        # Processing time from audit logs
        logs = db.query(AuditLog).filter(
            AuditLog.action == "analysis_completed"
        ).all()
        times = []
        for log in logs:
            try:
                details = log.details if isinstance(log.details, dict) else json.loads(str(log.details))
                if "processing_time" in details:
                    times.append(float(details["processing_time"]))
            except Exception:
                pass
        avg_time = round(sum(times) / len(times), 1) if times else 0
        avg_time_str = f"{avg_time}s" if avg_time > 0 else "N/A"

        # Pending cases
        pending = sum(1 for d in all_diags if not d.clinician_approved and not d.final_diagnosis)

        # Uncertainty flagged
        flagged = sum(1 for d in diags_in_range if d.uncertainty_flagged)
        flag_pct = round(flagged / len(diags_in_range) * 100, 1) if diags_in_range else 0

        # Previous period for trends
        prev_since  = since - (datetime.utcnow() - since)
        prev_cases  = db.query(Case).filter(
            Case.created_at >= prev_since,
            Case.created_at < since
        ).count()
        case_trend  = round((total_cases - prev_cases) / prev_cases * 100, 1) if prev_cases > 0 else 0

        return {
            "total_cases":     total_cases,
            "all_cases":       all_cases,
            "cases_resolved":  resolved,
            "avg_confidence":  avg_conf,
            "system_accuracy": accuracy,
            "agent_efficiency":efficiency,
            "avg_time":        avg_time_str,
            "pending_review":  pending,
            "flagged_pct":     flag_pct,
            "total_feedback":  total_fb,
            "case_trend":      case_trend,
            "has_data":        total_cases > 0,
        }
    except Exception as e:
        logger.error(f"Overview error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ── Trends Chart ──────────────────────────────────────────────────
@router.get("/trends")
async def get_trends(
    range: str = Query("30d"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        since = _get_date_filter(range)
        days  = (datetime.utcnow() - since).days

        # Build day buckets
        all_cases = db.query(Case).filter(Case.created_at >= since).all()
        all_diags = {str(d.case_id): d for d in db.query(Diagnosis).all()}
        all_fb    = {str(f.case_id): f for f in db.query(Feedback).all()}

        # Group by day
        from collections import defaultdict
        day_cases    = defaultdict(int)
        day_correct  = defaultdict(int)
        day_total_fb = defaultdict(int)
        day_conf     = defaultdict(list)

        for case in all_cases:
            if not case.created_at:
                continue
            day_key = case.created_at.strftime("%Y-%m-%d")
            day_cases[day_key] += 1

            diag = all_diags.get(str(case.id))
            if diag:
                top5 = _parse_top5(diag.top5_final)
                if top5:
                    day_conf[day_key].append(float(top5[0].get("confidence",0))*100)

            fb = all_fb.get(str(case.id))
            if fb:
                day_total_fb[day_key] += 1
                if fb.was_top1_correct:
                    day_correct[day_key] += 1

        # Build chart points
        chart_data = []
        step = max(1, days // 30)
        current = since
        while current <= datetime.utcnow():
            day_key = current.strftime("%Y-%m-%d")
            label   = current.strftime("%b %d") if days <= 90 else current.strftime("%b %Y")

            cases_count = day_cases.get(day_key, 0)
            fb_count    = day_total_fb.get(day_key, 0)
            correct     = day_correct.get(day_key, 0)
            confs       = day_conf.get(day_key, [])

            accuracy = round(correct / fb_count * 100, 1) if fb_count > 0 else None
            avg_c    = round(sum(confs) / len(confs), 1) if confs else None

            chart_data.append({
                "date":     day_key,
                "label":    label,
                "cases":    cases_count,
                "accuracy": accuracy,
                "avg_conf": avg_c,
            })
            current += timedelta(days=step)

        # Weekly aggregation for bar chart
        weekly = []
        for i in range(min(7, days)):
            d = datetime.utcnow() - timedelta(days=6-i)
            dk = d.strftime("%Y-%m-%d")
            weekly.append({
                "day":    d.strftime("%a"),
                "date":   dk,
                "cases":  day_cases.get(dk, 0),
                "accuracy": round(day_correct.get(dk,0)/day_total_fb.get(dk,1)*100,1) if day_total_fb.get(dk,0) > 0 else 0,
            })

        return {
            "chart_data": chart_data,
            "weekly":     weekly,
            "has_data":   len(all_cases) > 0,
        }
    except Exception as e:
        logger.error(f"Trends error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Specialties ───────────────────────────────────────────────────
@router.get("/specialties")
async def get_specialties(
    range: str = Query("30d"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        since     = _get_date_filter(range)
        all_diags = db.query(Diagnosis).all()
        all_cases = {str(c.id): c for c in db.query(Case).all()}

        from collections import defaultdict, Counter
        category_counts  = defaultdict(int)
        category_correct = defaultdict(int)
        disease_counts   = Counter()
        total = 0

        all_fb = {str(f.case_id): f for f in db.query(Feedback).all()}

        for diag in all_diags:
            case = all_cases.get(str(diag.case_id))
            if not case or not case.created_at or case.created_at < since:
                continue

            top5 = _parse_top5(diag.top5_final)
            if not top5:
                continue

            disease  = top5[0].get("disease", "Unknown")
            category = _classify_disease(disease)
            category_counts[category] += 1
            disease_counts[disease]   += 1
            total += 1

            fb = all_fb.get(str(diag.case_id))
            if fb and fb.was_top1_correct:
                category_correct[category] += 1

        if total == 0:
            return {
                "specialties": [],
                "top_diseases": [],
                "has_data": False,
            }

        COLORS = {
            "Neurological":    "#8b5cf6",
            "Lysosomal Storage":"#16a34a",
            "Muscular":        "#0ea5e9",
            "Renal":           "#f59e0b",
            "Other Rare":      "#94a3b8",
        }

        specialties = []
        for cat, count in sorted(category_counts.items(), key=lambda x: x[1], reverse=True):
            pct      = round(count / total * 100, 1)
            correct  = category_correct.get(cat, 0)
            accuracy = round(correct / count * 100, 1) if correct > 0 else 0
            specialties.append({
                "name":     cat,
                "count":    count,
                "pct":      pct,
                "accuracy": accuracy,
                "color":    COLORS.get(cat, "#94a3b8"),
            })

        top_diseases = [
            {"disease": d, "count": c, "pct": round(c/total*100,1)}
            for d, c in disease_counts.most_common(5)
        ]

        return {
            "specialties":  specialties,
            "top_diseases": top_diseases,
            "total":        total,
            "has_data":     True,
        }
    except Exception as e:
        logger.error(f"Specialties error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Agents ────────────────────────────────────────────────────────
@router.get("/agents")
async def get_agent_analytics(
    range: str = Query("30d"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        since   = _get_date_filter(range)
        all_ao  = db.query(AgentOutput).all()
        all_fb  = {str(f.case_id): f for f in db.query(Feedback).all()}
        all_cases = {str(c.id): c for c in db.query(Case).all()}

        from collections import defaultdict
        agent_data = defaultdict(lambda: {
            "cases": 0, "correct": 0, "confs": [], "times": []
        })

        for ao in all_ao:
            case = all_cases.get(str(ao.case_id))
            if not case or not case.created_at or case.created_at < since:
                continue

            name = ao.agent_name
            agent_data[name]["cases"] += 1

            conf = float(ao.overall_confidence or 0)
            if conf > 0:
                agent_data[name]["confs"].append(conf * 100)

            fb = all_fb.get(str(ao.case_id))
            if fb:
                top3 = ao.top3_diseases or []
                if isinstance(top3, str):
                    try: top3 = json.loads(top3)
                    except: top3 = []
                if top3 and fb.was_top1_correct:
                    agent_data[name]["correct"] += 1

        AGENT_META = {
            "GP":           {"icon":"🩺","specialty":"General Practice",   "weight":1.0,"color":"#16a34a"},
            "Neurologist":  {"icon":"🧠","specialty":"Neurology",           "weight":1.2,"color":"#0ea5e9"},
            "Geneticist":   {"icon":"🧬","specialty":"Clinical Genetics",   "weight":1.5,"color":"#8b5cf6"},
            "Radiologist":  {"icon":"📡","specialty":"Radiology",           "weight":1.1,"color":"#f59e0b"},
            "Immunologist": {"icon":"🛡️","specialty":"Immunology",          "weight":1.2,"color":"#ef4444"},
            "Meta-Agent":   {"icon":"⚖️","specialty":"Synthesis Engine",    "weight":1.3,"color":"#6366f1"},
        }

        agents_out = []
        for name, meta in AGENT_META.items():
            data     = agent_data.get(name, {"cases":0,"correct":0,"confs":[],"times":[]})
            cases    = data["cases"]
            correct  = data["correct"]
            confs    = data["confs"]

            success  = round(correct / cases * 100, 1) if cases > 0 else 0
            avg_conf = round(sum(confs) / len(confs), 1) if confs else 0

            # Status based on actual data
            if cases == 0:
                status = "no_data"
            elif success >= 70:
                status = "online"
            elif success >= 40:
                status = "busy"
            else:
                status = "degraded"

            agents_out.append({
                "name":        name,
                "icon":        meta["icon"],
                "specialty":   meta["specialty"],
                "weight":      meta["weight"],
                "color":       meta["color"],
                "total_cases": cases,
                "correct":     correct,
                "success_rate":success,
                "avg_conf":    avg_conf,
                "status":      status,
                "has_data":    cases > 0,
            })

        # Check Ollama status
        ollama_online = False
        try:
            import requests as req
            r = req.get("http://localhost:11434/api/tags", timeout=2)
            ollama_online = r.status_code == 200
        except Exception:
            pass

        if ollama_online:
            for a in agents_out:
                if a["status"] == "no_data":
                    a["status"] = "online"

        return {
            "agents":        agents_out,
            "ollama_online": ollama_online,
            "has_data":      any(a["has_data"] for a in agents_out),
        }
    except Exception as e:
        logger.error(f"Agents error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Insights ──────────────────────────────────────────────────────
@router.get("/insights")
async def get_insights(
    range: str = Query("30d"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        since     = _get_date_filter(range)
        all_diags = db.query(Diagnosis).all()
        all_cases = {str(c.id): c for c in db.query(Case).all()}
        all_fb    = db.query(Feedback).all()

        insights = []

        # Filter to range
        diags_range = [
            d for d in all_diags
            if all_cases.get(str(d.case_id)) and
            all_cases[str(d.case_id)].created_at and
            all_cases[str(d.case_id)].created_at >= since
        ]
        total = len(diags_range)

        if total == 0:
            return {
                "insights": [
                    {"type":"info","icon":"💡","title":"No Data Yet",
                     "message":"Submit and analyze cases to generate real AI insights.",
                     "priority":1}
                ],
                "has_data": False,
            }

        # Insight 1 — System Accuracy
        fb_range = [
            f for f in all_fb
            if all_cases.get(str(f.case_id)) and
            all_cases[str(f.case_id)].created_at and
            all_cases[str(f.case_id)].created_at >= since
        ] if all_fb else []

        if fb_range:
            correct  = sum(1 for f in fb_range if f.was_top1_correct)
            accuracy = round(correct / len(fb_range) * 100, 1)
            emoji    = "🎯" if accuracy >= 70 else "⚠️"
            itype    = "success" if accuracy >= 70 else "warning"
            insights.append({
                "type": itype, "icon": emoji,
                "title": "System Accuracy",
                "message": f"Top-1 accuracy is {accuracy}% based on {len(fb_range)} verified cases.",
                "priority": 1,
                "value": accuracy,
            })

        # Insight 2 — Most Common Disease
        from collections import Counter
        diseases = []
        for d in diags_range:
            top5 = _parse_top5(d.top5_final)
            if top5:
                diseases.append(top5[0].get("disease","Unknown"))

        if diseases:
            top_disease, top_count = Counter(diseases).most_common(1)[0]
            pct = round(top_count / total * 100, 1)
            insights.append({
                "type": "info", "icon": "🧬",
                "title": "Most Diagnosed Condition",
                "message": f"{top_disease} is the most common diagnosis, accounting for {pct}% of cases ({top_count} of {total}).",
                "priority": 2,
                "value": pct,
            })

        # Insight 3 — Uncertainty Alert
        flagged = sum(1 for d in diags_range if d.uncertainty_flagged)
        if flagged > 0:
            flag_pct = round(flagged / total * 100, 1)
            itype    = "critical" if flag_pct > 30 else "warning"
            emoji    = "🚨" if flag_pct > 30 else "⚠️"
            insights.append({
                "type": itype, "icon": emoji,
                "title": "Low Confidence Cases",
                "message": f"{flagged} cases ({flag_pct}%) flagged for low AI confidence — additional clinical workup recommended.",
                "priority": 3 if flag_pct > 30 else 4,
                "value": flag_pct,
            })

        # Insight 4 — Pending Review
        pending = sum(1 for d in diags_range if not d.clinician_approved and not d.final_diagnosis)
        if pending > 0:
            insights.append({
                "type": "warning", "icon": "⏳",
                "title": "Cases Awaiting Review",
                "message": f"{pending} case{'s' if pending != 1 else ''} pending clinician approval — review required to maintain diagnostic workflow.",
                "priority": 2,
                "value": pending,
            })
        else:
            insights.append({
                "type": "success", "icon": "✅",
                "title": "All Cases Reviewed",
                "message": "No cases pending clinician review in this period. Excellent workflow compliance!",
                "priority": 5,
                "value": 0,
            })

        # Insight 5 — Approval Rate
        approved = sum(1 for d in diags_range if d.clinician_approved)
        if total > 0:
            approval_rate = round(approved / total * 100, 1)
            emoji = "✅" if approval_rate >= 70 else "📊"
            insights.append({
                "type": "info", "icon": emoji,
                "title": "Clinician Approval Rate",
                "message": f"{approval_rate}% of AI diagnoses approved by clinicians ({approved} of {total} cases).",
                "priority": 4,
                "value": approval_rate,
            })

        # Insight 6 — Disease Category Insight
        from collections import defaultdict
        cat_counts = defaultdict(int)
        for disease in diseases:
            cat_counts[_classify_disease(disease)] += 1
        if cat_counts:
            top_cat   = max(cat_counts, key=cat_counts.get)
            top_cat_n = cat_counts[top_cat]
            insights.append({
                "type": "info", "icon": "📊",
                "title": f"{top_cat} Diseases Dominate",
                "message": f"{top_cat} conditions represent {round(top_cat_n/total*100,1)}% of all diagnoses in this period.",
                "priority": 5,
                "value": round(top_cat_n/total*100,1),
            })

        # Sort by priority
        insights.sort(key=lambda x: x["priority"])

        return {
            "insights": insights[:6],
            "total_cases": total,
            "has_data": True,
        }
    except Exception as e:
        logger.error(f"Insights error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

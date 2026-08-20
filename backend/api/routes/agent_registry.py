from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
import logging, json, time

from database.connection import get_db
from database.models import Case, Diagnosis, AgentOutput, Feedback, AuditLog
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/agents/registry", tags=["Agent Registry"])

# ── Agent Definitions ─────────────────────────────────────────────
AGENT_DEFS = {
    "GP": {
        "icon":        "🩺",
        "specialty":   "General Practice",
        "description": "Reviews overall clinical picture, vital patterns, and broad differential diagnosis. First point of contact in the multi-agent pipeline.",
        "weight":      1.0,
        "color":       "#16a34a",
        "bg":          "#dcfce7",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["hepatosplenomegaly","pancytopenia","growth failure","general symptoms"],
        "system_prompt_preview": "You are a General Physician specialist in rare diseases. Review the overall clinical picture and provide top-3 differential diagnoses.",
    },
    "Neurologist": {
        "icon":        "🧠",
        "specialty":   "Neurology",
        "description": "Evaluates neurological symptoms, movement disorders, cognitive decline, and rare neurological rare disease patterns.",
        "weight":      1.2,
        "color":       "#0ea5e9",
        "bg":          "#e0f2fe",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["ataxia","seizures","cognitive decline","neuropathy","dystonia"],
        "system_prompt_preview": "You are a Neurologist expert in rare neurological diseases. Evaluate neurological involvement and provide differential diagnoses.",
    },
    "Geneticist": {
        "icon":        "🧬",
        "specialty":   "Clinical Genetics",
        "description": "Analyzes inheritance patterns, genetic markers, enzyme deficiencies. Highest weight (1.5x) in consensus due to gold-standard genetic testing.",
        "weight":      1.5,
        "color":       "#8b5cf6",
        "bg":          "#ede9fe",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["autosomal recessive","family history","enzyme deficiency","GBA gene","lysosomal"],
        "system_prompt_preview": "You are a Clinical Geneticist expert in rare genetic diseases. Analyze inheritance patterns and enzyme deficiencies. You have HIGHEST WEIGHT (1.5x).",
    },
    "Radiologist": {
        "icon":        "📡",
        "specialty":   "Radiology",
        "description": "Analyzes structural and radiological findings, organomegaly patterns, bone deformities, and imaging-based rare disease markers.",
        "weight":      1.1,
        "color":       "#f59e0b",
        "bg":          "#fef3c7",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["hepatomegaly","splenomegaly","erlenmeyer flask","bone marrow","organomegaly"],
        "system_prompt_preview": "You are a Radiologist specializing in rare disease imaging. Analyze structural findings and organomegaly patterns.",
    },
    "Immunologist": {
        "icon":        "🛡️",
        "specialty":   "Immunology",
        "description": "Assesses immune markers, inflammatory patterns, macrophage activation, and immune system involvement in rare diseases.",
        "weight":      1.2,
        "color":       "#ef4444",
        "bg":          "#fee2e2",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["elevated ferritin","macrophage activation","immune deficiency","inflammatory markers"],
        "system_prompt_preview": "You are an Immunologist specializing in rare immune disorders. Assess immune markers and macrophage activation patterns.",
    },
    "Meta-Agent": {
        "icon":        "⚖️",
        "specialty":   "Synthesis & Arbitration",
        "description": "Activated when specialist agent consensus < 60%. Synthesizes all specialist opinions and resolves diagnostic conflicts using weighted voting.",
        "weight":      1.3,
        "color":       "#6366f1",
        "bg":          "#e0e7ff",
        "model":       "llama3",
        "version":     "v2.1.0",
        "focus":       ["consensus building","conflict resolution","weighted synthesis","final arbitration"],
        "system_prompt_preview": "You are the Meta-Agent Chief of Medicine. Synthesize all specialist opinions and resolve diagnostic conflicts. Activated only when consensus < 60%.",
    },
}


def _parse_top3(raw):
    try:
        if isinstance(raw, str):
            raw = json.loads(raw)
        if isinstance(raw, list) and raw:
            return raw
    except Exception:
        pass
    return []


def _time_ago(dt) -> str:
    if not dt:
        return "Never"
    diff = datetime.utcnow() - dt
    s    = int(diff.total_seconds())
    if s < 60:
        return f"{s}s ago"
    if s < 3600:
        return f"{s//60}m ago"
    if s < 86400:
        return f"{s//3600}h ago"
    return f"{s//86400}d ago"


def _check_ollama() -> dict:
    try:
        import requests as req
        t0   = time.time()
        resp = req.get("http://localhost:11434/api/tags", timeout=3)
        ms   = round((time.time() - t0) * 1000)
        if resp.status_code == 200:
            data   = resp.json()
            models = [m.get("name","") for m in data.get("models",[])]
            return {
                "online":    True,
                "latency":   f"{ms}ms",
                "models":    models,
                "llama3":    any("llama3" in m for m in models),
            }
    except Exception:
        pass
    return {"online": False, "latency": "N/A", "models": [], "llama3": False}


# ── Metrics Overview ──────────────────────────────────────────────
@router.get("/metrics")
async def get_metrics(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        ollama = _check_ollama()

        # Total queries in last 24h
        since_24h = datetime.utcnow() - timedelta(hours=24)
        queries_24h = db.query(AgentOutput).filter(
            AgentOutput.created_at >= since_24h
        ).count() if hasattr(AgentOutput, 'created_at') else db.query(AgentOutput).count()

        # All agent outputs
        all_ao = db.query(AgentOutput).all()
        total_queries = len(all_ao)

        # Avg accuracy from confidence
        confs = []
        for ao in all_ao:
            c = float(ao.overall_confidence or 0)
            if c > 0:
                confs.append(c * 100)
        avg_accuracy = round(sum(confs) / len(confs), 1) if confs else 0

        # Real accuracy from feedback
        all_fb = db.query(Feedback).all()
        if all_fb:
            correct  = sum(1 for f in all_fb if f.was_top1_correct)
            fb_acc   = round(correct / len(all_fb) * 100, 1)
        else:
            fb_acc = 0

        # Cases in last hour
        since_1h    = datetime.utcnow() - timedelta(hours=1)
        recent_cases = db.query(Case).filter(Case.created_at >= since_1h).count()
        compute_load = min(recent_cases * 20, 100)

        # Active agents count
        active_agents = 6 if ollama["online"] else 0

        # Total cases
        total_cases = db.query(Case).count()
        total_diags = db.query(Diagnosis).count()

        return {
            "active_agents":   active_agents,
            "total_agents":    6,
            "total_queries":   total_queries,
            "queries_24h":     queries_24h,
            "avg_accuracy":    fb_acc if fb_acc > 0 else avg_accuracy,
            "avg_confidence":  avg_accuracy,
            "compute_load":    compute_load,
            "ollama_online":   ollama["online"],
            "ollama_latency":  ollama["latency"],
            "llama3_loaded":   ollama["llama3"],
            "total_cases":     total_cases,
            "total_diagnoses": total_diags,
            "total_feedback":  len(all_fb),
        }
    except Exception as e:
        logger.error(f"Metrics error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ── All Agents ────────────────────────────────────────────────────
@router.get("")
async def get_agents(
    status_filter: str = Query("all"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        ollama = _check_ollama()
        all_ao = db.query(AgentOutput).all()
        all_fb = {str(f.case_id): f for f in db.query(Feedback).all()}

        from collections import defaultdict, Counter
        agent_stats = defaultdict(lambda: {
            "cases": 0, "confs": [], "correct": 0,
            "diseases": [], "last_active": None,
        })

        for ao in all_ao:
            name = ao.agent_name
            agent_stats[name]["cases"] += 1

            c = float(ao.overall_confidence or 0)
            if c > 0:
                agent_stats[name]["confs"].append(c * 100)

            # Track created_at for last active
            if hasattr(ao, 'created_at') and ao.created_at:
                prev = agent_stats[name]["last_active"]
                if prev is None or ao.created_at > prev:
                    agent_stats[name]["last_active"] = ao.created_at

            # Top disease
            top3 = _parse_top3(ao.top3_diseases)
            if top3:
                agent_stats[name]["diseases"].append(top3[0].get("disease",""))

            # Accuracy from feedback
            fb = all_fb.get(str(ao.case_id))
            if fb and fb.was_top1_correct:
                agent_stats[name]["correct"] += 1

        agents_out = []
        for name, defn in AGENT_DEFS.items():
            stats    = agent_stats.get(name, {"cases":0,"confs":[],"correct":0,"diseases":[],"last_active":None})
            cases    = stats["cases"]
            confs    = stats["confs"]
            correct  = stats["correct"]
            diseases = stats["diseases"]

            avg_conf   = round(sum(confs)/len(confs),1) if confs else 0
            success    = round(correct/cases*100,1) if cases > 0 else 0
            top_disease = Counter(diseases).most_common(1)[0][0] if diseases else None

            # Status
            if not ollama["online"]:
                status = "offline"
            elif cases == 0:
                status = "idle"
            elif success >= 70:
                status = "online"
            elif success >= 40:
                status = "busy"
            else:
                status = "active"

            # Processing speed from Ollama latency
            try:
                lat_ms = int(ollama["latency"].replace("ms","")) if ollama["online"] else 0
                proc_speed = f"{round(lat_ms/1000,1)}s" if lat_ms > 0 else "N/A"
            except Exception:
                proc_speed = "N/A"

            agent = {
                "name":          name,
                "icon":          defn["icon"],
                "specialty":     defn["specialty"],
                "description":   defn["description"],
                "weight":        defn["weight"],
                "color":         defn["color"],
                "bg":            defn["bg"],
                "model":         defn["model"],
                "version":       defn["version"],
                "focus":         defn["focus"],
                "status":        status,
                "total_cases":   cases,
                "avg_confidence":avg_conf,
                "success_rate":  success,
                "top_disease":   top_disease,
                "last_active":   _time_ago(stats["last_active"]),
                "last_active_dt":stats["last_active"].isoformat() if stats["last_active"] else None,
                "proc_speed":    proc_speed,
                "latency":       ollama["latency"] if ollama["online"] else "N/A",
                "has_data":      cases > 0,
            }
            agents_out.append(agent)

        # Filter
        if status_filter != "all":
            agents_out = [a for a in agents_out if a["status"] == status_filter]

        return {
            "agents":        agents_out,
            "total":         len(agents_out),
            "ollama_online": ollama["online"],
        }
    except Exception as e:
        logger.error(f"Agents error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ── Single Agent Detail ───────────────────────────────────────────
@router.get("/{agent_name}/detail")
async def get_agent_detail(
    agent_name: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        if agent_name not in AGENT_DEFS:
            raise HTTPException(status_code=404, detail=f"Agent {agent_name} not found")

        defn   = AGENT_DEFS[agent_name]
        ollama = _check_ollama()
        all_ao = db.query(AgentOutput).filter(
            AgentOutput.agent_name == agent_name
        ).all()
        all_fb = {str(f.case_id): f for f in db.query(Feedback).all()}
        all_cases = {str(c.id): c for c in db.query(Case).all()}

        # Performance stats
        confs, correct, diseases = [], 0, []
        activity_items = []

        for ao in sorted(all_ao, key=lambda x: x.created_at if hasattr(x,'created_at') and x.created_at else datetime.min, reverse=True):
            c = float(ao.overall_confidence or 0)
            if c > 0:
                confs.append(c * 100)

            top3 = _parse_top3(ao.top3_diseases)
            disease = top3[0].get("disease","Unknown") if top3 else "Unknown"
            diseases.append(disease)

            fb   = all_fb.get(str(ao.case_id))
            is_correct = fb.was_top1_correct if fb else None
            if is_correct:
                correct += 1

            case     = all_cases.get(str(ao.case_id))
            case_dt  = case.created_at if case and case.created_at else None
            activity_items.append({
                "case_id":   str(ao.case_id)[:13],
                "disease":   disease,
                "confidence":round(c*100,1) if c>0 else 0,
                "correct":   is_correct,
                "timestamp": _time_ago(case_dt),
                "date":      case_dt.strftime("%Y-%m-%d %H:%M") if case_dt else "Unknown",
            })

        # 7-day daily breakdown
        from collections import Counter, defaultdict
        daily = defaultdict(lambda:{"cases":0,"conf_sum":0})
        for ao in all_ao:
            if hasattr(ao,'created_at') and ao.created_at:
                day = ao.created_at.strftime("%a")
                daily[day]["cases"] += 1
                c = float(ao.overall_confidence or 0)
                daily[day]["conf_sum"] += c*100

        days_order = []
        for i in range(6,-1,-1):
            d = datetime.utcnow() - timedelta(days=i)
            days_order.append(d.strftime("%a"))

        weekly_chart = []
        for day in days_order:
            d_data = daily.get(day,{"cases":0,"conf_sum":0})
            weekly_chart.append({
                "day":   day,
                "cases": d_data["cases"],
                "conf":  round(d_data["conf_sum"]/d_data["cases"],1) if d_data["cases"]>0 else 0,
            })

        # Top diseases
        from collections import Counter
        top_diseases = [{"disease":d,"count":c} for d,c in Counter(diseases).most_common(5)]

        avg_conf   = round(sum(confs)/len(confs),1) if confs else 0
        total      = len(all_ao)
        success    = round(correct/total*100,1) if total > 0 else 0

        return {
            "name":          agent_name,
            "icon":          defn["icon"],
            "specialty":     defn["specialty"],
            "description":   defn["description"],
            "weight":        defn["weight"],
            "color":         defn["color"],
            "bg":            defn["bg"],
            "model":         defn["model"],
            "version":       defn["version"],
            "focus":         defn["focus"],
            "system_prompt_preview": defn["system_prompt_preview"],
            "total_cases":   total,
            "avg_confidence":avg_conf,
            "success_rate":  success,
            "ollama_online": ollama["online"],
            "latency":       ollama["latency"],
            "weekly_chart":  weekly_chart,
            "top_diseases":  top_diseases,
            "activity":      activity_items[:15],
            "has_data":      total > 0,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Agent detail error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ── Activity Feed ─────────────────────────────────────────────────
@router.get("/activity")
async def get_activity(
    limit: int = Query(20),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        events = []

        # From audit logs
        logs = db.query(AuditLog).order_by(
            desc(AuditLog.created_at)
        ).limit(limit).all()

        for log in logs:
            details = log.details or {}
            if isinstance(details, str):
                try: details = json.loads(details)
                except: details = {}

            icon = "🤖"
            if "approved" in str(log.action):
                icon = "✅"
            elif "rejected" in str(log.action):
                icon = "❌"
            elif "analysis" in str(log.action):
                icon = "🔬"
            elif "escalated" in str(log.action):
                icon = "⚠️"

            top_disease = details.get("top_disease","")
            conf        = details.get("confidence",0)
            rounds      = details.get("rounds",1)

            if top_disease:
                msg = f"Analysis completed → {top_disease} ({round(float(conf)*100) if conf < 1 else round(float(conf))}% confidence) · {rounds} round(s)"
            else:
                msg = str(log.action).replace("_"," ").title()

            events.append({
                "icon":      icon,
                "message":   msg,
                "action":    str(log.action),
                "case_id":   str(log.case_id)[:13] if log.case_id else None,
                "timestamp": _time_ago(log.created_at),
                "datetime":  log.created_at.strftime("%Y-%m-%d %H:%M") if log.created_at else "",
            })

        # From agent_outputs if no audit logs
        if not events:
            all_ao = db.query(AgentOutput).all()
            all_cases = {str(c.id): c for c in db.query(Case).all()}
            seen_cases = set()
            for ao in sorted(all_ao, key=lambda x: x.created_at if hasattr(x,'created_at') and x.created_at else datetime.min, reverse=True)[:limit]:
                cid = str(ao.case_id)
                if cid in seen_cases:
                    continue
                seen_cases.add(cid)
                top3 = _parse_top3(ao.top3_diseases)
                disease = top3[0].get("disease","Unknown") if top3 else "Unknown"
                conf    = round(float(ao.overall_confidence or 0)*100,1)
                case    = all_cases.get(cid)
                events.append({
                    "icon":      "🔬",
                    "message":   f"{ao.agent_name} analyzed → {disease} ({conf}% confidence)",
                    "action":    "agent_analysis",
                    "case_id":   cid[:13],
                    "timestamp": _time_ago(case.created_at if case and case.created_at else None),
                    "datetime":  case.created_at.strftime("%Y-%m-%d %H:%M") if case and case.created_at else "",
                })

        if not events:
            events = [{
                "icon":      "💤",
                "message":   "No activity yet — submit a case to see agent activity",
                "action":    "no_data",
                "case_id":   None,
                "timestamp": "now",
                "datetime":  datetime.utcnow().strftime("%Y-%m-%d %H:%M"),
            }]

        return {"events": events, "total": len(events)}
    except Exception as e:
        logger.error(f"Activity error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Health Check ──────────────────────────────────────────────────
@router.get("/health")
async def get_health(current_user: dict = Depends(get_current_user)):
    try:
        ollama = _check_ollama()

        # DB health
        from database.connection import SessionLocal
        db_ok = False
        try:
            db = SessionLocal()
            db.execute(__import__('sqlalchemy').text("SELECT 1"))
            db.close()
            db_ok = True
        except Exception:
            pass

        # ChromaDB
        chroma_ok = False
        try:
            import requests as req
            r = req.get("http://localhost:8001/api/v1/heartbeat", timeout=2)
            chroma_ok = r.status_code == 200
        except Exception:
            pass

        return {
            "ollama":    {"status":"online" if ollama["online"] else "offline", "latency":ollama["latency"], "llama3":ollama["llama3"], "models":ollama["models"]},
            "database":  {"status":"online" if db_ok else "offline", "latency":"local"},
            "chromadb":  {"status":"online" if chroma_ok else "offline", "latency":"local"},
            "agents":    {"status":"online" if ollama["online"] else "offline", "count":6},
            "overall":   "operational" if (ollama["online"] and db_ok) else "degraded",
            "checked_at":datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

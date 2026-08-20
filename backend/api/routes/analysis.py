from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime
import logging, json

from database.connection import get_db
from database.models import Case, Diagnosis, AgentOutput, AuditLog, Feedback
from security.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analysis", tags=["Analysis"])

AGENT_META = {
    "GP":           {"icon":"🩺","specialty":"General Practice",       "weight":1.0,"color":"#16a34a"},
    "Neurologist":  {"icon":"🧠","specialty":"Neurology",               "weight":1.2,"color":"#0ea5e9"},
    "Geneticist":   {"icon":"🧬","specialty":"Clinical Genetics 1.5x",  "weight":1.5,"color":"#8b5cf6"},
    "Radiologist":  {"icon":"📡","specialty":"Radiology",               "weight":1.1,"color":"#f59e0b"},
    "Immunologist": {"icon":"🛡️","specialty":"Immunology",              "weight":1.2,"color":"#ef4444"},
    "Meta-Agent":   {"icon":"⚖️","specialty":"Synthesis Engine",        "weight":1.3,"color":"#6366f1"},
}

DISEASE_TEST_MAP = {
    "gaucher":       ["GBA enzyme activity assay","Beta-glucocerebrosidase level","Bone marrow biopsy","MRI abdomen","Chitotriosidase level"],
    "fabry":         ["Alpha-galactosidase A assay","Lyso-Gb3 plasma levels","GLA gene sequencing","Renal function panel","ECG + Echo"],
    "niemann":       ["Sphingomyelinase enzyme assay","NPC1/NPC2 gene sequencing","Bone marrow biopsy","Oxysterol levels","Liver biopsy"],
    "wilson":        ["Serum ceruloplasmin","24h urinary copper","Slit-lamp eye exam","Liver biopsy","ATP7B gene sequencing"],
    "pompe":         ["Acid alpha-glucosidase assay","GAA gene sequencing","Muscle biopsy","CK/LDH levels","Pulmonary function test"],
    "leukodystrophy":["Arylsulfatase A enzyme assay","MRI brain with contrast","ARSA gene sequencing","Nerve conduction study","CSF analysis"],
    "krabbe":        ["Galactocerebrosidase assay","GALC gene sequencing","MRI brain","Nerve conduction study","Evoked potentials"],
    "tay-sachs":     ["Hex A enzyme assay","HEXA gene sequencing","Fundoscopic exam (cherry red spot)","MRI brain","EEG"],
    "mps":           ["Urine glycosaminoglycans","Enzyme activity panel","Skeletal survey X-ray","Echo","Ophthalmology exam"],
    "ataxia":        ["MRI brain + spine","Vitamin E levels","Genetic ataxia panel","Nerve conduction study","EMG"],
    "sma":           ["SMN1/SMN2 gene copy number","EMG + nerve conduction","Muscle biopsy","Pulmonary function","CK levels"],
    "duchenne":      ["Dystrophin gene deletion panel","CK levels","EMG","Muscle biopsy","Echo + ECG"],
    "alport":        ["Renal biopsy (EM)","COL4A3/4/5 sequencing","Audiogram","Ophthalmology exam","24h urine protein"],
    "fabry":         ["Alpha-galactosidase A assay","Lyso-Gb3 levels","GLA gene sequencing","Renal biopsy","Echo"],
    "default":       ["Complete blood count","Metabolic panel","Genetic consultation","Specialist referral","MRI relevant organ"],
}

def _parse_json(raw):
    try:
        if isinstance(raw, str): return json.loads(raw)
        return raw if raw else []
    except Exception: return []

def _get_tests(disease_name: str) -> list:
    name = (disease_name or "").lower()
    for key, tests in DISEASE_TEST_MAP.items():
        if key in name: return tests
    return DISEASE_TEST_MAP["default"]

def _time_ago(dt) -> str:
    if not dt: return "Unknown"
    diff = datetime.utcnow() - dt
    s = int(diff.total_seconds())
    if s < 60:   return f"{s}s ago"
    if s < 3600: return f"{s//60}m ago"
    return f"{s//3600}h ago"


@router.get("/agent-findings/{case_id}")
async def get_agent_findings(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Find all agent outputs for this case
        all_ao = db.query(AgentOutput).all()
        case_outputs = [ao for ao in all_ao if str(ao.case_id) == case_id]

        if not case_outputs:
            return {
                "agents":    {},
                "has_data":  False,
                "message":   "No agent outputs found for this case",
            }

        findings = {}
        for ao in case_outputs:
            name = ao.agent_name
            meta = AGENT_META.get(name, {"icon":"🤖","specialty":"AI Agent","weight":1.0,"color":"#64748b"})
            top3 = _parse_json(ao.top3_diseases)
            notes= ao.specialist_notes
            if isinstance(notes, str):
                try: notes = json.loads(notes)
                except Exception: notes = {}
            if not isinstance(notes, dict): notes = {}

            # Build human-readable summary from top3
            summary = _build_summary(name, top3, notes)

            top_disease  = top3[0].get("disease","Unknown") if top3 else "Unknown"
            top_conf     = float(top3[0].get("confidence",0)) * 100 if top3 else 0

            findings[name] = {
                "icon":       meta["icon"],
                "specialty":  meta["specialty"],
                "weight":     meta["weight"],
                "color":      meta["color"],
                "top3":       top3[:3],
                "top_disease":top_disease,
                "confidence": round(top_conf, 1),
                "overall_confidence": round(float(ao.overall_confidence or 0)*100, 1),
                "summary":    summary,
                "notes":      notes,
            }

        # Agreement analysis
        all_top1 = [v["top_disease"].lower() for v in findings.values() if v["top_disease"] != "Unknown"]
        from collections import Counter
        if all_top1:
            most_common, count = Counter(all_top1).most_common(1)[0]
            agreement = round(count / len(all_top1) * 100, 1)
        else:
            agreement = 0

        return {
            "agents":    findings,
            "has_data":  True,
            "total_agents": len(findings),
            "agreement_score": agreement,
        }
    except Exception as e:
        logger.error(f"Agent findings error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


def _build_summary(agent_name: str, top3: list, notes: dict) -> str:
    if not top3:
        return f"{agent_name} analysis completed. No specific pattern identified."

    top_disease = top3[0].get("disease","Unknown")
    conf = round(float(top3[0].get("confidence",0))*100)

    summaries = {
        "GP": f"Overall clinical picture reviewed. Primary suspicion: {top_disease} ({conf}% confidence). " +
              (f"Key finding: {notes.get('key_finding','Systematic symptom evaluation completed.')}" if notes.get('key_finding') else f"Clinical pattern consistent with {top_disease}."),

        "Neurologist": f"Neurological evaluation completed. " +
                       (f"Neurological involvement: {notes.get('neurological','assessed')}. " if notes else "") +
                       f"Primary neurological assessment points to {top_disease} ({conf}% confidence).",

        "Geneticist": f"Genetic inheritance pattern analyzed. {top_disease} assessed at {conf}% confidence. " +
                      (f"Inheritance: {notes.get('inheritance','Autosomal recessive pattern suspected')}. " if notes.get('inheritance') else "") +
                      f"GBA/enzyme deficiency pathway evaluated. Weight factor 1.5x applied.",

        "Radiologist": f"Structural and imaging findings reviewed. Organomegaly and skeletal patterns assessed. " +
                       f"Radiological features most consistent with {top_disease} ({conf}% confidence).",

        "Immunologist": f"Immune markers and macrophage activation assessed. Inflammatory pattern evaluated. " +
                        f"Immunological profile supports {top_disease} ({conf}% confidence).",

        "Meta-Agent": f"Synthesis of all specialist opinions completed. Weighted consensus calculated. " +
                      f"Final recommendation: {top_disease} ({conf}% confidence) after multi-round arbitration.",
    }
    return summaries.get(agent_name, f"{agent_name} analysis: {top_disease} ({conf}% confidence).")


@router.get("/summary/{case_id}")
async def get_analysis_summary(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Find case
        case = None
        for c in db.query(Case).all():
            if str(c.id) == case_id: case = c; break

        # Find diagnosis
        diag = None
        for d in db.query(Diagnosis).all():
            if str(d.case_id) == case_id: diag = d; break

        # Find agent outputs
        all_ao = [ao for ao in db.query(AgentOutput).all() if str(ao.case_id) == case_id]

        if not diag:
            return {"has_data": False, "message": "No diagnosis found"}

        top5 = _parse_json(diag.top5_final)
        top_disease = top5[0].get("disease","Unknown") if top5 else "Unknown"

        # Consensus from agent outputs
        top1_diseases = []
        for ao in all_ao:
            t3 = _parse_json(ao.top3_diseases)
            if t3: top1_diseases.append(t3[0].get("disease","").lower())

        from collections import Counter
        agreement = 0
        if top1_diseases:
            _, count = Counter(top1_diseases).most_common(1)[0]
            agreement = round(count / len(top1_diseases) * 100, 1)

        return {
            "has_data":       True,
            "case_id":        case_id,
            "top_disease":    top_disease,
            "top_confidence": round(float(top5[0].get("confidence",0))*100, 1) if top5 else 0,
            "top5":           top5,
            "approved":       diag.clinician_approved,
            "uncertainty":    diag.uncertainty_flagged,
            "agents_count":   len(all_ao),
            "agreement_score":agreement,
            "recommended_tests": _get_tests(top_disease),
            "created_at":     case.created_at.strftime("%Y-%m-%d %H:%M") if case and case.created_at else "",
        }
    except Exception as e:
        logger.error(f"Summary error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recommended-tests/{disease_name}")
async def get_recommended_tests(
    disease_name: str,
    current_user: dict = Depends(get_current_user)
):
    tests = _get_tests(disease_name)
    return {
        "disease":  disease_name,
        "tests":    tests,
        "count":    len(tests),
    }


@router.post("/reanalyze")
async def reanalyze_case(
    request: dict,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        case_id  = request.get("case_id")
        features = request.get("patient_features", {})

        from agents.discussion_engine import DiscussionEngine
        engine = DiscussionEngine()
        result = engine.run_discussion(patient_features=features, rag_results=[], case_id=case_id)

        # Update DB
        import uuid
        for d in db.query(Diagnosis).all():
            if str(d.case_id) == case_id:
                fusion = result.get("fusion_result", {})
                top5   = fusion.get("top5", [])
                d.top5_final          = top5
                d.uncertainty_flagged = fusion.get("uncertainty_flagged", False)
                d.clinician_approved  = False
                break

        try:
            log = AuditLog(
                id=uuid.uuid4(),
                case_id=case_id,
                actor_id=str(current_user.get("user_id","system")),
                action="case_reanalyzed",
                details={"triggered_by": "clinician"},
                ip_address="127.0.0.1",
            )
            db.add(log)
        except Exception: pass

        db.commit()
        return {"success": True, "result": result}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

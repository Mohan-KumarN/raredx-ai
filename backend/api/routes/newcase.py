from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
import logging, json, io, os, tempfile

from database.connection import get_db
from security.auth import get_current_user
from nlp.extractor import nlp_extractor, SYMPTOM_SYNONYMS

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/newcase", tags=["New Case"])

# ── Symptom Categories ────────────────────────────────────────────
SYMPTOM_CATEGORIES = {
    "Liver & Spleen": {
        "icon":  "🫀",
        "color": "#16a34a",
        "symptoms": [
            {"name":"hepatomegaly",       "hpo":"HP:0002240","label":"Enlarged Liver"},
            {"name":"splenomegaly",       "hpo":"HP:0001744","label":"Enlarged Spleen"},
            {"name":"hepatosplenomegaly", "hpo":"HP:0001433","label":"Both Enlarged"},
            {"name":"jaundice",           "hpo":"HP:0000952","label":"Jaundice"},
            {"name":"abdominal pain",     "hpo":"HP:0002027","label":"Abdominal Pain"},
            {"name":"liver failure",      "hpo":"HP:0001399","label":"Liver Failure"},
            {"name":"elevated liver enzymes","hpo":"HP:0002910","label":"Elevated AST/ALT"},
            {"name":"elevated ferritin",  "hpo":"HP:0003281","label":"High Ferritin"},
            {"name":"ascites",            "hpo":"HP:0001541","label":"Ascites"},
        ]
    },
    "Blood & Bone": {
        "icon":  "🦴",
        "color": "#ef4444",
        "symptoms": [
            {"name":"anemia",             "hpo":"HP:0001903","label":"Anemia"},
            {"name":"thrombocytopenia",   "hpo":"HP:0001873","label":"Low Platelets"},
            {"name":"pancytopenia",       "hpo":"HP:0001876","label":"Pancytopenia"},
            {"name":"bone pain",          "hpo":"HP:0002653","label":"Bone Pain"},
            {"name":"osteoporosis",       "hpo":"HP:0000939","label":"Osteoporosis"},
            {"name":"fractures",          "hpo":"HP:0002756","label":"Fractures"},
            {"name":"fatigue",            "hpo":"HP:0012378","label":"Fatigue"},
            {"name":"growth retardation", "hpo":"HP:0001510","label":"Growth Failure"},
            {"name":"low hemoglobin",     "hpo":"HP:0001903","label":"Low Hemoglobin"},
        ]
    },
    "Neurological": {
        "icon":  "🧠",
        "color": "#8b5cf6",
        "symptoms": [
            {"name":"seizures",           "hpo":"HP:0001250","label":"Seizures"},
            {"name":"ataxia",             "hpo":"HP:0001251","label":"Ataxia"},
            {"name":"cognitive decline",  "hpo":"HP:0001268","label":"Cognitive Decline"},
            {"name":"dystonia",           "hpo":"HP:0001332","label":"Dystonia"},
            {"name":"neuropathy",         "hpo":"HP:0009830","label":"Neuropathy"},
            {"name":"tremor",             "hpo":"HP:0001337","label":"Tremor"},
            {"name":"hypotonia",          "hpo":"HP:0001290","label":"Hypotonia"},
            {"name":"developmental regression","hpo":"HP:0002376","label":"Developmental Regression"},
            {"name":"cherry red spot",    "hpo":"HP:0010729","label":"Cherry Red Spot"},
            {"name":"intellectual disability","hpo":"HP:0001249","label":"Intellectual Disability"},
        ]
    },
    "General": {
        "icon":  "🩺",
        "color": "#0ea5e9",
        "symptoms": [
            {"name":"weight loss",        "hpo":"HP:0001824","label":"Weight Loss"},
            {"name":"failure to thrive",  "hpo":"HP:0001508","label":"Failure to Thrive"},
            {"name":"recurrent infections","hpo":"HP:0002719","label":"Recurrent Infections"},
            {"name":"fever",              "hpo":"HP:0001945","label":"Fever"},
            {"name":"coarse facial features","hpo":"HP:0000280","label":"Coarse Features"},
            {"name":"short stature",      "hpo":"HP:0004322","label":"Short Stature"},
            {"name":"dysphagia",          "hpo":"HP:0002015","label":"Swallowing Difficulty"},
            {"name":"hearing loss",       "hpo":"HP:0000365","label":"Hearing Loss"},
        ]
    },
    "Heart & Lungs": {
        "icon":  "❤️",
        "color": "#f43f5e",
        "symptoms": [
            {"name":"cardiomyopathy",     "hpo":"HP:0001638","label":"Cardiomyopathy"},
            {"name":"respiratory failure","hpo":"HP:0002878","label":"Respiratory Failure"},
            {"name":"shortness of breath","hpo":"HP:0002094","label":"Shortness of Breath"},
            {"name":"exercise intolerance","hpo":"HP:0003546","label":"Exercise Intolerance"},
            {"name":"heart failure",      "hpo":"HP:0001635","label":"Heart Failure"},
            {"name":"pulmonary hypertension","hpo":"HP:0002092","label":"Pulmonary Hypertension"},
        ]
    },
    "Muscles": {
        "icon":  "💪",
        "color": "#f59e0b",
        "symptoms": [
            {"name":"muscle weakness",    "hpo":"HP:0001324","label":"Muscle Weakness"},
            {"name":"myopathy",           "hpo":"HP:0003198","label":"Myopathy"},
            {"name":"muscle wasting",     "hpo":"HP:0003202","label":"Muscle Wasting"},
            {"name":"hypotonia",          "hpo":"HP:0001290","label":"Low Muscle Tone"},
            {"name":"cramps",             "hpo":"HP:0003394","label":"Muscle Cramps"},
            {"name":"rhabdomyolysis",     "hpo":"HP:0003201","label":"Rhabdomyolysis"},
        ]
    },
    "Eyes & Skin": {
        "icon":  "👁️",
        "color": "#6366f1",
        "symptoms": [
            {"name":"corneal clouding",   "hpo":"HP:0007957","label":"Corneal Clouding"},
            {"name":"cataracts",          "hpo":"HP:0000518","label":"Cataracts"},
            {"name":"angiokeratoma",      "hpo":"HP:0001014","label":"Angiokeratoma"},
            {"name":"skin rash",          "hpo":"HP:0000988","label":"Skin Rash"},
            {"name":"photophobia",        "hpo":"HP:0000613","label":"Light Sensitivity"},
            {"name":"retinal degeneration","hpo":"HP:0000556","label":"Retinal Changes"},
        ]
    },
    "Kidney": {
        "icon":  "🫘",
        "color": "#14b8a6",
        "symptoms": [
            {"name":"renal failure",      "hpo":"HP:0000083","label":"Renal Failure"},
            {"name":"proteinuria",        "hpo":"HP:0000093","label":"Proteinuria"},
            {"name":"hematuria",          "hpo":"HP:0000790","label":"Blood in Urine"},
            {"name":"kidney disease",     "hpo":"HP:0000112","label":"Kidney Disease"},
            {"name":"nephrotic syndrome", "hpo":"HP:0000100","label":"Nephrotic Syndrome"},
        ]
    },
}


@router.get("/symptom-categories")
async def get_symptom_categories(
    current_user: dict = Depends(get_current_user)
):
    try:
        categories = []
        for cat_name, cat_data in SYMPTOM_CATEGORIES.items():
            categories.append({
                "name":     cat_name,
                "icon":     cat_data["icon"],
                "color":    cat_data["color"],
                "symptoms": cat_data["symptoms"],
                "count":    len(cat_data["symptoms"]),
            })
        return {"categories": categories, "total_symptoms": sum(len(v["symptoms"]) for v in SYMPTOM_CATEGORIES.values())}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/extract-from-file")
async def extract_from_file(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        content  = await file.read()
        filename = file.filename.lower()
        text     = ""

        # TXT
        if filename.endswith(".txt"):
            text = content.decode("utf-8", errors="ignore")

        # PDF
        elif filename.endswith(".pdf"):
            try:
                import pdfplumber
                with pdfplumber.open(io.BytesIO(content)) as pdf:
                    text = "\n".join(p.extract_text() or "" for p in pdf.pages)
            except ImportError:
                try:
                    import PyPDF2
                    reader = PyPDF2.PdfReader(io.BytesIO(content))
                    text   = " ".join(p.extract_text() or "" for p in reader.pages)
                except Exception:
                    text = content.decode("utf-8", errors="ignore")

        # DOCX
        elif filename.endswith(".docx"):
            try:
                import docx
                doc  = docx.Document(io.BytesIO(content))
                text = "\n".join(p.text for p in doc.paragraphs)
            except Exception:
                text = content.decode("utf-8", errors="ignore")

        # Image OCR
        elif filename.endswith((".jpg",".jpeg",".png",".bmp",".tiff")):
            try:
                import pytesseract
                from PIL import Image
                img  = Image.open(io.BytesIO(content))
                text = pytesseract.image_to_string(img)
            except ImportError:
                text = "OCR not available — install pytesseract and Pillow"
            except Exception as e:
                text = f"Image processing error: {str(e)}"

        else:
            text = content.decode("utf-8", errors="ignore")

        if not text.strip():
            return {
                "success":  False,
                "text":     "",
                "features": {},
                "error":    "Could not extract text from file",
            }

        # Run NLP extraction
        features = nlp_extractor.extract(text)

        return {
            "success":          True,
            "filename":         file.filename,
            "text_preview":     text[:500] + ("..." if len(text) > 500 else ""),
            "text_length":      len(text),
            "features":         features,
            "symptoms_found":   features.get("total_symptoms_found", 0),
            "confirmed":        [s["name"] for s in features.get("confirmed_symptoms", [])],
            "negated":          [s["name"] for s in features.get("negated_symptoms",   [])],
        }

    except Exception as e:
        logger.error(f"File extraction error: {e}")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

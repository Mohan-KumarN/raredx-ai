import re
import logging

logger = logging.getLogger(__name__)


def _safe_anonymize(text):
    if not text:
        return text
    text = re.sub(r'\b\d{10}\b', '[PHONE]', text)
    text = re.sub(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+', '[EMAIL]', text)
    return text


SYMPTOM_SYNONYMS = {
    "hepatomegaly":            ["enlarged liver","liver enlargement","liver swelling","hepatomegaly","big liver"],
    "splenomegaly":            ["enlarged spleen","spleen enlargement","splenomegaly"],
    "hepatosplenomegaly":      ["hepatosplenomegaly","liver and spleen enlargement","enlarged liver and spleen"],
    "thrombocytopenia":        ["low platelets","thrombocytopenia","platelet deficiency","low platelet count"],
    "anemia":                  ["anemia","anaemia","low hemoglobin","low haemoglobin","low hb","low blood count"],
    "bone pain":               ["bone pain","skeletal pain","bone ache","osseous pain","bony pain"],
    "seizures":                ["seizures","epilepsy","convulsions","fits","epileptic"],
    "ataxia":                  ["ataxia","loss of coordination","balance problems","gait disturbance","unsteady gait","incoordination"],
    "cognitive decline":       ["cognitive decline","intellectual disability","mental retardation","dementia","memory loss","cognitive impairment","developmental delay"],
    "muscle weakness":         ["muscle weakness","myopathy","proximal weakness","limb weakness","motor weakness","weak muscles"],
    "hypotonia":               ["hypotonia","low tone","poor tone","floppy infant","decreased tone","low muscle tone"],
    "cardiomyopathy":          ["cardiomyopathy","heart disease","cardiac disease","heart failure","enlarged heart","cardiac involvement"],
    "respiratory failure":     ["respiratory failure","breathing difficulty","dyspnea","shortness of breath","respiratory distress","ventilator"],
    "corneal clouding":        ["corneal clouding","corneal opacity","cloudy cornea"],
    "angiokeratoma":           ["angiokeratoma","skin lesions","dark spots on skin","vascular skin lesions"],
    "neuropathy":              ["neuropathy","nerve pain","peripheral neuropathy","burning pain","tingling","numbness"],
    "renal failure":           ["renal failure","kidney failure","kidney disease","renal disease","nephropathy"],
    "hearing loss":            ["hearing loss","deafness","sensorineural hearing loss","hard of hearing"],
    "growth retardation":      ["growth retardation","short stature","failure to thrive","poor growth","growth failure"],
    "fatigue":                 ["fatigue","tiredness","weakness","lethargy","easy fatigability"],
    "dystonia":                ["dystonia","involuntary movements","abnormal posture","movement disorder"],
    "tremor":                  ["tremor","shaking","trembling"],
    "developmental regression":["developmental regression","loss of milestones","regression","losing skills"],
    "recurrent infections":    ["recurrent infections","frequent infections","repeated infections"],
    "coarse facial features":  ["coarse facial features","coarse features","facial coarsening","dysmorphic features"],
    "cherry red spot":         ["cherry red spot","macular cherry red spot"],
    "exercise intolerance":    ["exercise intolerance","poor exercise tolerance","easy exhaustion"],
    "weight loss":             ["weight loss","weight reduction","losing weight"],
    "dysphagia":               ["dysphagia","swallowing difficulty","trouble swallowing"],
    "elevated liver enzymes":  ["elevated liver enzymes","elevated alt","elevated ast","high liver enzymes","liver function abnormal"],
    "elevated ferritin":       ["elevated ferritin","high ferritin","ferritin elevated"],
    "jaundice":                ["jaundice","yellow skin","yellowing","icterus"],
    "cataracts":               ["cataracts","lens opacity","cloudy lens","cataract"],
    "proteinuria":             ["proteinuria","protein in urine","foamy urine"],
    "abdominal pain":          ["abdominal pain","stomach pain","belly pain","abdominal discomfort"],
    "osteoporosis":            ["osteoporosis","low bone density","brittle bones"],
    "fatigue":                 ["fatigue","tiredness","tired","exhausted","lethargy"],
}

NEGATION_WORDS = [
    "no ", "not ", "without", "denies", "denied", "absence of",
    "negative for", "never", "absent", "ruled out", "unremarkable", "no evidence"
]

LAB_PATTERNS = [
    (r'hemoglobin[\s:]+(\d+\.?\d*)', "anemia", 12.0, "low"),
    (r'\bhb[\s:]+(\d+\.?\d*)', "anemia", 12.0, "low"),
    (r'platelet[s]?[\s:]+(\d+\.?\d*)', "thrombocytopenia", 150.0, "low"),
    (r'\bplt[\s:]+(\d+\.?\d*)', "thrombocytopenia", 150.0, "low"),
    (r'\balt[\s:]+(\d+\.?\d*)', "elevated liver enzymes", 40.0, "high"),
    (r'\bast[\s:]+(\d+\.?\d*)', "elevated liver enzymes", 40.0, "high"),
    (r'ferritin[\s:]+(\d+\.?\d*)', "elevated ferritin", 300.0, "high"),
    (r'alkaline phosphatase[\s:]+(\d+\.?\d*)', "elevated liver enzymes", 120.0, "high"),
]


class NLPExtractor:
    def __init__(self):
        self.initialized = False
        self.hpo_loader = None
        self.temporal_parser = None

    def initialize(self):
        try:
            from nlp.hpo_loader import HPOLoader
            self.hpo_loader = HPOLoader()
            self.hpo_loader.load()
        except Exception as e:
            logger.warning(f"HPO loader error: {e}")
        try:
            from nlp.temporal_parser import TemporalParser
            self.temporal_parser = TemporalParser()
        except Exception as e:
            logger.warning(f"Temporal parser error: {e}")
        self.initialized = True
        logger.info("NLP Extractor initialized")

    def extract(self, clinical_text: str) -> dict:
        if not clinical_text or len(clinical_text.strip()) < 3:
            return self._empty_features()

        text = _safe_anonymize(clinical_text)
        text_lower = text.lower()
        confirmed = []
        negated = []
        seen = set()

        # Step 1: Lab value extraction
        for pattern, symptom, threshold, direction in LAB_PATTERNS:
            for match in re.findall(pattern, text_lower, re.IGNORECASE):
                try:
                    value = float(match)
                    triggered = (direction == "low" and value < threshold) or \
                                (direction == "high" and value > threshold)
                    if triggered and symptom not in seen:
                        seen.add(symptom)
                        confirmed.append({"name": symptom, "hpo_code": self._get_hpo(symptom), "source": "lab"})
                except Exception:
                    pass

        # Step 2: Synonym matching
        for canonical, synonyms in SYMPTOM_SYNONYMS.items():
            if canonical in seen:
                continue
            for syn in synonyms:
                if syn.lower() in text_lower:
                    is_neg = self._check_negation(syn.lower(), text_lower)
                    seen.add(canonical)
                    entry = {"name": canonical, "hpo_code": self._get_hpo(canonical), "source": "synonym"}
                    if is_neg:
                        negated.append(entry)
                    else:
                        confirmed.append(entry)
                    break

        onset_age = self._extract_onset(text_lower)
        family_hx = self._extract_family_history(text_lower)
        progression = self._extract_progression(text_lower)

        names = [s["name"] for s in confirmed[:5]]
        logger.info(f"Extracted {len(confirmed)} symptoms: {names}")

        return {
            "confirmed_symptoms": confirmed,
            "negated_symptoms": negated,
            "onset_age": onset_age,
            "family_history": family_hx,
            "progression": progression,
            "total_symptoms_found": len(confirmed),
        }

    def _check_negation(self, symptom: str, text: str) -> bool:
        idx = text.find(symptom)
        if idx == -1:
            return False
        context = text[max(0, idx - 80):idx]
        return any(neg in context for neg in NEGATION_WORDS)

    def _get_hpo(self, symptom: str) -> str:
        try:
            if self.hpo_loader and self.hpo_loader.symptom_index:
                for key, code in self.hpo_loader.symptom_index.items():
                    if symptom.lower() in key.lower() or key.lower() in symptom.lower():
                        return code
        except Exception:
            pass
        return "HP:0000001"

    def _extract_onset(self, text: str) -> str:
        if self.temporal_parser:
            try:
                return self.temporal_parser.extract_onset(text)
            except Exception:
                pass
        if any(w in text for w in ["neonatal", "newborn", "birth"]):
            return "neonatal (0-1 month)"
        if any(w in text for w in ["infant", "infancy", "baby", "month-old"]):
            return "infancy (1-12 months)"
        if any(w in text for w in ["child", "childhood", "year-old", "years old"]):
            return "childhood (4-12 years)"
        if any(w in text for w in ["adolescen", "teen", "puberty"]):
            return "adolescence (13-18 years)"
        if any(w in text for w in ["adult", "young adult"]):
            return "adulthood (30-50 years)"
        return "unknown"

    def _extract_family_history(self, text: str) -> dict:
        family_words = ["family", "brother", "sister", "sibling", "parent",
                        "mother", "father", "uncle", "aunt", "cousin",
                        "relative", "hereditary", "inherited"]
        has_family = any(w in text for w in family_words)
        consanguinity = any(w in text for w in ["consanguineous", "cousin marriage"])
        return {"has_family_history": has_family, "consanguinity": consanguinity, "affected_members": []}

    def _extract_progression(self, text: str) -> str:
        if any(w in text for w in ["slowly progressive", "gradual", "insidious"]):
            return "slowly progressive"
        if any(w in text for w in ["rapidly", "acute", "sudden", "rapid"]):
            return "rapidly progressive"
        if any(w in text for w in ["episodic", "relapsing", "intermittent"]):
            return "episodic"
        if any(w in text for w in ["stable", "static", "non-progressive"]):
            return "stable"
        return "progressive"

    def _empty_features(self) -> dict:
        return {
            "confirmed_symptoms": [],
            "negated_symptoms": [],
            "onset_age": "unknown",
            "family_history": {"has_family_history": False, "consanguinity": False},
            "progression": "unknown",
            "total_symptoms_found": 0,
        }

    def extract_from_form(self, symptoms, age_range, sex, onset, family_history) -> dict:
        confirmed = []
        for s in symptoms:
            canonical = s.lower().strip()
            confirmed.append({"name": canonical, "hpo_code": self._get_hpo(canonical), "source": "form"})
        return {
            "confirmed_symptoms": confirmed,
            "negated_symptoms": [],
            "onset_age": onset,
            "family_history": {"has_family_history": family_history, "consanguinity": False},
            "progression": "progressive",
            "total_symptoms_found": len(confirmed),
        }


nlp_extractor = NLPExtractor()

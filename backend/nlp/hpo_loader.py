import obonet
import json
import os
import logging
import urllib.request

logger = logging.getLogger(__name__)

# Local cache path
HPO_CACHE_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "../../data/processed/hpo_map.json"
)

HPO_OBO_URL = (
    "https://raw.githubusercontent.com/"
    "obophenotype/human-phenotype-ontology/"
    "master/hp.obo"
)


class HPOLoader:
    """Loads and caches the Human Phenotype Ontology"""

    def __init__(self):
        self.hpo_map = {}        # hpo_id → {name, synonyms, definition}
        self.symptom_index = {}  # symptom_text → hpo_id
        self._loaded = False

    def load(self, force_reload: bool = False) -> dict:
        """Load HPO — from cache if available"""

        cache_file = os.path.abspath(HPO_CACHE_PATH)

        # Load from cache if exists
        if os.path.exists(cache_file) and not force_reload:
            logger.info("📂 Loading HPO from cache...")
            with open(cache_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.hpo_map = data["hpo_map"]
                self.symptom_index = data["symptom_index"]
            logger.info(f"✅ HPO loaded: {len(self.hpo_map)} terms")
            self._loaded = True
            return self.hpo_map

        # Download fresh from GitHub
        logger.info("🌐 Downloading HPO ontology (first time only)...")
        try:
            graph = obonet.read_obo(HPO_OBO_URL)
        except Exception as e:
            logger.error(f"❌ HPO download failed: {e}")
            logger.info("💡 Using minimal fallback HPO map...")
            self._load_fallback()
            return self.hpo_map

        # Build maps
        for node_id, data in graph.nodes(data=True):
            if not node_id.startswith("HP:"):
                continue

            name = data.get("name", "")
            synonyms = []
            for syn in data.get("synonym", []):
                # Extract text between quotes
                if '"' in syn:
                    syn_text = syn.split('"')[1]
                    synonyms.append(syn_text.lower())

            definition = data.get("def", "")
            if '"' in definition:
                definition = definition.split('"')[1]

            self.hpo_map[node_id] = {
                "name": name,
                "name_lower": name.lower(),
                "synonyms": synonyms,
                "definition": definition
            }

            # Build reverse index
            if name:
                self.symptom_index[name.lower()] = node_id
            for syn in synonyms:
                self.symptom_index[syn] = node_id

        # Save to cache
        os.makedirs(os.path.dirname(cache_file), exist_ok=True)
        with open(cache_file, "w", encoding="utf-8") as f:
            json.dump({
                "hpo_map": self.hpo_map,
                "symptom_index": self.symptom_index
            }, f, indent=2)

        logger.info(
            f"✅ HPO built: {len(self.hpo_map)} terms, "
            f"{len(self.symptom_index)} symptom mappings"
        )
        self._loaded = True
        return self.hpo_map

    def map_symptom_to_hpo(self, symptom_text: str) -> str | None:
        """Map a symptom string to HPO code"""
        if not self._loaded:
            self.load()
        return self.symptom_index.get(symptom_text.lower().strip())

    def get_term_name(self, hpo_id: str) -> str:
        """Get human-readable name for HPO ID"""
        term = self.hpo_map.get(hpo_id, {})
        return term.get("name", hpo_id)

    def _load_fallback(self):
        """Minimal fallback HPO map for offline use"""
        self.hpo_map = {
            "HP:0002240": {"name": "Hepatomegaly", "name_lower": "hepatomegaly", "synonyms": ["enlarged liver"], "definition": ""},
            "HP:0001744": {"name": "Splenomegaly", "name_lower": "splenomegaly", "synonyms": ["enlarged spleen"], "definition": ""},
            "HP:0002653": {"name": "Bone pain", "name_lower": "bone pain", "synonyms": ["skeletal pain"], "definition": ""},
            "HP:0001873": {"name": "Thrombocytopenia", "name_lower": "thrombocytopenia", "synonyms": ["low platelets"], "definition": ""},
            "HP:0001903": {"name": "Anemia", "name_lower": "anemia", "synonyms": ["anaemia", "low hemoglobin"], "definition": ""},
            "HP:0001250": {"name": "Seizures", "name_lower": "seizures", "synonyms": ["epilepsy", "convulsions"], "definition": ""},
            "HP:0001945": {"name": "Fever", "name_lower": "fever", "synonyms": ["pyrexia", "high temperature"], "definition": ""},
            "HP:0012378": {"name": "Fatigue", "name_lower": "fatigue", "synonyms": ["tiredness", "exhaustion"], "definition": ""},
            "HP:0001510": {"name": "Growth retardation", "name_lower": "growth retardation", "synonyms": ["short stature", "growth delay"], "definition": ""},
            "HP:0000726": {"name": "Dementia", "name_lower": "dementia", "synonyms": ["cognitive decline"], "definition": ""},
            "HP:0001332": {"name": "Dystonia", "name_lower": "dystonia", "synonyms": ["muscle dystonia"], "definition": ""},
            "HP:0002015": {"name": "Dysphagia", "name_lower": "dysphagia", "synonyms": ["difficulty swallowing"], "definition": ""},
            "HP:0000822": {"name": "Hypertension", "name_lower": "hypertension", "synonyms": ["high blood pressure"], "definition": ""},
            "HP:0001699": {"name": "Sudden death", "name_lower": "sudden death", "synonyms": [], "definition": ""},
            "HP:0002027": {"name": "Abdominal pain", "name_lower": "abdominal pain", "synonyms": ["stomach pain", "belly pain"], "definition": ""},
        }
        for hpo_id, data in self.hpo_map.items():
            self.symptom_index[data["name_lower"]] = hpo_id
            for syn in data["synonyms"]:
                self.symptom_index[syn.lower()] = hpo_id
        self._loaded = True
        logger.info(f"✅ Fallback HPO loaded: {len(self.hpo_map)} terms")


# Global singleton
hpo_loader = HPOLoader()
import ollama
import json
import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)


class BaseAgent:
    def __init__(self, name: str, specialty: str, weight: float = 1.0, system_prompt: str = None):
        self.name          = name
        self.specialty     = specialty
        self.weight        = weight
        self.model         = "llama3"
        self._system_prompt_override = system_prompt

    def analyze(
        self,
        patient_features: dict,
        rag_results: list,
        previous_rounds: Optional[list] = None
    ) -> dict:
        prompt = self._build_prompt(patient_features, rag_results, previous_rounds)
        sys_prompt = self._system_prompt_override or self._system_prompt()
        try:
            response = ollama.chat(
                model=self.model,
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user",   "content": prompt},
                ],
                options={
                    "temperature":    0.1,
                    "num_predict":    300,
                    "top_p":          0.9,
                    "repeat_penalty": 1.1,
                }
            )
            raw = response["message"]["content"]
            return self._parse_response(raw)
        except Exception as e:
            logger.error(f"{self.name} error: {e}")
            return self._fallback()

    def _system_prompt(self) -> str:
        return f"""You are a {self.specialty} specialist in rare diseases.
Analyze symptoms and respond in JSON ONLY. No extra text.
JSON format:
{{
  "top3_diseases": [
    {{"disease": "Disease Name", "confidence": 0.95, "orpha_code": "ORPHA:355"}},
    {{"disease": "Disease Name", "confidence": 0.70, "orpha_code": "ORPHA:XXX"}},
    {{"disease": "Disease Name", "confidence": 0.40, "orpha_code": "ORPHA:XXX"}}
  ],
  "overall_confidence": 0.85,
  "specialist_notes": {{"key_finding": "brief note"}}
}}"""

    def _build_prompt(self, features, rag_results, previous_rounds) -> str:
        symptoms = features.get("confirmed_symptoms", [])
        symptom_names = [
            s.get("name", s) if isinstance(s, dict) else s
            for s in symptoms[:10]
        ]
        negated = [
            s.get("name", s) if isinstance(s, dict) else s
            for s in features.get("negated_symptoms", [])[:5]
        ]
        onset    = features.get("onset_age", "unknown")
        fam_hist = features.get("family_history", {})

        prompt = f"""SYMPTOMS: {', '.join(symptom_names) or 'none'}
NEGATED: {', '.join(negated) or 'none'}
ONSET: {onset}
FAMILY HISTORY: {fam_hist.get('has_family_history', False)}
"""
        if rag_results:
            top = rag_results[:2]
            prompt += f"RELEVANT: {', '.join([r.get('disease','') for r in top])}\n"

        if previous_rounds:
            last = previous_rounds[-1]
            opinions = []
            for agent, result in list(last.items())[:3]:
                top = result.get("top3_diseases", [{}])[0].get("disease", "?")
                opinions.append(f"{agent}:{top}")
            prompt += f"OTHER AGENTS: {', '.join(opinions)}\n"

        prompt += "\nRespond JSON only:"
        return prompt

    def _parse_response(self, raw: str) -> dict:
        try:
            return json.loads(raw)
        except Exception:
            pass
        try:
            match = re.search(r'\{.*\}', raw, re.DOTALL)
            if match:
                return json.loads(match.group())
        except Exception:
            pass
        return self._fallback()

    def _fallback(self) -> dict:
        return {
            "agent": self.name,
            "top3_diseases": [
                {"disease": "Gaucher Disease Type 1", "confidence": 0.5, "orpha_code": "ORPHA:355"},
                {"disease": "Fabry Disease",           "confidence": 0.3, "orpha_code": "ORPHA:324"},
                {"disease": "Niemann-Pick Disease",    "confidence": 0.2, "orpha_code": "ORPHA:77292"},
            ],
            "overall_confidence": 0.5,
            "specialist_notes": {"note": "fallback response"},
        }

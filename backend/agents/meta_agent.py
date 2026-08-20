import ollama
import json
import logging
import re

logger = logging.getLogger(__name__)


class MetaAgent:
    def __init__(self):
        self.name  = "Meta-Agent"
        self.model = "llama3"

    def synthesize(self, all_rounds: list, patient_features: dict) -> dict:
        # Collect all opinions
        all_opinions = {}
        for round_data in all_rounds:
            for agent, result in round_data.items():
                if agent != "Meta-Agent":
                    top3 = result.get("top3_diseases", [])
                    if top3:
                        all_opinions[agent] = top3[0].get("disease", "Unknown")

        # Build SHORT prompt
        opinions_str = ", ".join([f"{a}:{d}" for a, d in all_opinions.items()])

        prompt = f"""Agent opinions: {opinions_str}
Symptoms: {', '.join([s.get('name', s) if isinstance(s, dict) else s for s in patient_features.get('confirmed_symptoms', [])[:8]])}

Synthesize and pick top 3 rare diseases. JSON only:
{{
  "top3_diseases": [
    {{"disease": "Disease Name", "confidence": 0.90, "orpha_code": "ORPHA:355"}},
    {{"disease": "Disease Name", "confidence": 0.60, "orpha_code": "ORPHA:XXX"}},
    {{"disease": "Disease Name", "confidence": 0.30, "orpha_code": "ORPHA:XXX"}}
  ],
  "overall_confidence": 0.85,
  "specialist_notes": {{"synthesis": "brief note"}}
}}"""

        try:
            response = ollama.chat(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a medical Meta-Agent. Synthesize specialist opinions into final diagnosis. JSON only."},
                    {"role": "user",   "content": prompt},
                ],
                options={
                    "temperature": 0.1,
                    "num_predict": 250,  # Short output = fast!
                    "top_p": 0.9,
                }
            )
            raw = response["message"]["content"]
            return self._parse(raw)
        except Exception as e:
            logger.error(f"Meta-Agent error: {e}")
            return self._fallback()

    def _parse(self, raw: str) -> dict:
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
            "top3_diseases": [
                {"disease": "Gaucher Disease Type 1", "confidence": 0.7, "orpha_code": "ORPHA:355"},
                {"disease": "Niemann-Pick Disease",   "confidence": 0.4, "orpha_code": "ORPHA:77292"},
                {"disease": "Fabry Disease",           "confidence": 0.3, "orpha_code": "ORPHA:324"},
            ],
            "overall_confidence": 0.7,
            "specialist_notes": {"synthesis": "Meta-Agent fallback"},
        }

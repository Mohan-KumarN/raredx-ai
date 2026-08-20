import logging
import time
from typing import Optional
from agents.gp_agent import GPAgent
from agents.neurologist_agent import NeurologistAgent
from agents.geneticist_agent import GeneticistAgent
from agents.radiologist_agent import RadiologistAgent
from agents.immunologist_agent import ImmunologistAgent
from agents.meta_agent import MetaAgent
from fusion.decision_fusion import DecisionFusionEngine

logger = logging.getLogger(__name__)


class DiscussionEngine:
    def __init__(self):
        self.agents = {
            "GP":           GPAgent(),
            "Neurologist":  NeurologistAgent(),
            "Geneticist":   GeneticistAgent(),
            "Radiologist":  RadiologistAgent(),
            "Immunologist": ImmunologistAgent(),
        }
        self.meta_agent    = MetaAgent()
        self.fusion_engine = DecisionFusionEngine()
        logger.info("Discussion Engine initialized with 5 agents")

    def run_discussion(
        self,
        patient_features: dict,
        rag_results: list,
        case_id: Optional[str] = None
    ) -> dict:
        start_time = time.time()
        all_rounds = []

        symptoms = patient_features.get("confirmed_symptoms", [])
        sym_names = [s.get("name", s) if isinstance(s, dict) else s for s in symptoms]
        logger.info(f"Starting discussion — {len(sym_names)} symptoms: {sym_names[:5]}")

        # ── ROUND 1 — Independent Analysis ──────────────────
        logger.info("Round 1: Independent analysis")
        round1 = {}
        for name, agent in self.agents.items():
            try:
                t0 = time.time()
                result = agent.analyze(patient_features, rag_results)
                elapsed = round(time.time() - t0, 1)
                round1[name] = result
                top1 = result.get("top3_diseases", [{}])[0].get("disease", "Unknown")
                logger.info(f"  {name}: {top1} ({elapsed}s)")
            except Exception as e:
                logger.error(f"  {name} failed: {e}")
                round1[name] = self._fallback_output(name)

        all_rounds.append(round1)

        # Check consensus
        consensus1 = self._check_consensus(round1)
        logger.info(f"Round 1 consensus: {consensus1['agreement_score']:.0%} on '{consensus1['top_disease']}'")

        # Always do Round 2 for better accuracy
        logger.info("Round 2: Cross-agent review")
        round2 = {}
        for name, agent in self.agents.items():
            try:
                t0 = time.time()
                result = agent.analyze(patient_features, rag_results, previous_rounds=[round1])
                elapsed = round(time.time() - t0, 1)
                round2[name] = result
                top1 = result.get("top3_diseases", [{}])[0].get("disease", "Unknown")
                logger.info(f"  {name}: {top1} ({elapsed}s)")
            except Exception as e:
                logger.error(f"  {name} failed: {e}")
                round2[name] = round1.get(name, self._fallback_output(name))

        all_rounds.append(round2)

        consensus2 = self._check_consensus(round2)
        logger.info(f"Round 2 consensus: {consensus2['agreement_score']:.0%}")

        # Meta-Agent if consensus still low
        meta_used = False
        if consensus2["agreement_score"] < 0.60:
            logger.info("Low consensus — Meta-Agent activating...")
            try:
                t0 = time.time()
                meta_result = self.meta_agent.synthesize(all_rounds, patient_features)
                elapsed = round(time.time() - t0, 1)
                all_rounds.append({"Meta-Agent": meta_result})
                meta_used = True
                logger.info(f"  Meta-Agent done ({elapsed}s)")
            except Exception as e:
                logger.error(f"Meta-Agent failed: {e}")
        else:
            logger.info("Good consensus — Meta-Agent not needed")

        return self._finalize(all_rounds, patient_features, start_time, 2, consensus2["agreement_score"] >= 0.60, meta_used)

    def _check_consensus(self, round_results: dict) -> dict:
        from collections import Counter
        all_top1 = []
        for name, result in round_results.items():
            diseases = result.get("top3_diseases", [])
            if diseases:
                all_top1.append(diseases[0].get("disease", "").lower().strip())

        if not all_top1:
            return {"agreement_score": 0.0, "top_disease": "Unknown"}

        counts = Counter(all_top1)
        top_disease, top_count = counts.most_common(1)[0]
        agreement = top_count / len(all_top1)

        return {
            "agreement_score": agreement,
            "top_disease":     top_disease,
            "vote_counts":     dict(counts),
        }

    def _finalize(self, all_rounds, patient_features, start_time, rounds_done, consensus_reached, meta_used):
        try:
            fusion_result = self.fusion_engine.fuse(all_rounds, patient_features)
        except Exception as e:
            logger.error(f"Fusion failed: {e}")
            fusion_result = self.fusion_engine._generic_fallback()

        elapsed = round(time.time() - start_time, 1)
        logger.info(f"Discussion complete in {elapsed}s — {rounds_done} rounds")

        top5 = fusion_result.get("top5", [])
        if top5:
            logger.info(f"Top: {top5[0].get('disease')} ({top5[0].get('confidence', 0):.0%})")

        return {
            "rounds_completed":  rounds_done,
            "consensus_reached": consensus_reached,
            "meta_agent_used":   meta_used,
            "all_rounds":        all_rounds,
            "fusion_result":     fusion_result,
            "processing_time":   elapsed,
        }

    def _fallback_output(self, agent_name: str) -> dict:
        return {
            "agent": agent_name,
            "top3_diseases": [
                {"disease": "Gaucher Disease Type 1", "confidence": 0.3, "orpha_code": "ORPHA:355"},
                {"disease": "Fabry Disease",           "confidence": 0.2, "orpha_code": "ORPHA:324"},
                {"disease": "Niemann-Pick Disease",   "confidence": 0.1, "orpha_code": "ORPHA:77292"},
            ],
            "overall_confidence": 0.3,
            "specialist_notes": {"error": f"{agent_name} failed"},
        }

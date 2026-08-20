import re
import logging

logger = logging.getLogger(__name__)

# Negation trigger words
NEGATION_TRIGGERS = [
    "no", "not", "without", "denies", "denied",
    "absence of", "absent", "negative for",
    "rules out", "ruled out", "never", "none",
    "no evidence of", "no history of", "free of",
    "unremarkable for", "lack of", "lacking"
]

# Words that cancel negation
NEGATION_TERMINATORS = [
    "but", "however", "although", "except",
    "still", "yet", "though", "despite"
]


class NegationDetector:
    """Detects whether a symptom mention is negated"""

    def __init__(self, window_size: int = 6):
        self.window_size = window_size  # Words to look back

    def is_negated(self, symptom_text: str,
                   full_sentence: str) -> bool:
        """
        Check if symptom is negated in the sentence.
        Example: "no fever" → fever is negated
        """
        sentence_lower = full_sentence.lower()
        symptom_lower = symptom_text.lower()

        # Find symptom position
        symptom_pos = sentence_lower.find(symptom_lower)
        if symptom_pos == -1:
            return False

        # Get window of words BEFORE symptom
        before_text = sentence_lower[:symptom_pos]
        words_before = before_text.split()[-self.window_size:]
        window_text = " ".join(words_before)

        # Check for negation terminators first
        for terminator in NEGATION_TERMINATORS:
            if terminator in window_text:
                return False

        # Check for negation triggers
        for trigger in NEGATION_TRIGGERS:
            if trigger in window_text:
                logger.debug(
                    f"Negation found: '{trigger}' before '{symptom_text}'"
                )
                return True

        return False

    def split_negated_symptoms(
        self,
        symptoms: list[dict],
        clinical_text: str
    ) -> tuple[list[dict], list[dict]]:
        """
        Split symptoms into confirmed and negated lists.
        Returns: (confirmed_symptoms, negated_symptoms)
        """
        confirmed = []
        negated = []

        for symptom in symptoms:
            # Find the sentence containing this symptom
            sentence = self._find_sentence(
                symptom["text"], clinical_text
            )

            if self.is_negated(symptom["text"], sentence):
                negated.append({**symptom, "negated": True})
            else:
                confirmed.append({**symptom, "negated": False})

        return confirmed, negated

    def _find_sentence(self, symptom_text: str,
                        full_text: str) -> str:
        """Find the sentence containing the symptom"""
        sentences = re.split(r'[.!?;]', full_text)
        for sentence in sentences:
            if symptom_text.lower() in sentence.lower():
                return sentence
        return full_text  # fallback: use full text


# Global singleton
negation_detector = NegationDetector()
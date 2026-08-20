import re
import logging

logger = logging.getLogger(__name__)


class TemporalParser:
    """Extracts timing information from clinical text"""

    # Age of onset patterns
    ONSET_PATTERNS = [
        (r'\bneonatal\b|\bnewborn\b|\bbirth\b', 'neonatal (0-1 month)'),
        (r'\binfan[ct]\w*\b|\b[1-9]\s*month', 'infancy (1-12 months)'),
        (r'\btoddler\b|\b[1-3]\s*year', 'toddler (1-3 years)'),
        (r'\bchildhood\b|\bchild\b|\b[4-9]\s*year|\bschool.age\b',
         'childhood (4-12 years)'),
        (r'\badolescen\w*\b|\bteen\w*\b|\b1[0-9]\s*year',
         'adolescence (13-18 years)'),
        (r'\byoung adult\b|\b2[0-9]\s*year', 'young adult (20-30 years)'),
        (r'\badult\b|\b[3-5][0-9]\s*year', 'adulthood (30-50 years)'),
        (r'\belderly\b|\bold age\b|\b[6-9][0-9]\s*year',
         'elderly (60+ years)'),
    ]

    # Progression patterns
    PROGRESSION_PATTERNS = [
        (r'\brapidly progressive\b|\brapid progression\b',
         'rapidly progressive'),
        (r'\bslowly progressive\b|\bslow progression\b|\binsidious\b',
         'slowly progressive'),
        (r'\bstable\b|\bunchanged\b', 'stable/non-progressive'),
        (r'\bepisodic\b|\bintermittent\b|\brelapsing\b',
         'episodic/relapsing'),
        (r'\bacute\b|\bsudden onset\b|\babrupt\b', 'acute onset'),
        (r'\bchronic\b|\blong.standing\b|\blifelong\b', 'chronic'),
    ]

    # Duration patterns
    DURATION_PATTERNS = [
        r'(\d+)\s*(day|days|week|weeks|month|months|year|years)',
        r'(several|few|many)\s*(day|week|month|year)s?',
        r'(since\s+(?:birth|childhood|infancy))',
    ]

    def extract_onset(self, text: str) -> str:
        """Extract age of symptom onset"""
        text_lower = text.lower()
        for pattern, label in self.ONSET_PATTERNS:
            if re.search(pattern, text_lower):
                return label
        return "unknown onset age"

    def extract_progression(self, text: str) -> str:
        """Extract how symptoms progressed over time"""
        text_lower = text.lower()
        for pattern, label in self.PROGRESSION_PATTERNS:
            if re.search(pattern, text_lower):
                return label
        return "progression not specified"

    def extract_duration(self, text: str) -> str:
        """Extract how long symptoms have been present"""
        text_lower = text.lower()
        for pattern in self.DURATION_PATTERNS:
            match = re.search(pattern, text_lower)
            if match:
                return match.group(0)
        return "duration not specified"

    def extract_family_history(self, text: str) -> dict:
        """Extract family history information"""
        text_lower = text.lower()

        family_affected = []
        family_words = {
            "sibling": ["sibling", "brother", "sister"],
            "parent": ["parent", "father", "mother"],
            "grandparent": ["grandparent", "grandfather", "grandmother"],
            "cousin": ["cousin"],
            "uncle_aunt": ["uncle", "aunt"],
        }

        for relation, keywords in family_words.items():
            for keyword in keywords:
                if keyword in text_lower:
                    # Check it's in context of being affected
                    pattern = rf'\b{keyword}\b.{{0,30}}(affected|diagnosed|similar|same)'
                    if re.search(pattern, text_lower):
                        family_affected.append(relation)
                        break

        consanguinity = bool(re.search(
            r'\bconsanguinit\w*\b|\brelated parents\b|\bfirst cousin\b',
            text_lower
        ))

        no_family_history = bool(re.search(
            r'\bno family history\b|\bno known family\b|\bfirst case\b',
            text_lower
        ))

        return {
            "affected_members": family_affected,
            "consanguinity": consanguinity,
            "no_family_history": no_family_history,
            "has_family_history": len(family_affected) > 0
        }

    def extract_all(self, text: str) -> dict:
        """Extract all temporal and family info at once"""
        return {
            "onset_age": self.extract_onset(text),
            "progression": self.extract_progression(text),
            "duration": self.extract_duration(text),
            "family_history": self.extract_family_history(text)
        }


# Global singleton
temporal_parser = TemporalParser()
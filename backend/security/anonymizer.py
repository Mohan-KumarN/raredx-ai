import re
import hashlib
import logging

logger = logging.getLogger(__name__)

# Common name patterns to remove
NAME_PATTERNS = [
    r'\b[A-Z][a-z]+ [A-Z][a-z]+\b',      # Full names like "John Smith"
    r'\bMr\.?\s+[A-Z][a-z]+\b',           # Mr. Smith
    r'\bMrs\.?\s+[A-Z][a-z]+\b',          # Mrs. Smith
    r'\bDr\.?\s+[A-Z][a-z]+\b',           # Dr. Smith
    r'\bMs\.?\s+[A-Z][a-z]+\b',           # Ms. Smith
]

# Contact info patterns
PHONE_PATTERN = r'\b[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}\b'
EMAIL_PATTERN = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
SSN_PATTERN = r'\b\d{3}-\d{2}-\d{4}\b'
ADDRESS_PATTERN = r'\b\d+\s+[A-Z][a-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd)\b'

# Date patterns → convert to age ranges
DATE_PATTERNS = [
    r'\b(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])/(\d{4})\b',  # MM/DD/YYYY
    r'\b(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b',  # YYYY-MM-DD
    r'\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b',
]


class PatientAnonymizer:
    """Removes all PII from clinical text before processing"""

    def anonymize(self, text: str) -> str:
        """Full anonymization pipeline"""
        if not text:
            return text

        result = text

        # Remove names
        for pattern in NAME_PATTERNS:
            result = re.sub(pattern, '[PATIENT]', result)

        # Remove phone numbers
        result = re.sub(PHONE_PATTERN, '[PHONE]', result)

        # Remove emails
        result = re.sub(EMAIL_PATTERN, '[EMAIL]', result)

        # Remove SSN
        result = re.sub(SSN_PATTERN, '[SSN]', result)

        # Remove addresses
        result = re.sub(ADDRESS_PATTERN, '[ADDRESS]', result, flags=re.IGNORECASE)

        # Remove dates → keep only year for age context
        for pattern in DATE_PATTERNS:
            result = re.sub(pattern, '[DATE]', result, flags=re.IGNORECASE)

        # Remove MRN (Medical Record Numbers)
        result = re.sub(r'\bMRN:?\s*\d+\b', '[MRN]', result, flags=re.IGNORECASE)
        result = re.sub(r'\bPatient ID:?\s*\w+\b', '[PATIENT_ID]', result, flags=re.IGNORECASE)

        logger.debug("✅ Text anonymized successfully")
        return result

    def generate_anon_id(self, raw_identifier: str) -> str:
        """
        Generate anonymous patient ID from real identifier.
        One-way hash — cannot be reversed.
        """
        return hashlib.sha256(
            raw_identifier.encode('utf-8')
        ).hexdigest()[:16].upper()

    def anonymize_age(self, exact_age: int) -> str:
        """Convert exact age to age range for privacy"""
        if exact_age < 1:
            return "0-1"
        elif exact_age <= 5:
            return "1-5"
        elif exact_age <= 12:
            return "6-12"
        elif exact_age <= 18:
            return "13-18"
        elif exact_age <= 30:
            return "19-30"
        elif exact_age <= 45:
            return "31-45"
        elif exact_age <= 60:
            return "46-60"
        elif exact_age <= 75:
            return "61-75"
        else:
            return "75+"


# Global singleton
anonymizer = PatientAnonymizer()
from enum import Enum
from typing import Dict, List, Set

class CanonicalField(Enum):
    FULL_NAME = "FULL_NAME"
    FIRST_NAME = "FIRST_NAME"
    LAST_NAME = "LAST_NAME"
    EMAIL = "EMAIL"
    PHONE = "PHONE"
    DOB = "DOB"
    ADDRESS = "ADDRESS"
    PASSPORT = "PASSPORT"
    PAN = "PAN"
    AADHAAR = "AADHAAR"
    OTHER = "OTHER"

# Synonym mapping for each canonical field
CANONICAL_SYNONYMS: Dict[CanonicalField, Set[str]] = {
    CanonicalField.FULL_NAME: {
        "full name", "complete name", "fullname", "name", "full_name",
        "full name", "complete name", "fullname", "name", "full_name"
    },
    CanonicalField.FIRST_NAME: {
        "first name", "firstname", "given name", "forename", "first_name",
        "first name", "firstname", "given name", "forename", "first_name"
    },
    CanonicalField.LAST_NAME: {
        "last name", "lastname", "surname", "family name", "last_name",
        "last name", "lastname", "surname", "family name", "last_name"
    },
    CanonicalField.EMAIL: {
        "email", "email address", "e-mail", "e-mail address", "emailaddress",
        "email", "email address", "e-mail", "e-mail address", "emailaddress"
    },
    CanonicalField.PHONE: {
        "phone", "phone number", "telephone", "telephone number", "mobile",
        "mobile number", "cell", "cell phone", "cellphone", "contact number",
        "phone", "phone number", "telephone", "telephone number", "mobile",
        "mobile number", "cell", "cell phone", "cellphone", "contact number"
    },
    CanonicalField.DOB: {
        "date of birth", "birth date", "birthday", "dob", "date of birth",
        "birth date", "birthday", "dob", "date of birth", "birth date"
    },
    CanonicalField.ADDRESS: {
        "address", "home address", "residential address", "street address",
        "mailing address", "permanent address", "address", "home address",
        "residential address", "street address", "mailing address", "permanent address"
    },
    CanonicalField.PASSPORT: {
        "passport", "passport number", "passport no", "passport id",
        "passport", "passport number", "passport no", "passport id"
    },
    CanonicalField.PAN: {
        "pan", "pan number", "pan card", "permanent account number",
        "pan", "pan number", "pan card", "permanent account number"
    },
    CanonicalField.AADHAAR: {
        "aadhaar", "aadhaar number", "aadhar", "aadhar number", "uid",
        "unique identification number", "aadhaar", "aadhaar number", "aadhar",
        "aadhar number", "uid", "unique identification number"
    },
    CanonicalField.OTHER: set()
}

def get_canonical_for_label(label: str) -> CanonicalField:
    """
    Get the canonical field for a given label.
    Returns CanonicalField.OTHER if no match found.
    """
    label_lower = label.lower().strip()
    
    for canonical, synonyms in CANONICAL_SYNONYMS.items():
        if label_lower in synonyms:
            return canonical
    
    return CanonicalField.OTHER

def get_synonyms_for_canonical(canonical: CanonicalField) -> Set[str]:
    """
    Get all synonyms for a canonical field.
    """
    return CANONICAL_SYNONYMS.get(canonical, set())

def get_all_canonical_labels() -> List[str]:
    """
    Get all canonical field names as strings.
    """
    return [field.value for field in CanonicalField]

def is_canonical_field(label: str) -> bool:
    """
    Check if a label maps to a specific canonical field (not OTHER).
    """
    return get_canonical_for_label(label) != CanonicalField.OTHER

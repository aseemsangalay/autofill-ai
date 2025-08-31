import logging
from typing import List, Dict
from .kb import get_kb
from .canonical import CanonicalField

logger = logging.getLogger(__name__)

def get_seed_data() -> List[Dict]:
    """Get demo profile data for seeding the knowledge base."""
    return [
        {
            "label": "Full Name",
            "value": "[Enter Your Full Name]",
            "canonical": CanonicalField.FULL_NAME.value
        },
        {
            "label": "First Name",
            "value": "[Enter Your First Name]",
            "canonical": CanonicalField.FIRST_NAME.value
        },
        {
            "label": "Last Name",
            "value": "[Enter Your Last Name]",
            "canonical": CanonicalField.LAST_NAME.value
        },
        {
            "label": "Email Address",
            "value": "[Enter Your Email]",
            "canonical": CanonicalField.EMAIL.value
        },
        {
            "label": "Email",
            "value": "[Enter Your Email]",
            "canonical": CanonicalField.EMAIL.value
        },
        {
            "label": "E-mail",
            "value": "[Enter Your Email]",
            "canonical": CanonicalField.EMAIL.value
        },
        {
            "label": "Phone Number",
            "value": "[Enter Your Phone]",
            "canonical": CanonicalField.PHONE.value
        },
        {
            "label": "Mobile",
            "value": "[Enter Your Phone]",
            "canonical": CanonicalField.PHONE.value
        },
        {
            "label": "Telephone",
            "value": "[Enter Your Phone]",
            "canonical": CanonicalField.PHONE.value
        },
        {
            "label": "Date of Birth",
            "value": "[Enter Your DOB]",
            "canonical": CanonicalField.DOB.value
        },
        {
            "label": "DOB",
            "value": "[Enter Your DOB]",
            "canonical": CanonicalField.DOB.value
        },
        {
            "label": "Birth Date",
            "value": "[Enter Your DOB]",
            "canonical": CanonicalField.DOB.value
        },
        {
            "label": "Address",
            "value": "[Enter Your Address]",
            "canonical": CanonicalField.ADDRESS.value
        },
        {
            "label": "Home Address",
            "value": "[Enter Your Address]",
            "canonical": CanonicalField.ADDRESS.value
        },
        {
            "label": "Passport Number",
            "value": "[Enter Your Passport]",
            "canonical": CanonicalField.PASSPORT.value
        },
        {
            "label": "Passport",
            "value": "[Enter Your Passport]",
            "canonical": CanonicalField.PASSPORT.value
        },
        {
            "label": "PAN",
            "value": "[Enter Your PAN]",
            "canonical": CanonicalField.PAN.value
        },
        {
            "label": "PAN Number",
            "value": "[Enter Your PAN]",
            "canonical": CanonicalField.PAN.value
        },
        {
            "label": "Aadhaar",
            "value": "[Enter Your Aadhaar]",
            "canonical": CanonicalField.AADHAAR.value
        },
        {
            "label": "Aadhaar Number",
            "value": "[Enter Your Aadhaar]",
            "canonical": CanonicalField.AADHAAR.value
        }
    ]

def seed_knowledge_base() -> int:
    """
    Seed the knowledge base with demo profile data.
    Returns the number of fields seeded.
    """
    try:
        kb = get_kb()
        
        # Check if knowledge base is empty
        stats = kb.get_collection_stats()
        if stats["total_entries"] > 0:
            logger.info("Knowledge base already contains data, skipping seed")
            return 0
        
        # Get seed data
        seed_fields = get_seed_data()
        
        # Upsert seed data
        count = kb.upsert_fields(seed_fields, learned=False)
        
        logger.info(f"Successfully seeded knowledge base with {count} fields")
        return count
        
    except Exception as e:
        logger.error(f"Error seeding knowledge base: {e}")
        raise

def clear_and_seed_knowledge_base() -> int:
    """
    Clear the knowledge base and seed it with demo data.
    Returns the number of fields seeded.
    """
    try:
        kb = get_kb()
        
        # Clear existing data
        kb.clear_collection()
        
        # Seed with demo data
        return seed_knowledge_base()
        
    except Exception as e:
        logger.error(f"Error clearing and seeding knowledge base: {e}")
        raise

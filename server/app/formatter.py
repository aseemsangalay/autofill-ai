import re
import phonenumbers
from datetime import datetime
from typing import Optional
from .canonical import CanonicalField

class Formatter:
    """Deterministic formatters for different field types."""
    
    @staticmethod
    def format_email(value: str) -> str:
        """Format email: lowercase and trim."""
        return value.lower().strip()
    
    @staticmethod
    def format_phone(value: str, label: str = "") -> str:
        """
        Format phone number to E.164 or national format.
        If label suggests local/national, allow national output.
        """
        value = value.strip()
        
        # Check if label suggests national format
        is_national = any(word in label.lower() for word in ["local", "national", "mobile"])
        
        try:
            # Try to parse the phone number
            if value.startswith('+'):
                # Already in international format
                parsed = phonenumbers.parse(value)
            else:
                # Assume it's a national number, try common regions
                regions = ['IN', 'US', 'GB', 'CA', 'AU']  # Common regions
                parsed = None
                
                for region in regions:
                    try:
                        parsed = phonenumbers.parse(value, region)
                        if phonenumbers.is_valid_number(parsed):
                            break
                    except:
                        continue
                
                if not parsed:
                    # If parsing fails, return as-is
                    return value
            
            if phonenumbers.is_valid_number(parsed):
                if is_national:
                    # Return national format
                    return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.NATIONAL)
                else:
                    # Return E.164 format
                    return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
            else:
                return value
        except Exception:
            return value
    
    @staticmethod
    def format_date(value: str, label: str = "") -> str:
        """
        Format date to ISO YYYY-MM-DD.
        Handle DD/MM/YYYY or MM/DD/YYYY based on label hints.
        """
        value = value.strip()
        
        # Check for label hints about date format
        label_lower = label.lower()
        is_dd_mm = any(word in label_lower for word in ["dd/mm", "day/month", "european"])
        is_mm_dd = any(word in label_lower for word in ["mm/dd", "month/day", "american"])
        
        # Common date patterns
        patterns = [
            # ISO format (YYYY-MM-DD)
            (r'^\d{4}-\d{2}-\d{2}$', '%Y-%m-%d'),
            # DD/MM/YYYY
            (r'^\d{2}/\d{2}/\d{4}$', '%d/%m/%Y'),
            # MM/DD/YYYY
            (r'^\d{2}/\d{2}/\d{4}$', '%m/%d/%Y'),
            # DD-MM-YYYY
            (r'^\d{2}-\d{2}-\d{4}$', '%d-%m-%Y'),
            # MM-DD-YYYY
            (r'^\d{2}-\d{2}-\d{4}$', '%m-%d-%Y'),
        ]
        
        for pattern, fmt in patterns:
            if re.match(pattern, value):
                try:
                    # For ambiguous formats, use label hints
                    if pattern == r'^\d{2}/\d{2}/\d{4}$':
                        if is_dd_mm:
                            fmt = '%d/%m/%Y'
                        elif is_mm_dd:
                            fmt = '%m/%d/%Y'
                        else:
                            # Default to DD/MM/YYYY for international format
                            fmt = '%d/%m/%Y'
                    elif pattern == r'^\d{2}-\d{2}-\d{4}$':
                        if is_dd_mm:
                            fmt = '%d-%m-%Y'
                        elif is_mm_dd:
                            fmt = '%m-%d-%Y'
                        else:
                            # Default to DD-MM-YYYY for international format
                            fmt = '%d-%m-%Y'
                    
                    parsed_date = datetime.strptime(value, fmt)
                    return parsed_date.strftime('%Y-%m-%d')
                except ValueError:
                    continue
        
        # If no pattern matches, return as-is
        return value
    
    @staticmethod
    def format_passport(value: str) -> str:
        """Format passport: uppercase and validate."""
        formatted = value.upper().strip()
        
        # Basic passport validation (alphanumeric, 6-9 characters)
        if re.match(r'^[A-Z0-9]{6,9}$', formatted):
            return formatted
        else:
            # Return formatted but with lower confidence
            return formatted
    
    @staticmethod
    def format_pan(value: str) -> str:
        """Format PAN: uppercase and validate."""
        formatted = value.upper().strip()
        
        # PAN format: 5 letters + 4 digits + 1 letter
        if re.match(r'^[A-Z]{5}[0-9]{4}[A-Z]$', formatted):
            return formatted
        else:
            # Return formatted but with lower confidence
            return formatted
    
    @staticmethod
    def format_aadhaar(value: str) -> str:
        """Format Aadhaar: digits only and validate."""
        # Remove all non-digits
        formatted = re.sub(r'[^0-9]', '', value)
        
        # Aadhaar should be 12 digits
        if len(formatted) == 12:
            return formatted
        else:
            # Return formatted but with lower confidence
            return formatted
    
    @staticmethod
    def format_name(value: str) -> str:
        """Format name: title case."""
        return value.strip().title()
    
    @staticmethod
    def format_address(value: str) -> str:
        """Format address: title case and clean up."""
        return value.strip().title()
    
    @staticmethod
    def format_field(value: str, canonical: CanonicalField, label: str = "") -> tuple[str, float]:
        """
        Format a field value based on its canonical type.
        Returns (formatted_value, confidence_adjustment).
        """
        original_value = value
        
        try:
            if canonical == CanonicalField.EMAIL:
                formatted = Formatter.format_email(value)
            elif canonical == CanonicalField.PHONE:
                formatted = Formatter.format_phone(value, label)
            elif canonical == CanonicalField.DOB:
                formatted = Formatter.format_date(value, label)
            elif canonical == CanonicalField.PASSPORT:
                formatted = Formatter.format_passport(value)
            elif canonical == CanonicalField.PAN:
                formatted = Formatter.format_pan(value)
            elif canonical == CanonicalField.AADHAAR:
                formatted = Formatter.format_aadhaar(value)
            elif canonical in [CanonicalField.FULL_NAME, CanonicalField.FIRST_NAME, CanonicalField.LAST_NAME]:
                formatted = Formatter.format_name(value)
            elif canonical == CanonicalField.ADDRESS:
                formatted = Formatter.format_address(value)
            else:
                formatted = value.strip()
            
            # Calculate confidence adjustment based on validation
            confidence_adjustment = 1.0
            
            if canonical == CanonicalField.PASSPORT:
                if not re.match(r'^[A-Z0-9]{6,9}$', formatted):
                    confidence_adjustment = 0.4
            elif canonical == CanonicalField.PAN:
                if not re.match(r'^[A-Z]{5}[0-9]{4}[A-Z]$', formatted):
                    confidence_adjustment = 0.4
            elif canonical == CanonicalField.AADHAAR:
                if len(re.sub(r'[^0-9]', '', formatted)) != 12:
                    confidence_adjustment = 0.4
            elif canonical == CanonicalField.EMAIL:
                # Basic email validation
                if not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', formatted):
                    confidence_adjustment = 0.6
            
            return formatted, confidence_adjustment
            
        except Exception:
            # If formatting fails, return original value with lower confidence
            return original_value, 0.5

import json
import logging
from typing import Dict, List, Optional
from .config import config
from .canonical import get_all_canonical_labels

logger = logging.getLogger(__name__)

class LLMAdapter:
    """Provider-agnostic LLM adapter for OpenAI and Gemini."""
    
    def __init__(self):
        self.backend = config.LLM_BACKEND
        self.client = None
        self._initialize_client()
    
    def _initialize_client(self):
        """Initialize the LLM client based on backend configuration."""
        if self.backend == "openai":
            self._init_openai()
        elif self.backend == "gemini":
            self._init_gemini()
        elif self.backend == "none":
            logger.info("LLM backend disabled")
        else:
            raise ValueError(f"Unsupported LLM backend: {self.backend}")
    
    def _init_openai(self):
        """Initialize OpenAI client."""
        try:
            import openai
            if not config.OPENAI_API_KEY:
                raise ValueError("OPENAI_API_KEY not configured")
            
            self.client = openai.OpenAI(api_key=config.OPENAI_API_KEY)
            logger.info(f"OpenAI client initialized with model: {config.OPENAI_MODEL}")
            
        except ImportError:
            raise ImportError("openai package not installed")
        except Exception as e:
            logger.error(f"Failed to initialize OpenAI client: {e}")
            raise
    
    def _init_gemini(self):
        """Initialize Gemini client."""
        try:
            import google.generativeai as genai
            if not config.GEMINI_API_KEY:
                raise ValueError("GEMINI_API_KEY not configured")
            
            genai.configure(api_key=config.GEMINI_API_KEY)
            self.client = genai.GenerativeModel(config.GEMINI_MODEL)
            logger.info(f"Gemini client initialized with model: {config.GEMINI_MODEL}")
            
        except ImportError:
            raise ImportError("google-generativeai package not installed")
        except Exception as e:
            logger.error(f"Failed to initialize Gemini client: {e}")
            raise
    
    def map_labels_to_canonical(self, labels: List[str]) -> List[Dict]:
        """
        Map field labels to canonical field names using LLM.
        
        Args:
            labels: List of field labels to map
            
        Returns:
            List of mappings with label, canonical, and confidence
        """
        if self.backend == "none" or not self.client:
            logger.warning("LLM backend not available, returning empty mappings")
            return []
        
        try:
            if self.backend == "openai":
                return self._map_labels_openai(labels)
            elif self.backend == "gemini":
                return self._map_labels_gemini(labels)
            else:
                return []
                
        except Exception as e:
            logger.error(f"Error mapping labels to canonical: {e}")
            return []
    
    def _map_labels_openai(self, labels: List[str]) -> List[Dict]:
        """Map labels using OpenAI."""
        canonical_labels = get_all_canonical_labels()
        
        prompt = f"""
You are a field mapping assistant. Map the given field labels to canonical field names.

Available canonical fields: {', '.join(canonical_labels)}

Field labels to map: {', '.join(labels)}

Return a JSON object with the following structure:
{{
    "mappings": [
        {{
            "label": "original label",
            "canonical": "CANONICAL_FIELD_NAME",
            "confidence": 0.95
        }}
    ]
}}

Rules:
1. Only use the exact canonical field names provided
2. Confidence should be between 0.0 and 1.0
3. If unsure, use "OTHER" as canonical and low confidence
4. Consider synonyms and variations of field names
5. Never include any personal data or values in the response
"""

        try:
            response = self.client.chat.completions.create(
                model=config.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": "You are a helpful assistant that maps field labels to canonical names."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                temperature=0.1,
                max_tokens=1000
            )
            
            result = json.loads(response.choices[0].message.content)
            return result.get("mappings", [])
            
        except Exception as e:
            logger.error(f"OpenAI API error: {e}")
            return []
    
    def _map_labels_gemini(self, labels: List[str]) -> List[Dict]:
        """Map labels using Gemini."""
        canonical_labels = get_all_canonical_labels()
        
        prompt = f"""
You are a field mapping assistant. Map the given field labels to canonical field names.

Available canonical fields: {', '.join(canonical_labels)}

Field labels to map: {', '.join(labels)}

Return a JSON object with the following structure:
{{
    "mappings": [
        {{
            "label": "original label",
            "canonical": "CANONICAL_FIELD_NAME",
            "confidence": 0.95
        }}
    ]
}}

Rules:
1. Only use the exact canonical field names provided
2. Confidence should be between 0.0 and 1.0
3. If unsure, use "OTHER" as canonical and low confidence
4. Consider synonyms and variations of field names
5. Never include any personal data or values in the response
6. Respond with valid JSON only
"""

        try:
            response = self.client.generate_content(prompt)
            
            # Extract JSON from response
            content = response.text.strip()
            
            # Try to find JSON in the response
            if content.startswith('{') and content.endswith('}'):
                result = json.loads(content)
            else:
                # Try to extract JSON from markdown code blocks
                import re
                json_match = re.search(r'```json\s*(.*?)\s*```', content, re.DOTALL)
                if json_match:
                    result = json.loads(json_match.group(1))
                else:
                    # Try to find JSON object in the text
                    json_match = re.search(r'\{.*\}', content, re.DOTALL)
                    if json_match:
                        result = json.loads(json_match.group(0))
                    else:
                        logger.error(f"Could not extract JSON from Gemini response: {content}")
                        return []
            
            return result.get("mappings", [])
            
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            return []
    
    def is_available(self) -> bool:
        """Check if LLM backend is available."""
        return self.backend != "none" and self.client is not None

# Global LLM adapter instance
_llm_adapter = None

def get_llm_adapter() -> LLMAdapter:
    """Get the global LLM adapter instance."""
    global _llm_adapter
    if _llm_adapter is None:
        _llm_adapter = LLMAdapter()
    return _llm_adapter

import logging
from typing import List, Union
import numpy as np
from sentence_transformers import SentenceTransformer
from .config import config

logger = logging.getLogger(__name__)

class Embedder:
    """Wrapper for sentence-transformers with caching and batch processing."""
    
    def __init__(self, model_name: str = None):
        self.model_name = model_name or config.EMBED_MODEL
        self.model = None
        self._load_model()
    
    def _load_model(self):
        """Load the sentence-transformers model."""
        try:
            logger.info(f"Loading embedding model: {self.model_name}")
            self.model = SentenceTransformer(self.model_name)
            
            # Warm up the model with a test embedding
            test_text = "test"
            _ = self.model.encode(test_text)
            logger.info(f"Embedding model loaded and warmed up: {self.model_name}")
            
        except Exception as e:
            logger.error(f"Failed to load embedding model {self.model_name}: {e}")
            raise
    
    def encode(self, texts: Union[str, List[str]], batch_size: int = 32) -> np.ndarray:
        """
        Encode text(s) to embeddings.
        
        Args:
            texts: Single text string or list of text strings
            batch_size: Batch size for processing multiple texts
            
        Returns:
            numpy array of embeddings
        """
        if self.model is None:
            raise RuntimeError("Embedding model not loaded")
        
        try:
            if isinstance(texts, str):
                texts = [texts]
            
            # Use batch processing for multiple texts
            if len(texts) > 1:
                embeddings = self.model.encode(texts, batch_size=batch_size, show_progress_bar=False)
            else:
                embeddings = self.model.encode(texts)
            
            # Convert to list format for ChromaDB
            if len(texts) == 1:
                # For single text, return the first embedding as a list
                return embeddings[0].tolist()
            else:
                # For multiple texts, return list of embeddings
                return embeddings.tolist()
            
        except Exception as e:
            logger.error(f"Error encoding texts: {e}")
            raise
    
    def encode_single(self, text: str) -> np.ndarray:
        """Encode a single text to embedding."""
        return self.encode(text)
    
    def get_embedding_dimension(self) -> int:
        """Get the dimension of the embeddings."""
        if self.model is None:
            raise RuntimeError("Embedding model not loaded")
        return self.model.get_sentence_embedding_dimension()
    
    def get_model_name(self) -> str:
        """Get the name of the loaded model."""
        return self.model_name

# Global embedder instance
_embedder = None

def get_embedder() -> Embedder:
    """Get the global embedder instance."""
    global _embedder
    if _embedder is None:
        _embedder = Embedder()
    return _embedder

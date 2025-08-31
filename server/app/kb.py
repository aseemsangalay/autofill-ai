import logging
import uuid
from datetime import datetime
from typing import List, Dict, Optional, Tuple
import chromadb
from chromadb.config import Settings
from .config import config
from .embedder import get_embedder
from .models import KBEntry

logger = logging.getLogger(__name__)

class KnowledgeBase:
    """ChromaDB-based knowledge base for profile data."""
    
    def __init__(self):
        self.client = None
        self.collection = None
        self.embedder = get_embedder()
        self._initialize_client()
    
    def _initialize_client(self):
        """Initialize ChromaDB client and collection."""
        try:
            # Initialize ChromaDB client with persistent storage
            self.client = chromadb.PersistentClient(path=config.CHROMA_PERSIST_DIR)
            
            # Get or create the profile knowledge base collection
            self.collection = self.client.get_or_create_collection(
                name="profile_kb",
                metadata={"description": "Profile knowledge base for autofill"}
            )
            
            logger.info(f"ChromaDB initialized with collection: profile_kb")
            
        except Exception as e:
            logger.error(f"Failed to initialize ChromaDB: {e}")
            raise
    
    def upsert_fields(self, fields: List[Dict], learned: bool = False) -> int:
        """
        Upsert fields into the knowledge base.
        
        Args:
            fields: List of field dictionaries with 'label' and 'value'
            learned: Whether these fields were learned (vs ingested)
            
        Returns:
            Number of fields processed
        """
        if not fields:
            return 0
        
        try:
            # Prepare data for upsert
            ids = []
            documents = []
            metadatas = []
            embeddings = []
            
            for field in fields:
                label = field['label'].strip()
                value = field['value'].strip()
                
                if not label or not value:
                    continue
                
                # Generate stable ID based on label and value for uniqueness
                unique_key = f"{label}::{value}"
                field_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, unique_key))
                
                # Check if this exact label+value combo already exists
                existing = self.collection.get(
                    ids=[field_id],
                    include=["metadatas"]
                )
                
                if existing['ids']:
                    # Update existing entry
                    existing_id = existing['ids'][0]
                    existing_metadata = existing['metadatas'][0]
                    
                    # Update metadata
                    updated_metadata = {
                        "value": value,
                        "created_at": existing_metadata.get("created_at"),
                        "updated_at": datetime.utcnow().isoformat(),
                        "learned": learned
                    }
                    # Only add canonical if it exists
                    if existing_metadata.get("canonical"):
                        updated_metadata["canonical"] = existing_metadata.get("canonical")
                    
                    # Update the entry
                    self.collection.update(
                        ids=[existing_id],
                        metadatas=[updated_metadata]
                    )
                    
                    logger.debug(f"Updated existing field: {label}")
                    
                else:
                    # Add new entry
                    ids.append(field_id)
                    documents.append(label)
                    
                    metadata = {
                        "value": value,
                        "created_at": datetime.utcnow().isoformat(),
                        "updated_at": datetime.utcnow().isoformat(),
                        "learned": learned
                    }
                    # Only add canonical if it's not None
                    if field.get('canonical'):
                        metadata["canonical"] = field['canonical']
                    metadatas.append(metadata)
            
            # Add new entries in batch
            if ids:
                # Generate embeddings for new documents
                embeddings = self.embedder.encode(documents)
                
                self.collection.add(
                    ids=ids,
                    documents=documents,
                    metadatas=metadatas,
                    embeddings=embeddings
                )
                
                logger.info(f"Added {len(ids)} new fields to knowledge base")
            
            return len(fields)
            
        except Exception as e:
            logger.error(f"Error upserting fields: {e}")
            raise
    
    def query_similar(self, query_text: str, n_results: int = 3) -> List[Dict]:
        """
        Query the knowledge base for similar fields.
        
        Args:
            query_text: Text to search for
            n_results: Number of results to return
            
        Returns:
            List of similar entries with metadata
        """
        try:
            # Generate embedding for query
            query_embedding = self.embedder.encode_single(query_text)
            
            # Query the collection
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=n_results,
                include=["metadatas", "distances"]
            )
            
            # Format results
            similar_entries = []
            if results['ids'] and results['ids'][0]:
                for i, doc_id in enumerate(results['ids'][0]):
                    metadata = results['metadatas'][0][i]
                    distance = results['distances'][0][i]
                    
                    # Convert distance to similarity score (cosine similarity)
                    similarity = 1.0 - distance
                    
                    entry = {
                        "id": doc_id,
                        "label": self.collection.get(ids=[doc_id], include=["documents"])['documents'][0],
                        "value": metadata["value"],
                        "canonical": metadata.get("canonical"),
                        "similarity": similarity,
                        "learned": metadata.get("learned", False)
                    }
                    similar_entries.append(entry)
            
            return similar_entries
            
        except Exception as e:
            logger.error(f"Error querying knowledge base: {e}")
            return []
    
    def search_by_canonical(self, canonical: str, n_results: int = 3) -> List[Dict]:
        """
        Search for entries by canonical field name.
        
        Args:
            canonical: Canonical field name to search for
            n_results: Number of results to return
            
        Returns:
            List of entries with the specified canonical
        """
        try:
            results = self.collection.get(
                where={"canonical": canonical},
                n_results=n_results,
                include=["metadatas"]
            )
            
            entries = []
            for i, doc_id in enumerate(results['ids']):
                metadata = results['metadatas'][i]
                entry = {
                    "id": doc_id,
                    "label": results['documents'][i],
                    "value": metadata["value"],
                    "canonical": metadata.get("canonical"),
                    "learned": metadata.get("learned", False)
                }
                entries.append(entry)
            
            return entries
            
        except Exception as e:
            logger.error(f"Error searching by canonical {canonical}: {e}")
            return []
    
    def get_collection_stats(self) -> Dict:
        """Get collection statistics."""
        try:
            count = self.collection.count()
            return {
                "total_entries": count,
                "collection_name": "profile_kb"
            }
        except Exception as e:
            logger.error(f"Error getting collection stats: {e}")
            return {"total_entries": 0, "collection_name": "profile_kb"}
    
    def clear_collection(self):
        """Clear all entries from the collection."""
        try:
            self.client.delete_collection("profile_kb")
            self.collection = self.client.create_collection("profile_kb")
            logger.info("Knowledge base collection cleared")
        except Exception as e:
            logger.error(f"Error clearing collection: {e}")
            raise

# Global knowledge base instance
_kb = None

def get_kb() -> KnowledgeBase:
    """Get the global knowledge base instance."""
    global _kb
    if _kb is None:
        _kb = KnowledgeBase()
    return _kb

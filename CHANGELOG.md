# Changelog

All notable changes to this project will be documented in this file.

## [v1.0-kb-autofill] - 2024-12-20

### Added
- Core KB autofill system with local storage
- Learn-on-submit prompts for new Q&A pairs  
- Optional LLM adaptation (toggle + API key)
- KB Manager UI (add/edit/delete, import/export JSON)
- Safe blank handling when confidence is low
- Chrome MV3 extension with content script and background worker
- Shadow DOM + iframe traversal for field detection
- Deterministic similarity matching (exact + token overlap)

### Deferred to v1.1
- Google Forms support (shadow DOM + cross-origin restrictions)
- Google Drive ingestion (OAuth + document parsing)
- Backend learn schema alignment (payload mismatch)

### Technical Details
- Knowledge base stored in `chrome.storage.sync`
- Confidence thresholds: ≥0.8 fill, 0.55-0.8 adapt, <0.55 blank
- Question synthesis from field labels, placeholders, aria-labels
- Jaccard similarity for token overlap matching
- LLM adaptation stub (returns original answer in v1)

### Known Issues
- Backend `/v1/learn` returns 422 (schema mismatch)
- Google Forms field detection fails (cross-origin iframes)
- Limited synonym mapping for field matching

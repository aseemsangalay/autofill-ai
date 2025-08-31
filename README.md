# Autofill KB (Chrome MV3 Extension)

## Overview

2-day prototype of an autofill extension that pulls answers from a local knowledge base (KB).
- Learns new Q&A pairs on submit.
- Optional LLM adaptation for similar questions.
- Leaves blanks if not confident.

## Demo

Steps to run in under a minute:

1. Chrome → Extensions → Developer Mode → Load unpacked → `/extension`.
2. Options → KB Manager → Import `/samples/kb-demo.json`.
3. Open `/extension/simple-test.html`.
4. Click the extension → fields fill from KB.
5. Edit a blank → submit → prompt to save → next click refills it.

## What's working in v1

- **Local KB manager** - add/edit/delete Q&A pairs, import/export JSON.
- **Deterministic matching** - exact + token overlap similarity scoring.
- **Learn-on-submit** - prompts to save new Q&A pairs from filled forms.
- **Safe blanks** - leaves fields empty when confidence is low.
- **Optional LLM adaptation** - toggle + API key for mid-confidence questions.

## Known limitations

- **Google Forms not supported** - shadow DOM + cross-origin iframes prevent field detection.
- **Google Drive ingestion not wired** - OAuth + parsing deferred. Only JSON import/export for now.
- **Backend `/v1/learn` optional** - local KB works even if backend rejects (currently 422 due to payload mismatch).

## TODOs / Next steps

- [ ] Fix backend learn schema mismatch (align payload).
- [ ] Add Google Drive sync → merge docs into KB.
- [ ] Add shadow DOM + iframe traversal for Google Forms.
- [ ] Improve synonym maps for more robust matching.

## Why scope looks like this

- **2 days** → prioritized stable KB core over flaky integrations.
- **Left complex pieces** (Drive + Forms) as v1.1 with clear plan.
- **Focused on reproducible demo** (QAable in <60s).

## How to test

- Import KB JSON.
- Autofill → expect `[KB] size>0`, `[RES] filled>0`.
- Submit edited field → expect `[LEARN] saved keys>0`.
- LLM toggle optional.

## Architecture

### Extension (Chrome MV3)
- `background.js` - KB storage, matching logic, LLM adaptation stub
- `content.js` - field detection, autofill, learn-on-submit
- `options.js` - KB manager UI, import/export

### Backend (FastAPI + ChromaDB) - Optional
- Vector embeddings for semantic field matching
- Persistent ChromaDB storage
- Provider-agnostic LLM adapter

## Security & privacy

Data stays local unless you enable LLM API or backend sync.

## License

MIT

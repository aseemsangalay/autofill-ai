# Autofill AI Backend

A production-ready backend for intelligent form autofill using semantic search and LLM integration.

## Features

- **Semantic Search**: Uses sentence-transformers for intelligent field matching
- **LLM Integration**: OpenAI and Gemini support for label-to-canonical mapping
- **Persistent Storage**: ChromaDB for vector storage with upsert capabilities
- **Deterministic Formatting**: Smart formatting for emails, phones, dates, IDs
- **Privacy-First**: Never sends PII values to LLM, only field labels
- **Production Ready**: Docker support, structured logging, comprehensive error handling

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. **Clone and setup**:

```bash
cd server
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

2. **Install dependencies**:

```bash
pip install -r requirements.txt
```

3. **Configure environment**:

```bash
cp .env.sample .env
# Edit .env with your API keys
```

4. **Run the server**:

```bash
uvicorn app.main:app --reload
```

The server will start on `http://127.0.0.1:8000`

## API Endpoints

### Health Check

```bash
curl -s http://127.0.0.1:8000/v1/ping
```

### Ingest Profile Data

```bash
curl -s -X POST http://127.0.0.1:8000/v1/ingest \
  -H "Content-Type: application/json" \
  -d '{"fields":[
    {"label":"Full Name","value":"Alice Example"},
    {"label":"Email Address","value":"alice@example.com"},
    {"label":"Phone Number","value":"+12025550143"},
    {"label":"DOB","value":"1990-01-15"},
    {"label":"Passport Number","value":"X12345678"},
    {"label":"PAN","value":"ABCDE1234F"},
    {"label":"Aadhaar","value":"123412341234"}
  ]}'
```

### Generate Autofill Plan

```bash
curl -s -X POST http://127.0.0.1:8000/v1/plan \
  -H "Content-Type: application/json" \
  -d '{"fields":[
    {"id":"f1","label":"Full Name"},
    {"id":"f2","label":"Email"},
    {"id":"f3","label":"Mobile"},
    {"id":"f4","label":"Date of Birth"},
    {"id":"f5","label":"PAN (10-digit)"},
    {"id":"f6","label":"Aadhaar Number"}
  ]}'
```

### Learn New Fields

```bash
curl -s -X POST http://127.0.0.1:8000/v1/learn \
  -H "Content-Type: application/json" \
  -d '{"fields":[{"label":"Favorite Color","value":"Blue"}]}'
```

## Configuration

### Environment Variables

| Variable             | Default            | Description                                                                  |
| -------------------- | ------------------ | ---------------------------------------------------------------------------- |
| `EMBED_MODEL`        | `all-MiniLM-L6-v2` | Embedding model (options: `all-MiniLM-L6-v2`, `bge-small-en-v1.5`, `bge-m3`) |
| `LLM_BACKEND`        | `openai`           | LLM provider (`openai`, `gemini`, `none`)                                    |
| `OPENAI_API_KEY`     | -                  | OpenAI API key                                                               |
| `OPENAI_MODEL`       | `gpt-4o-mini`      | OpenAI model name                                                            |
| `GEMINI_API_KEY`     | -                  | Gemini API key                                                               |
| `GEMINI_MODEL`       | `gemini-1.5-flash` | Gemini model name                                                            |
| `SIM_THRESHOLD`      | `0.78`             | Similarity threshold for semantic search                                     |
| `HOST`               | `0.0.0.0`          | Server host                                                                  |
| `PORT`               | `8000`             | Server port                                                                  |
| `CHROMA_PERSIST_DIR` | `./chroma_data`    | ChromaDB data directory                                                      |
| `MAX_FIELDS`         | `200`              | Maximum fields per request                                                   |

## Docker

### Build Image

```bash
make docker-build
```

### Run Container

```bash
make docker-run
```

## Development

### Available Make Targets

- `make install` - Install dependencies
- `make run` - Run development server
- `make seed` - Seed knowledge base with demo data
- `make docker-build` - Build Docker image
- `make docker-run` - Run Docker container
- `make clean` - Clean generated files
- `make test` - Run acceptance tests

### Project Structure

```
server/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI application
│   ├── config.py        # Configuration management
│   ├── models.py        # Pydantic models
│   ├── canonical.py     # Field canonicalization
│   ├── formatter.py     # Value formatting
│   ├── embedder.py      # Sentence transformers wrapper
│   ├── kb.py           # ChromaDB knowledge base
│   ├── llm.py          # LLM adapter
│   ├── seeds.py        # Demo data seeding
│   └── logging_conf.py # Logging configuration
├── requirements.txt
├── Dockerfile
├── Makefile
├── .env.sample
└── README.md
```

## Acceptance Tests

Run the acceptance tests to verify the system works:

```bash
make test
```

This will test:

1. Health endpoint
2. Ingest functionality
3. Plan generation

## Architecture

### Core Components

1. **Embedder**: Wraps sentence-transformers for semantic embeddings
2. **Knowledge Base**: ChromaDB with persistent storage and upsert capabilities
3. **LLM Adapter**: Provider-agnostic LLM integration (OpenAI/Gemini)
4. **Formatter**: Deterministic value formatting for different field types
5. **Canonical Mapper**: Maps field labels to canonical field names

### Workflow

1. **Ingest/Learn**: Fields are embedded and stored in ChromaDB
2. **Plan Generation**:
   - Batch embed input field labels
   - Query knowledge base for similar fields
   - If similarity ≥ threshold, use retrieved value
   - Else, use LLM to map label → canonical field
   - Search knowledge base by canonical field
   - Format value based on field type
   - Return plan with confidence scores

### Privacy Features

- **No PII to LLM**: Only field labels are sent to LLM, never values
- **Local Embeddings**: All embeddings computed locally
- **Secure Storage**: ChromaDB with local persistence

## Troubleshooting

### Common Issues

1. **Import Errors**: Ensure you're in the correct directory and virtual environment is activated
2. **API Key Errors**: Check your `.env` file has valid API keys
3. **ChromaDB Errors**: Ensure write permissions to `./chroma_data` directory
4. **Memory Issues**: Consider using smaller embedding models for resource-constrained environments

### Logs

The application uses structured JSON logging. Check logs for detailed error information.

## License

This project is licensed under the MIT License.

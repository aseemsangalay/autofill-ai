.PHONY: help install run seed docker-build docker-run clean test

# Default target
help:
	@echo "Available targets:"
	@echo "  install      - Install Python dependencies"
	@echo "  run          - Run the development server"
	@echo "  seed         - Seed the knowledge base with demo data"
	@echo "  docker-build - Build Docker image"
	@echo "  docker-run   - Run Docker container"
	@echo "  clean        - Clean up generated files"
	@echo "  test         - Run acceptance tests"

# Install dependencies
install:
	pip install -r requirements.txt

# Run development server
run:
	uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Seed knowledge base
seed:
	python -c "from app.seeds import clear_and_seed_knowledge_base; clear_and_seed_knowledge_base()"

# Build Docker image
docker-build:
	docker build -t autofill-ai-backend .

# Run Docker container
docker-run:
	docker run -p 8000:8000 --env-file .env autofill-ai-backend

# Clean up generated files
clean:
	rm -rf chroma_data/
	rm -rf __pycache__/
	rm -rf app/__pycache__/
	rm -rf app/*/__pycache__/
	find . -name "*.pyc" -delete

# Run acceptance tests
test:
	@echo "Running acceptance tests..."
	@echo "1. Testing health endpoint..."
	@curl -s http://127.0.0.1:8000/v1/ping | python -m json.tool
	@echo ""
	@echo "2. Testing ingest endpoint..."
	@curl -s -X POST http://127.0.0.1:8000/v1/ingest \
		-H "Content-Type: application/json" \
		-d '{"fields":[{"label":"Full Name","value":"Alice Example"},{"label":"Email Address","value":"alice@example.com"}]}' | python -m json.tool
	@echo ""
	@echo "3. Testing plan endpoint..."
	@curl -s -X POST http://127.0.0.1:8000/v1/plan \
		-H "Content-Type: application/json" \
		-d '{"fields":[{"id":"f1","label":"Full Name"},{"id":"f2","label":"Email"}]}' | python -m json.tool
	@echo ""
	@echo "Tests completed!"

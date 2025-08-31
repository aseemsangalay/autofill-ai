#!/usr/bin/env python3
"""
Quick server runner to fix module import issues
"""
import sys
import os

# Add the server directory to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Now import and run the app
import uvicorn
from app.main import app

if __name__ == "__main__":
    print("🚀 Starting Autofill AI Backend...")
    print("📂 Server directory:", os.path.dirname(os.path.abspath(__file__)))
    print("🐍 Python path:", sys.path[0])
    
    uvicorn.run(
        app,
        host="127.0.0.1", 
        port=8000,
        log_level="info"
    )

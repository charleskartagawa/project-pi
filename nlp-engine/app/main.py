from fastapi import FastAPI
import os
from contextlib import asynccontextmanager

from app.api import sentiment
from app.models.naive_bayes import nb_model
from app.models.indobert import indobert_model

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load / Train models on startup
    dataset_path = os.path.join(os.path.dirname(__file__), "data", "dataset.csv")
    try:
        nb_model.train(dataset_path)
        print("Naive Bayes model trained successfully.")
    except Exception as e:
        print(f"Failed to train Naive Bayes model: {e}")
        
    print("Loading IndoBERT. This may take a while if downloading...")
    indobert_model.load_model()
    print("IndoBERT setup complete.")
    
    yield
    # Shutdown logic

app = FastAPI(title="Sentiment Analysis NLP Engine", lifespan=lifespan)

app.include_router(sentiment.router)

@app.get("/health")
def health_check():
    return {"status": "ok", "message": "NLP Engine is running"}

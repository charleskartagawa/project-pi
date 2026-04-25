import os
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List

from app.models.naive_bayes import nb_model
from app.models.indobert import indobert_model

router = APIRouter()

class TextRequest(BaseModel):
    text: str

@router.post("/analyze/nb")
def analyze_nb(req: TextRequest):
    return nb_model.predict(req.text)

@router.post("/analyze/indobert")
def analyze_indobert(req: TextRequest):
    return indobert_model.predict(req.text)

class TargetNewsRequest(BaseModel):
    stock_symbol: str
    news_headlines: List[str]
    social_posts: List[str] = []

@router.post("/analysis/dynamic")
def analyze_dynamic_headlines(req: TargetNewsRequest):
    stock_symbol = req.stock_symbol.upper()
    news_items = req.news_headlines
    social_items = req.social_posts
    
    if not news_items and not social_items:
        return {
            "stock_symbol": stock_symbol,
            "sentiment_summary": "Neutral",
            "recommendation": "HOLD",
            "confidence_score": 0.5,
            "distribution": {"positive": 0, "neutral": 0, "negative": 0, "total": 0},
            "reasoning": "Tidak ada data rilis berita atau opini sosial untuk dianalisis."
        }
        
    def get_aggregated_metrics(items: List[str], source_type: str):
        if not items: return 0.5, 0, 0, 0, 0, []
        
        scores = []
        confidences = []
        labels = []
        detailed_items = []
        
        for text in items:
            res = indobert_model.predict(text)
            label = res['label']
            labels.append(label)
            confidences.append(res['confidence'])
            
            detailed_items.append({
                "text": text,
                "label": label,
                "confidence": res['confidence'],
                "source": source_type
            })
            
            if label == "Positive": scores.append(1.0)
            elif label == "Negative": scores.append(0.0)
            else: scores.append(0.5)
            
        avg_score = sum(scores) / len(items) if items else 0.5
        avg_conf = sum(confidences) / len(items) if items else 0.5
        pos = labels.count("Positive")
        neg = labels.count("Negative")
        neu = labels.count("Neutral")
        
        return avg_score, avg_conf, pos, neg, neu, detailed_items

    # Analysis with 70/30 weighting
    n_score, n_conf, n_pos, n_neg, n_neu, n_details = get_aggregated_metrics(news_items, "News")
    s_score, s_conf, s_pos, s_neg, s_neu, s_details = get_aggregated_metrics(social_items, "Social")
    
    # Apply weights
    final_score = (n_score * 0.7) + (s_score * 0.3)
    avg_conf = (n_conf * 0.7) + (s_conf * 0.3)
    
    if final_score >= 0.65:
        final_sentiment = "Positive"
        recommendation = "BUY"
    elif final_score <= 0.35:
        final_sentiment = "Negative"
        recommendation = "SELL"
    else:
        final_sentiment = "Neutral"
        recommendation = "HOLD"

    total_news = len(news_items)
    total_social = len(social_items)
    
    reasoning = (
        f"Hybrid Analysis: Berita {total_news} items (70%) & Sosial {total_social} items (30%). "
        f"Weighted Score: {final_score:.2f}. "
        f"Model menyimpulkan {recommendation} dengan kepastian {avg_conf * 100:.1f}%."
    )

    return {
        "stock_symbol": stock_symbol,
        "sentiment_summary": final_sentiment,
        "recommendation": recommendation,
        "confidence_score": round(avg_conf, 4),
        "distribution": {
            "positive": n_pos + s_pos,
            "neutral": n_neu + s_neu,
            "negative": n_neg + s_neg,
            "total": total_news + total_social
        },
        "reasoning": reasoning,
        "hybrid_breakdown": {
            "news_score": round(n_score, 2),
            "social_score": round(s_score, 2)
        },
        "analyzed_items": n_details + s_details
    }

@router.get("/metrics")
def get_metrics():
    nb_metrics = nb_model.metrics
    indobert_metrics = indobert_model.get_dummy_metrics()
    
    return {
        "naive_bayes": nb_metrics,
        "indobert": indobert_metrics
    }

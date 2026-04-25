import json
import math
import sys
import os

# Add parent dir to path to import app modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from app.models.indobert import indobert_model
from app.services.preprocessing import preprocessor

def calculate_entropy(probabilities):
    """Simple entropy calculation to measure model uncertainty."""
    # Assuming probabilities is a list of confidences for each label or just one
    # For simplicity, we use (1 - confidence) as a proxy for uncertainty
    return sum([1 - p for p in probabilities]) / len(probabilities)

def evaluate():
    # Load references
    with open('social_reference.json', 'r') as f:
        social_data = json.load(f)
    
    # Sample formal news (simulated for evaluation)
    news_samples = {
        "BBCA": ["Laba bersih BBCA naik 10 persen pada kuartal II", "Asing borong saham perbankan termasuk BCA"],
        "GOTO": ["GOTO melakukan efisiensi besar-besaran tahun ini", "Rugi bersih GOTO mulai menyusut dibanding tahun lalu"],
        "TLKM": ["Telkom akan bagikan dividen jumbo tahun buku mendatang", "Kerjasama strategis Telkom dengan penyedia cloud global"]
    }

    report = {
        "agreement_count": 0,
        "total_cases": 0,
        "divergence_cases": [],
        "metrics": {
            "baseline_avg_conf": 0,
            "hybrid_avg_conf": 0,
            "entropy_shift": 0
        }
    }

    b_confs = []
    h_confs = []

    print("=== Hybrid Sentiment Evaluation Started ===\n")

    for ticker, news in news_samples.items():
        report["total_cases"] += 1
        social = social_data.get(ticker, [])
        
        # 1. Baseline Analysis (News Only)
        b_labels = [indobert_model.predict(n)['label'] for n in news]
        b_conf = sum([indobert_model.predict(n)['confidence'] for n in news]) / len(news)
        b_final = "Positive" if b_labels.count("Positive") > b_labels.count("Negative") else "Neutral"
        
        # 2. Hybrid Analysis (News + Social)
        all_items = news + social
        h_res = [indobert_model.predict(i) for i in all_items]
        h_labels = [r['label'] for r in h_res]
        h_conf = sum([r['confidence'] for r in h_res]) / len(all_items)
        
        # Weighted Score (Simplified for script evaluation)
        # In actual API we use 70/30, here we just check label shift
        h_final = "Positive" if h_labels.count("Positive") > h_labels.count("Negative") else "Negative" if h_labels.count("Negative") > h_labels.count("Positive") else "Neutral"

        b_confs.append(b_conf)
        h_confs.append(h_conf)

        if b_final == h_final:
            report["agreement_count"] += 1
        else:
            report["divergence_cases"].append({
                "ticker": ticker,
                "baseline": b_final,
                "hybrid": h_final,
                "reason": "Retail sentiment social data shifted the formal institutional narrative."
            })
            print(f"[DIVERGENCE] {ticker}: News={b_final} -> Hybrid={h_final}")

    # Calculate final metrics
    report["agreement_rate"] = report["agreement_count"] / report["total_cases"]
    report["metrics"]["baseline_avg_conf"] = sum(b_confs) / len(b_confs)
    report["metrics"]["hybrid_avg_conf"] = sum(h_confs) / len(h_confs)
    report["metrics"]["entropy_shift"] = report["metrics"]["hybrid_avg_conf"] - report["metrics"]["baseline_avg_conf"]

    print(f"\nAgreement Rate: {report['agreement_rate']*100:.1f}%")
    print(f"Entropy/Confidence Shift: {report['metrics']['entropy_shift']:.4f}")
    
    with open('app/evaluation/evaluation_report.json', 'w') as f:
        json.dump(report, f, indent=2)
    
    print("\nEvaluation report saved to app/evaluation/evaluation_report.json")

if __name__ == "__main__":
    evaluate()

import os
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from app.services.preprocessing import preprocessor

class NaiveBayesModel:
    def __init__(self):
        self.vectorizer = TfidfVectorizer()
        self.model = MultinomialNB()
        self.is_trained = False
        self.metrics = {}
        
        self.label_map = {1: 'Positive', 0: 'Neutral', -1: 'Negative'}
        
    def train(self, data_path: str):
        # Try clean pipe-separated version first (avoids comma conflicts in Indonesian numerals)
        clean_path = data_path.replace('dataset.csv', 'dataset_clean.csv')
        actual_path = clean_path if os.path.exists(clean_path) else data_path
        
        if not os.path.exists(actual_path):
            raise FileNotFoundError(f"Dataset not found at {actual_path}")
            
        sep = '|' if actual_path.endswith('_clean.csv') else ','
        df = pd.read_csv(actual_path, sep=sep, on_bad_lines='skip')
        
        # Drop rows where label is NaN
        df = df.dropna(subset=['label'])
        df['label'] = df['label'].astype(int)
        
        if len(df) < 10:
            raise ValueError(f"Not enough valid training data: {len(df)} rows")
        
        # Preprocess texts
        df['processed_text'] = df['text'].astype(str).apply(preprocessor.process)
        
        X = df['processed_text']
        y = df['label']
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        X_train_vec = self.vectorizer.fit_transform(X_train)
        X_test_vec = self.vectorizer.transform(X_test)
        
        self.model.fit(X_train_vec, y_train)
        
        y_pred = self.model.predict(X_test_vec)
        
        # Calculate metrics
        self.metrics = {
            "accuracy": round(accuracy_score(y_test, y_pred), 4),
            "precision": round(precision_score(y_test, y_pred, average='weighted', zero_division=0), 4),
            "recall": round(recall_score(y_test, y_pred, average='weighted', zero_division=0), 4),
            "f1_score": round(f1_score(y_test, y_pred, average='weighted', zero_division=0), 4),
            "confusion_matrix": confusion_matrix(y_test, y_pred, labels=[-1, 0, 1]).tolist()
        }
        
        self.is_trained = True
        return self.metrics

    def predict(self, text: str):
        if not self.is_trained:
            raise Exception("Model is not trained yet")
            
        processed = preprocessor.process(text)
        vec = self.vectorizer.transform([processed])
        
        pred = self.model.predict(vec)[0]
        prob = self.model.predict_proba(vec)[0].max()
        
        return {
            "label": self.label_map[pred],
            "confidence": round(float(prob), 4)
        }

# Singleton instance
nb_model = NaiveBayesModel()

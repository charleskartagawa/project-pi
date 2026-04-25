import re
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory
from Sastrawi.StopWordRemover.StopWordRemoverFactory import StopWordRemoverFactory

class TextPreprocessor:
    def __init__(self):
        self.stemmer_factory = StemmerFactory()
        self.stemmer = self.stemmer_factory.create_stemmer()
        
        self.stopword_factory = StopWordRemoverFactory()
        self.stopword_remover = self.stopword_factory.create_stop_word_remover()

        # Natural Linguistic Mapping for Stock Slang & Profanity
        # Maps informal terms to linguistically valid phrases for IndoBERT
        self.slang_map = {
            # Positive Slang
            "cuan": "positif kuat",
            "gurih": "positif kuat",
            "mantap": "positif kuat",
            "serok": "beli bawah",
            "bullish": "optimis",
            
            # Negative Slang
            "nyangkut": "rugi kuat",
            "cutloss": "jual rugi",
            "cl": "jual rugi",
            "bearish": "pesimis",
            "hancur": "sangat buruk",
            
            # Profanity Normalization (Linguistic Validation)
            "kontol": "negatif kuat",
            "memek": "negatif kuat",
            "anjing": "negatif kuat",
            "bangsat": "negatif kuat",
            "goblok": "negatif kuat",
            "tolol": "negatif kuat",
            
            # Common abbreviations
            "kyk": "seperti",
            "dr": "dari",
            "yg": "yang",
            "sama": "dengan",
        }

    def _normalize_slang(self, text: str) -> str:
        words = text.split()
        return " ".join([self.slang_map.get(w, w) for w in words])

    def process(self, text: str) -> str:
        # 0. Initial Case Folding for slang lookup
        text = text.lower()
        
        # 1. Slang & Profanity Normalization
        text = self._normalize_slang(text)
        
        # 2. Cleaning (remove symbols, numbers, punctuation)
        # Keep spaces to avoid word merging
        text = re.sub(r'[^a-zA-Z\s]', ' ', text)
        text = re.sub(r'\s+', ' ', text).strip()
        
        # 3. Stopword removal (uses Sastrawi)
        text = self.stopword_remover.remove(text)
        
        # 4. Stemming (uses Sastrawi)
        # Note: Stemming might mangle our "positif kuat" phrases if not careful, 
        # but IndoBERT usually prefers unstemmed natural language anyway.
        # For this hybrid approach, we prioritize the normalized phrases.
        text = self.stemmer.stem(text)
        
        return text

# Singleton instance
preprocessor = TextPreprocessor()

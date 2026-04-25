FROM python:3.9-slim

WORKDIR /app

# Install system dependencies needed for IndoBERT and Scikit-learn
RUN apt-get update && apt-get install -y gcc g++ libffi-dev

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

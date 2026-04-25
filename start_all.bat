@echo off
TITLE StockSense Full Stack Controls
echo ======================================================
echo    STOCK SENSE - APPLE GRADE PORTFOLIO & NLP
echo ======================================================
echo.
echo [1/3] Starting Backend API (Port 5000)...
start "Backend" cmd /k "cd backend && npm run dev"

echo [2/3] Starting Frontend Dashboard (Port 5173)...
start "Frontend" cmd /k "cd frontend && npm run dev"

echo [3/3] Starting NLP Engine (Port 8000)...
start "NLP Engine" cmd /k "cd nlp-engine && venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

echo.
echo ======================================================
echo  SERVICES ARE STARTING IN SEPARATE WINDOWS
echo ======================================================
echo Dashboard : http://localhost:5173
echo API       : http://localhost:5000/health
echo NLP Engine: http://localhost:8000/health
echo ======================================================
echo.
echo JANGAN TUTUP jendela terminal yang muncul agar situs tetap jalan.
echo.
pause

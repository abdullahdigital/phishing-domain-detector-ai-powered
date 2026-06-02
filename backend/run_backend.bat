@echo off
echo ===================================================
echo AI-Powered Phishing Defense Backend - Setup Runner
echo ===================================================
echo.

set DIR=%~dp0
cd /d "%DIR%"

echo [1/4] Checking Virtual Environment...
if not exist venv\Scripts\activate.bat (
    echo Creating virtual environment... This might take a minute.
    python -m venv venv
) else (
    echo Virtual environment found.
)

echo.
echo [2/4] Activating Virtual Environment...
call venv\Scripts\activate.bat

echo.
echo [3/4] Checking Environment File (.env)...
if not exist .env (
    if exist .env.example (
        echo Creating .env from .env.example...
        copy .env.example .env >nul
        echo SUCCESS: .env file created! Please add your API keys there later.
    ) else (
        echo ERROR: .env.example not found. Make sure you are in the correct directory.
    )
) else (
    echo .env file found.
)

echo.
echo [4/4] Installing / Verifying Dependencies...
pip install -r requirements.txt

echo.
echo ===================================================
echo Setup Complete! Starting the Backend Server...
echo ===================================================
echo.
echo The server will run on http://localhost:8000
echo Press Ctrl+C to stop the server.
echo.

python main.py

pause

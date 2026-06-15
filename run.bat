@echo off
title Chess App — AF Mpanga Suite
color 0A

echo.
echo  ==========================================
echo    Chess App — AF Mpanga Suite
echo  ==========================================
echo.

cd /d "%~dp0"

echo  [1/3] Activating virtual environment...
call "..\DEVS FINAL YEAR PROJECT\BACKEND\python\venv_new\Scripts\activate.bat"

echo  [2/3] Running migrations...
python manage.py migrate --run-syncdb >nul 2>&1

echo  [3/3] Starting Chess server at http://127.0.0.1:8001
echo.
echo  Press CTRL+C to stop.
echo  ==========================================
echo.

start "" http://127.0.0.1:8001

python manage.py runserver 8001

pause

@echo off
TITLE EventSphere - Lovely Professional University
echo ======================================================================
echo   Starting EventSphere Platform (LPU Pilot)
echo   1. Python Optimization Microservice (Google OR-Tools CP-SAT) : Port 8000
echo   2. Express Backend API and React Frontend Web App            : Port 5000
echo ======================================================================
echo.

REM Set Node and Python in PATH
set "PATH=C:\Program Files\nodejs;C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python312;C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python312\Scripts;%PATH%"

REM Start Python Optimizer Microservice in background
echo [1/2] Starting OR-Tools Optimization Microservice on port 8000...
start "EventSphere Optimizer (Port 8000)" cmd /k "cd /d %~dp0optimizer && python main.py"

REM Give Python a couple seconds to boot
timeout /t 3 /nobreak > nul

REM Start Express Backend Server on port 5000
echo [2/2] Starting Express Application Server on port 5000...
start "EventSphere Web App (Port 5000)" cmd /k "cd /d %~dp0backend && node src/server.js"

timeout /t 2 /nobreak > nul

REM Open Browser to http://localhost:5000
echo.
echo Opening http://localhost:5000 in your default browser...
start http://localhost:5000

echo ======================================================================
echo   EventSphere is running!
echo   Web Application: http://localhost:5000
echo   Optimizer API:   http://localhost:8000/docs
echo ======================================================================
pause


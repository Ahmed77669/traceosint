@echo off
setlocal
set "PATH=C:\Users\ahmed\AppData\Roaming\Antigravity\bin;%PATH%"
cd /d "%~dp0apps\api"
echo [TraceOSINT] Starting API server on http://localhost:4000 ...
call npm run dev
pause

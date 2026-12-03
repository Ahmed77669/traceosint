@echo off
setlocal
set "PATH=C:\Users\ahmed\AppData\Roaming\Antigravity\bin;%PATH%"
cd /d "%~dp0apps\web"
echo [TraceOSINT] Starting Next.js Web Frontend on http://localhost:3000 ...
call npm run dev
pause

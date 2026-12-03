$env:PATH = "C:\Users\ahmed\AppData\Roaming\Antigravity\bin;" + $env:PATH
Set-Location "$PSScriptRoot\apps\web"
Write-Host "[TraceOSINT] Starting Next.js Web Frontend on http://localhost:3000..." -ForegroundColor Green
npm run dev

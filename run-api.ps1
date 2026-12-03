$env:PATH = "C:\Users\ahmed\AppData\Roaming\Antigravity\bin;" + $env:PATH
Set-Location "$PSScriptRoot\apps\api"
Write-Host "[TraceOSINT] Starting API server on http://localhost:4000..." -ForegroundColor Cyan
npm run dev

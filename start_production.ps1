<#
.SYNOPSIS
Starts the production Wildlife Conservation Data Analytics stack on Windows:
1. Verifies/starts local Apache HBase 2.5.8 Master and Thrift (port 9090) if installed
2. Builds the React production frontend into frontend/dist
3. Serves the unified React SPA + FastAPI backend in HBase Mode on http://localhost:8000
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$HBaseBin = "C:\Users\MaheshNew\hbase-local\hbase-2.5.8\bin\hbase.cmd"

Write-Host "=== Wildlife Conservation Analytics: Production Launcher ===" -ForegroundColor Yellow

# 1. Start Apache HBase Master + Thrift if not already listening on 9090
$thriftListening = Get-NetTCPConnection -LocalPort 9090 -State Listen -ErrorAction SilentlyContinue
if (-not $thriftListening -and (Test-Path $HBaseBin)) {
    Write-Host "[1/3] Starting Apache HBase 2.5.8 Master & Thrift (port 9090)..." -ForegroundColor Cyan
    $masterListening = Get-NetTCPConnection -LocalPort 16000 -State Listen -ErrorAction SilentlyContinue
    if (-not $masterListening) {
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$HBaseBin`" master start" -WindowStyle Hidden
        Start-Sleep -Seconds 6
    }
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$HBaseBin`" thrift start -p 9090" -WindowStyle Hidden
    for ($i = 0; $i -lt 15; $i++) {
        Start-Sleep -Seconds 1
        if (Get-NetTCPConnection -LocalPort 9090 -State Listen -ErrorAction SilentlyContinue) {
            break
        }
    }
} else {
    Write-Host "[1/3] Apache HBase Thrift (9090) check complete." -ForegroundColor Green
}

# 2. Build production React frontend
Write-Host "[2/3] Building React production bundle..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectRoot "frontend")
if (-not (Test-Path "node_modules")) {
    npm ci
}
npm run build
Pop-Location

# 3. Serve unified production app from FastAPI on port 8000
Write-Host "[3/3] Starting FastAPI unified server on http://localhost:8000 ..." -ForegroundColor Green
$env:DATA_MODE = "hbase"
$env:HBASE_HOST = "localhost"
$env:HBASE_THRIFT_PORT = "9090"
$env:SERVE_FRONTEND = "true"
$env:AUTO_INIT_HBASE = "true"
$env:AUTO_SEED_IF_EMPTY = "true"

Push-Location (Join-Path $ProjectRoot "backend")
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000
Pop-Location

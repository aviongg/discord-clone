<#
.SYNOPSIS
    Start Discord Clone services safely (PostgreSQL 18, Express API, and targeted XAMPP Apache).
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..")
$XamppApache = "C:\xampp\apache"
$HttpdExe = Join-Path $XamppApache "bin\httpd.exe"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "🚀 STARTING DISCORD CLONE PRODUCTION SERVICES" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Start PostgreSQL (Port 5434)
$pgPortCheck = Get-NetTCPConnection -LocalPort 5434 -State Listen -ErrorAction SilentlyContinue
if (-not $pgPortCheck) {
    Write-Host "🐘 Starting PostgreSQL daemon on port 5434..." -ForegroundColor Yellow
    $pgData = Join-Path $ProjectRoot ".postgres_data"
    $pgExe = "C:\Program Files\PostgreSQL\18\bin\postgres.exe"
    if (Test-Path $pgExe) {
        Start-Process -FilePath $pgExe -ArgumentList "-D `"$pgData`" -p 5434" -WindowStyle Hidden
        Start-Sleep -Seconds 3
    } else {
        Write-Error "PostgreSQL 18 executable not found at $pgExe."
        exit 1
    }
} else {
    Write-Host "✓ PostgreSQL is already running on port 5434." -ForegroundColor Green
}

# 2. Start Node.js Express API (Port 4000)
$apiPortCheck = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if (-not $apiPortCheck) {
    Write-Host "⚡ Starting Express API backend on port 4000..." -ForegroundColor Yellow
    Start-Process -FilePath "npm.cmd" -ArgumentList "run dev:api" -WorkingDirectory $ProjectRoot -WindowStyle Hidden
    Start-Sleep -Seconds 4
} else {
    Write-Host "✓ Express API backend is already running on port 4000." -ForegroundColor Green
}

# 3. Start Targeted XAMPP Apache (Port 8088)
$apachePortCheck = Get-NetTCPConnection -LocalPort 8088 -State Listen -ErrorAction SilentlyContinue
if (-not $apachePortCheck) {
    Write-Host "🌐 Starting targeted XAMPP Apache on port 8088..." -ForegroundColor Yellow
    Start-Process -FilePath $HttpdExe -WindowStyle Hidden
    Start-Sleep -Seconds 2
} else {
    Write-Host "✓ XAMPP Apache is already running on port 8088." -ForegroundColor Green
}

# 4. Verify Services
Write-Host "`n🔍 Verifying all services..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot "verify.ps1")

Write-Host "`n==================================================" -ForegroundColor Green
Write-Host "🎉 ALL SERVICES READY!" -ForegroundColor Green
Write-Host "🌐 Frontend URL:  http://localhost:8088/" -ForegroundColor Cyan
Write-Host "⚡ Backend API:   http://localhost:8088/api/health" -ForegroundColor Cyan
Write-Host "🐘 Database Port: 5434" -ForegroundColor Cyan
Write-Host "👤 Demo Login:    sneha / demo1234" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Green

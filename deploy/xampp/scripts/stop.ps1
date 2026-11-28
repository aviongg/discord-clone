<#
.SYNOPSIS
    Stop Discord Clone XAMPP Apache and Express backend services safely.
#>

$ErrorActionPreference = "Continue"

Write-Host "🛑 Stopping Discord Clone XAMPP & Web services..." -ForegroundColor Yellow

# 1. Stop Apache
$apacheProc = Get-Process -Name "httpd" -ErrorAction SilentlyContinue
if ($apacheProc) {
    Write-Host "Stopping Apache httpd ($($apacheProc.Count) process(es))..." -ForegroundColor Cyan
    Stop-Process -Name "httpd" -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Apache stopped." -ForegroundColor Green
} else {
    Write-Host "Apache is not running." -ForegroundColor Gray
}

# 2. Stop Node backend on port 4000 if running
$apiPort = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if ($apiPort) {
    $procId = $apiPort.OwningProcess
    Write-Host "Stopping Express API process (PID: $procId)..." -ForegroundColor Cyan
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Express API stopped." -ForegroundColor Green
} else {
    Write-Host "Express API is not running." -ForegroundColor Gray
}

Write-Host "`n✓ Safe stop completed. (PostgreSQL database state preserved)." -ForegroundColor Green

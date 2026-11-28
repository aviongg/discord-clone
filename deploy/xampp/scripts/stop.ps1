<#
.SYNOPSIS
    Stop Discord Clone targeted services safely without affecting other applications or XAMPP sites.
#>

$ErrorActionPreference = "Continue"

Write-Host "🛑 Safely stopping Discord Clone services..." -ForegroundColor Yellow

# 1. Stop targeted Apache process on port 8088 ONLY (do not kill unrelated Apache instances)
$port8088 = Get-NetTCPConnection -LocalPort 8088 -State Listen -ErrorAction SilentlyContinue
if ($port8088) {
    $pids = $port8088 | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $pids) {
        $pObj = Get-Process -Id $p -ErrorAction SilentlyContinue
        if ($pObj -and ($pObj.ProcessName -eq "httpd" -or $pObj.Path -match "apache")) {
            Write-Host "Stopping target Apache process on port 8088 (PID: $p)..." -ForegroundColor Cyan
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        } else {
            Write-Host "Port 8088 process (PID: $p, Name: $($pObj.ProcessName)) does not match Apache; skipping." -ForegroundColor Yellow
        }
    }
    Write-Host "✓ Discord Clone Apache on port 8088 stopped." -ForegroundColor Green
} else {
    Write-Host "Discord Clone Apache on port 8088 is not running." -ForegroundColor Gray
}

# 2. Stop Express API backend process on port 4000 ONLY
$apiPort = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if ($apiPort) {
    $procId = $apiPort.OwningProcess
    Write-Host "Stopping target Express API process on port 4000 (PID: $procId)..." -ForegroundColor Cyan
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Express API stopped." -ForegroundColor Green
} else {
    Write-Host "Express API is not running on port 4000." -ForegroundColor Gray
}

Write-Host "`n✓ Safe targeted stop completed. (PostgreSQL database state and other Apache instances preserved)." -ForegroundColor Green

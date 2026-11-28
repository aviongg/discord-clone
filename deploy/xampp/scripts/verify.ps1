<#
.SYNOPSIS
    Verify XAMPP Apache deployment, reverse proxy, SPA routing, and backend services.
#>

$ErrorActionPreference = "Continue"
$failed = $false

Write-Host "🔍 Running XAMPP Deployment Health Verification..." -ForegroundColor Cyan

# Test 1: Apache Frontend Root
try {
    $res = Invoke-WebRequest -Uri "http://localhost:8088/" -UseBasicParsing -TimeoutSec 5
    if ($res.StatusCode -eq 200 -and $res.Content -match 'id="root"') {
        Write-Host "  ✓ [PASS] Apache Frontend serving index.html on port 8088 (HTTP 200)" -ForegroundColor Green
    } else {
        Write-Host "  ✗ [FAIL] Frontend returned status $($res.StatusCode)" -ForegroundColor Red
        $failed = $true
    }
} catch {
    Write-Host "  ✗ [FAIL] Could not connect to http://localhost:8088/: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}

# Test 2: Deep-Route SPA Fallback
try {
    $res = Invoke-WebRequest -Uri "http://localhost:8088/channels/@me" -UseBasicParsing -TimeoutSec 5
    if ($res.StatusCode -eq 200 -and $res.Content -match 'id="root"') {
        Write-Host "  ✓ [PASS] Client-side SPA routing fallback (/channels/@me) resolves cleanly (HTTP 200)" -ForegroundColor Green
    } else {
        Write-Host "  ✗ [FAIL] SPA fallback failed with status $($res.StatusCode)" -ForegroundColor Red
        $failed = $true
    }
} catch {
    Write-Host "  ✗ [FAIL] SPA fallback connection error: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}

# Test 3: Reverse Proxy - Express Health Endpoint
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8088/api/health" -TimeoutSec 5
    if ($health.status -eq "healthy") {
        Write-Host "  ✓ [PASS] Reverse proxy to Express API working (status: $($health.status), uptime: $([math]::Round($health.uptime, 1))s)" -ForegroundColor Green
    } else {
        Write-Host "  ✗ [FAIL] Backend health reported: $($health.status)" -ForegroundColor Red
        $failed = $true
    }
} catch {
    Write-Host "  ✗ [FAIL] Reverse proxy /api/health failed: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}

# Test 4: Reverse Proxy - PostgreSQL Database Readiness
try {
    $ready = Invoke-RestMethod -Uri "http://localhost:8088/api/ready" -TimeoutSec 5
    if ($ready.status -eq "ready" -and $ready.database -eq "connected") {
        Write-Host "  ✓ [PASS] Database connectivity through Apache verified (database: connected)" -ForegroundColor Green
    } else {
        Write-Host "  ✗ [FAIL] Database readiness check failed: $($ready.status)" -ForegroundColor Red
        $failed = $true
    }
} catch {
    Write-Host "  ✗ [FAIL] Database readiness check failed: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}

# Test 5: Reverse Proxy - Socket.IO Handshake
try {
    $socketRes = Invoke-WebRequest -Uri "http://localhost:8088/socket.io/?EIO=4&transport=polling" -UseBasicParsing -TimeoutSec 5
    if ($socketRes.StatusCode -eq 200 -and $socketRes.Content -match '0\{"sid"') {
        Write-Host "  ✓ [PASS] Socket.IO reverse proxy transport handshake confirmed" -ForegroundColor Green
    } else {
        Write-Host "  ✗ [FAIL] Socket.IO handshake returned status $($socketRes.StatusCode)" -ForegroundColor Red
        $failed = $true
    }
} catch {
    Write-Host "  ✗ [FAIL] Socket.IO reverse proxy failed: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}

# Test 6: Security Headers
try {
    $headers = (Invoke-WebRequest -Uri "http://localhost:8088/" -UseBasicParsing -Method Head).Headers
    $hasNoSniff = $headers["X-Content-Type-Options"] -eq "nosniff"
    $hasSameOrigin = $headers["X-Frame-Options"] -eq "SAMEORIGIN"
    if ($hasNoSniff -and $hasSameOrigin) {
        Write-Host "  ✓ [PASS] Apache security headers confirmed (X-Content-Type-Options, X-Frame-Options)" -ForegroundColor Green
    } else {
        Write-Host "  ! [WARN] Security headers partially set" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ! [WARN] Could not inspect headers" -ForegroundColor Yellow
}

if ($failed) {
    Write-Host "`n❌ One or more verification checks FAILED." -ForegroundColor Red
    exit 1
} else {
    Write-Host "`n✅ All XAMPP deployment verification checks PASSED!" -ForegroundColor Green
    exit 0
}

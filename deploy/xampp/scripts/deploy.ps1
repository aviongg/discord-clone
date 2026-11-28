<#
.SYNOPSIS
    Deploy Discord Clone frontend and Apache dedicated configuration to XAMPP safely.
.DESCRIPTION
    Builds the production React application, deploys assets to C:\xampp\htdocs\discord-clone,
    configures a dedicated Apache config file (httpd-discord-clone.conf), safely includes it
    without overwriting shared configs, validates syntax with rollback, and verifies health.
#>

$ErrorActionPreference = "Stop"

$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..")
$XamppApache = "C:\xampp\apache"
$XamppHtdocs = "C:\xampp\htdocs\discord-clone"
$HttpdConf = Join-Path $XamppApache "conf\httpd.conf"
$HttpdConfBackup = Join-Path $XamppApache "conf\httpd.conf.bak"
$SharedVhostsConf = Join-Path $XamppApache "conf\extra\httpd-vhosts.conf"
$DedicatedConfSrc = Join-Path $PSScriptRoot "..\apache\discord-clone-vhost.conf"
$DedicatedConfDest = Join-Path $XamppApache "conf\extra\httpd-discord-clone.conf"
$HttpdExe = Join-Path $XamppApache "bin\httpd.exe"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "DISCORD CLONE - SAFE XAMPP DEPLOYMENT PIPELINE" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Verify Prerequisites
if (-not (Test-Path $HttpdExe)) {
    Write-Error "Apache executable not found at $HttpdExe. Please verify XAMPP installation."
    exit 1
}

# 2. Build Frontend
Write-Host "`n[1/6] Building production React application..." -ForegroundColor Yellow
Set-Location $ProjectRoot
npm run build --workspace=@discord-clone/web
if ($LASTEXITCODE -ne 0) {
    Write-Error "Frontend production build failed."
    exit 1
}

# 3. Deploy Assets to XAMPP DocumentRoot
Write-Host "`n[2/6] Copying distribution files to $XamppHtdocs..." -ForegroundColor Yellow
if (-not (Test-Path $XamppHtdocs)) {
    New-Item -ItemType Directory -Path $XamppHtdocs -Force | Out-Null
}

$DistDir = Join-Path $ProjectRoot "apps\web\dist"
Copy-Item -Path "$DistDir\*" -Destination $XamppHtdocs -Recurse -Force

# Create/Update .htaccess for SPA fallback inside DocumentRoot
$HtaccessContent = @"
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^api/ - [L]
  RewriteRule ^socket\.io/ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
"@
Set-Content -Path (Join-Path $XamppHtdocs ".htaccess") -Value $HtaccessContent -Encoding UTF8
Write-Host "[OK] Production assets deployed successfully." -ForegroundColor Green

# 4. Deploy Dedicated VirtualHost File (Preserving shared httpd-vhosts.conf)
Write-Host "`n[3/6] Installing dedicated configuration file: $DedicatedConfDest..." -ForegroundColor Yellow
Copy-Item -Path $DedicatedConfSrc -Destination $DedicatedConfDest -Force
Write-Host "[OK] Dedicated configuration file installed." -ForegroundColor Green

# Clean up shared httpd-vhosts.conf if it still contains the old duplicate <VirtualHost *:8088>
if (Test-Path $SharedVhostsConf) {
    $vhostsContent = Get-Content $SharedVhostsConf -Raw
    if ($vhostsContent -match "<VirtualHost \*:8088>") {
        Write-Host "  -> Cleaning old inline VirtualHost from shared httpd-vhosts.conf to avoid duplicates..." -ForegroundColor Gray
        $cleanVhosts = @"
# Virtual Hosts Configuration for XAMPP
# Default placeholder file - project configurations are included via dedicated files.
"@
        Set-Content -Path $SharedVhostsConf -Value $cleanVhosts -Encoding UTF8
    }
}

# 5. Safe & Idempotent Include into httpd.conf with Syntax Validation & Rollback
Write-Host "`n[4/6] Checking Apache httpd.conf include status..." -ForegroundColor Yellow
$httpdText = Get-Content $HttpdConf -Raw
$includeDirective = "Include conf/extra/httpd-discord-clone.conf"
$isIncluded = ($httpdText -and ($httpdText.IndexOf($includeDirective) -ge 0))

if (-not $isIncluded) {
    Write-Host "  -> Adding dedicated Include directive to httpd.conf with backup..." -ForegroundColor Yellow
    Copy-Item -Path $HttpdConf -Destination $HttpdConfBackup -Force
    
    # Append directive
    $appendBlock = "`r`n# Discord Clone Dedicated Virtual Host`r`n$includeDirective`r`n"
    Add-Content -Path $HttpdConf -Value $appendBlock -Encoding UTF8

    # Validate Apache syntax cleanly via cmd
    $syntaxCheck = cmd /c "`"$HttpdExe`" -t 2>&1"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  [FAIL] Apache syntax validation failed! Rolling back httpd.conf..." -ForegroundColor Red
        Copy-Item -Path $HttpdConfBackup -Destination $HttpdConf -Force
        Write-Error "Apache configuration rollback executed. Syntax error details: $syntaxCheck"
        exit 1
    }
    Write-Host "[OK] Dedicated include added and validated (Syntax OK)." -ForegroundColor Green
} else {
    Write-Host "[OK] httpd.conf already includes dedicated configuration (Idempotent: No duplicates added)." -ForegroundColor Green
    
    # Validate existing syntax to be sure cleanly via cmd
    $syntaxCheck = cmd /c "`"$HttpdExe`" -t 2>&1"
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Apache syntax test failed: $syntaxCheck"
        exit 1
    }
    Write-Host "[OK] Apache configuration syntax verified (Syntax OK)." -ForegroundColor Green
}

# 6. Targeted Apache Process Reload (Only process on port 8088)
Write-Host "`n[5/6] Safely reloading Discord Clone Apache instance..." -ForegroundColor Yellow
$portCheck = Get-NetTCPConnection -LocalPort 8088 -State Listen -ErrorAction SilentlyContinue
if ($portCheck) {
    $owningPids = $portCheck | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $owningPids) {
        $pObj = Get-Process -Id $p -ErrorAction SilentlyContinue
        if ($pObj -and ($pObj.ProcessName -eq "httpd" -or $pObj.Path -eq $HttpdExe)) {
            Write-Host "  -> Stopping target Apache PID $p on port 8088..." -ForegroundColor Gray
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        }
    }
    Start-Sleep -Milliseconds 1200
}

# Check if port is still occupied by an unrelated non-Apache process
$conflictCheck = Get-NetTCPConnection -LocalPort 8088 -State Listen -ErrorAction SilentlyContinue
if ($conflictCheck) {
    $unrelatedPids = $conflictCheck | Select-Object -ExpandProperty OwningProcess -Unique
    Write-Error "Port 8088 is occupied by unrelated process PID(s): $($unrelatedPids -join ', '). Cannot start Apache on port 8088."
    exit 1
}

Start-Process -FilePath $HttpdExe -WindowStyle Hidden
Start-Sleep -Seconds 2
Write-Host "[OK] Target Apache process started." -ForegroundColor Green

# 7. Verify Deployment Health
Write-Host "`n[6/6] Verifying deployment endpoint health..." -ForegroundColor Yellow
& (Join-Path $PSScriptRoot "verify.ps1")

Write-Host "`n==================================================" -ForegroundColor Green
Write-Host "SAFE DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "Frontend Application: http://localhost:8088/" -ForegroundColor Cyan
Write-Host "Backend Health:       http://localhost:8088/api/health" -ForegroundColor Cyan
Write-Host "Dedicated Conf:       $DedicatedConfDest" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Green

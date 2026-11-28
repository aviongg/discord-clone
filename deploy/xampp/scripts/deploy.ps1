<#
.SYNOPSIS
    Deploy Discord Clone frontend and Apache VirtualHost configuration to XAMPP.
.DESCRIPTION
    Builds the production React application, deploys assets to C:\xampp\htdocs\discord-clone,
    configures Apache vhost on port 8088, and verifies reverse proxy health.
#>

$ErrorActionPreference = "Stop"

$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..")
$XamppApache = "C:\xampp\apache"
$XamppHtdocs = "C:\xampp\htdocs\discord-clone"
$VhostConfSrc = Join-Path $PSScriptRoot "..\apache\discord-clone-vhost.conf"
$VhostConfDest = Join-Path $XamppApache "conf\extra\httpd-vhosts.conf"
$HttpdExe = Join-Path $XamppApache "bin\httpd.exe"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "🚀 DISCORD CLONE - XAMPP APACHE PRODUCTION DEPLOY" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Verify Prerequisites
if (-not (Test-Path $HttpdExe)) {
    Write-Error "Apache executable not found at $HttpdExe. Please install or extract Apache to C:\xampp\apache."
    exit 1
}

# 2. Build Frontend
Write-Host "`n📦 [1/5] Building production React application..." -ForegroundColor Yellow
Set-Location $ProjectRoot
npm run build --workspace=@discord-clone/web
if ($LASTEXITCODE -ne 0) {
    Write-Error "Frontend production build failed."
    exit 1
}

# 3. Deploy Assets to XAMPP DocumentRoot
Write-Host "`n📂 [2/5] Copying distribution files to $XamppHtdocs..." -ForegroundColor Yellow
if (-not (Test-Path $XamppHtdocs)) {
    New-Item -ItemType Directory -Path $XamppHtdocs -Force | Out-Null
}

$DistDir = Join-Path $ProjectRoot "apps\web\dist"
Copy-Item -Path "$DistDir\*" -Destination $XamppHtdocs -Recurse -Force

# Create .htaccess for SPA fallback inside DocumentRoot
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
Write-Host "✓ Production assets deployed successfully." -ForegroundColor Green

# 4. Synchronize VirtualHost Configuration
Write-Host "`n⚙️  [3/5] Configuring Apache VirtualHost..." -ForegroundColor Yellow
Copy-Item -Path $VhostConfSrc -Destination $VhostConfDest -Force

# Test Apache Configuration Syntax
$syntaxCheck = & $HttpdExe -t 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "Apache configuration test failed: $syntaxCheck"
    exit 1
}
Write-Host "✓ Apache configuration validated (Syntax OK)." -ForegroundColor Green

# 5. Restart or Start Apache
Write-Host "`n🔄 [4/5] Reloading Apache HTTP Server..." -ForegroundColor Yellow
$apacheProc = Get-Process -Name "httpd" -ErrorAction SilentlyContinue
if ($apacheProc) {
    Stop-Process -Name "httpd" -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}
Start-Process -FilePath $HttpdExe -WindowStyle Hidden
Start-Sleep -Seconds 2

# 6. Verify Deployment Health
Write-Host "`n🔍 [5/5] Verifying XAMPP Apache endpoint health..." -ForegroundColor Yellow
& (Join-Path $PSScriptRoot "verify.ps1")

Write-Host "`n==================================================" -ForegroundColor Green
Write-Host "🎉 DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "Application URL: http://localhost:8088/" -ForegroundColor Cyan
Write-Host "Backend API:     http://localhost:8088/api/health" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Green

param(
    [string]$Version = "1.1.2",
    [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$OutputRoot = ""
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($OutputRoot)) {
    $OutputRoot = Join-Path $RepoRoot "handover-package"
}
$StageDir = Join-Path $OutputRoot "AERVYN-ECHOES-OF-TIME-v$Version"
$ZipPath = Join-Path $OutputRoot "AERVYN-Echoes-of-Time-v$Version-Commercial.zip"

Write-Host "[AERVYN] Building clean commercial buyer source package v$Version..."

if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null

# 1. Copy root metadata files
foreach ($rootFile in @(".gitignore", "LICENSE-INFO.md", "README.md", "CHANGELOG.md", "RELEASE_MANIFEST.md", "AERVYN_RELEASE_MANIFEST.json")) {
    $src = Join-Path $RepoRoot $rootFile
    if (Test-Path $src) { Copy-Item $src (Join-Path $StageDir $rootFile) }
}

# 2. Copy sanitized Backend (strictly excluding .env, vendor, logs, cache, uploads, sqlite, keys)
$BackendDest = Join-Path $StageDir "backend"
New-Item -ItemType Directory -Force -Path $BackendDest | Out-Null
$null = robocopy (Join-Path $RepoRoot "backend") $BackendDest /E `
    /XD "vendor" "node_modules" ".git" "storage\logs" "storage\framework\cache\data" "storage\framework\sessions" "storage\framework\views" "public\uploads" "bootstrap\cache" `
    /XF ".env" ".env.*" "*.log" "*.key" "*.pem" "*.p12" "*.sqlite" ".phpunit.result.cache" "database.sqlite"
if ($LASTEXITCODE -ge 8) { throw "Robocopy backend failed with exit code $LASTEXITCODE" }

# Re-create empty writable placeholder directories & keep .env.example & .htaccess
Copy-Item (Join-Path $RepoRoot "backend\.env.example") (Join-Path $BackendDest ".env.example") -Force
if (Test-Path (Join-Path $RepoRoot "backend\public\uploads\.htaccess")) {
    New-Item -ItemType Directory -Force -Path (Join-Path $BackendDest "public\uploads") | Out-Null
    Copy-Item (Join-Path $RepoRoot "backend\public\uploads\.htaccess") (Join-Path $BackendDest "public\uploads\.htaccess") -Force
}
foreach ($emptyDir in @(
    "bootstrap\cache",
    "public\uploads\branding",
    "storage\app\public",
    "storage\framework\cache\data",
    "storage\framework\sessions",
    "storage\framework\views",
    "storage\logs"
)) {
    $d = Join-Path $BackendDest $emptyDir
    New-Item -ItemType Directory -Force -Path $d | Out-Null
    Set-Content -Path (Join-Path $d ".gitkeep") -Value "" -NoNewline
}

# 3. Copy sanitized Frontend (strictly excluding .env, node_modules, dist, dev cache, and unused Vite starter leftovers)
$FrontendDest = Join-Path $StageDir "frontend"
New-Item -ItemType Directory -Force -Path $FrontendDest | Out-Null
$null = robocopy (Join-Path $RepoRoot "frontend") $FrontendDest /E `
    /XD "node_modules" "dist" "dist-ssr" ".vite" ".git" `
    /XF ".env" ".env.local" ".env.production" "*.log" "favicon.svg" "icons.svg" "hero.png" "react.svg" "vite.svg"
if ($LASTEXITCODE -ge 8) { throw "Robocopy frontend failed with exit code $LASTEXITCODE" }

Copy-Item (Join-Path $RepoRoot "frontend\.env.example") (Join-Path $FrontendDest ".env.example") -Force
if (Test-Path (Join-Path $RepoRoot "frontend\.env.production.example")) {
    Copy-Item (Join-Path $RepoRoot "frontend\.env.production.example") (Join-Path $FrontendDest ".env.production.example") -Force
}

# 4. Copy deployment templates, scripts, and complete DOCUMENTATION + docs + PDFs + Contracts
foreach ($folder in @("deployment", "scripts", "DOCUMENTATION", "docs")) {
    $srcFolder = Join-Path $RepoRoot $folder
    if (Test-Path $srcFolder) {
        $dest = Join-Path $StageDir $folder
        New-Item -ItemType Directory -Force -Path $dest | Out-Null
        $null = robocopy $srcFolder $dest /E /XD ".git" /XF "*.log"
        if ($LASTEXITCODE -ge 8) { throw "Robocopy $folder failed with exit code $LASTEXITCODE" }
    }
}

# 5. Generate Release Manifest & Version Descriptor
$Manifest = [ordered]@{
    product = "AERVYN: ECHOES OF TIME"
    tagline = "CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE."
    version = $Version
    packaged_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    official_logo = "frontend/public/assets/aervyn-logo.png"
    included_directories = @("backend", "frontend", "deployment", "scripts", "DOCUMENTATION")
    excluded_items = @(
        "backend/.env & secret tokens",
        "frontend/.env local files",
        "backend/vendor/",
        "frontend/node_modules/",
        "frontend/dist/",
        "backend/storage/logs/*.log",
        "backend/public/uploads/*",
        "real database dumps & player data"
    )
    asset_audit_file = "DOCUMENTATION/THIRD_PARTY_ASSET_LICENSE_AUDIT.md"
    dependency_manifest_file = "DOCUMENTATION/DEPENDENCY_LICENSE_MANIFEST.md"
    agreement_template = "DOCUMENTATION/contracts/AERVYN_COMMERCIAL_AGREEMENT_TEMPLATE.docx"
    buyer_pdfs_directory = "DOCUMENTATION/buyer-handover-pdfs/"
}
$Manifest | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $StageDir "RELEASE_MANIFEST.json") -Encoding UTF8

# 6. Build ZIP Archive via built-in tar.exe (-a -c -f)
Push-Location $OutputRoot
try {
    & tar.exe -a -c -f $ZipPath "AERVYN-ECHOES-OF-TIME-v$Version"
    if ($LASTEXITCODE -ne 0) { throw "Archive creation failed." }
} finally {
    Pop-Location
}

$FileCount = (Get-ChildItem -Recurse -File $StageDir).Count
$ZipBytes = (Get-Item $ZipPath).Length
Write-Host "[SUCCESS] Clean source directory: $StageDir ($FileCount files)"
Write-Host "[SUCCESS] Commercial ZIP archive: $ZipPath ($ZipBytes bytes)"

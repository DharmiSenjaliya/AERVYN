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
$RootHandover = Join-Path $RepoRoot "docs\buyer\HANDOVER_MANIFEST.md"
if (Test-Path $RootHandover) {
    Copy-Item $RootHandover (Join-Path $StageDir "HANDOVER_MANIFEST.md")
}

# 2. Copy sanitized Backend (strictly excluding .env, vendor, logs, cache, uploads, sqlite, keys)
$BackendDest = Join-Path $StageDir "backend"
New-Item -ItemType Directory -Force -Path $BackendDest | Out-Null
$null = robocopy (Join-Path $RepoRoot "backend") $BackendDest /E `
    /XD "vendor" "node_modules" ".git" "privacy_exports" "support_attachments" (Join-Path $RepoRoot "backend\storage\logs") (Join-Path $RepoRoot "backend\storage\framework\cache\data") (Join-Path $RepoRoot "backend\storage\framework\sessions") (Join-Path $RepoRoot "backend\storage\framework\views") (Join-Path $RepoRoot "backend\storage\app\private") (Join-Path $RepoRoot "backend\public\uploads") (Join-Path $RepoRoot "backend\bootstrap\cache") `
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
    handover_manifest_file = "HANDOVER_MANIFEST.md"
    checksums_file = "docs/buyer/CHECKSUMS.txt"
    commercial_status_file = "docs/FINAL_COMMERCIAL_STATUS.md"
}
$Manifest | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $StageDir "RELEASE_MANIFEST.json") -Encoding UTF8

# 5B. Generate real SHA-256 Checksums for major deliverables into docs/buyer/CHECKSUMS.txt (both stage & repo)
$ChecksumTargets = @(
    "README.md",
    "CHANGELOG.md",
    "RELEASE_MANIFEST.md",
    "RELEASE_MANIFEST.json",
    "AERVYN_RELEASE_MANIFEST.json",
    "HANDOVER_MANIFEST.md",
    "LICENSE-INFO.md",
    "backend/composer.json",
    "backend/composer.lock",
    "backend/.env.example",
    "backend/routes/api.php",
    "frontend/package.json",
    "frontend/package-lock.json",
    "frontend/.env.example",
    "frontend/.env.production.example",
    "frontend/public/assets/aervyn-logo.png",
    "scripts/package-buyer-release.ps1",
    "scripts/backup-db.sh",
    "scripts/backup-db.bat",
    "docs/FINAL_COMMERCIAL_STATUS.md",
    "docs/FINAL_DELIVERY_READINESS.md",
    "docs/FINAL_DISASTER_RECOVERY_STATUS.md",
    "docs/FINAL_PRIVACY_GOVERNANCE_STATUS.md",
    "docs/operations/DISASTER_RECOVERY.md",
    "docs/operations/COMPATIBILITY_MATRIX.md",
    "docs/privacy/DATA_INVENTORY.md",
    "docs/privacy/PRIVACY_POLICY.md",
    "docs/privacy/DATA_BREACH_RESPONSE.md",
    "docs/buyer/HANDOVER_MANIFEST.md",
    "docs/buyer/BUYER_ACCEPTANCE_CHECKLIST.md",
    "docs/buyer/THIRD_PARTY_ASSET_LICENSES.md",
    "DOCUMENTATION/contracts/AERVYN_COMMERCIAL_AGREEMENT_TEMPLATE.docx"
)
$ChecksumLines = @(
    "# AERVYN: ECHOES OF TIME — Commercial Package SHA-256 Checksums",
    "# Version: $Version",
    "# Generated UTC: $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))",
    ""
)
foreach ($rel in $ChecksumTargets) {
    $full = Join-Path $StageDir ($rel -replace '/', '\')
    if (Test-Path $full) {
        $hash = (Get-FileHash -Path $full -Algorithm SHA256).Hash.ToLowerInvariant()
        $ChecksumLines += "$hash  $rel"
    }
}
$StageChecksumPath = Join-Path $StageDir "docs\buyer\CHECKSUMS.txt"
Set-Content -Path $StageChecksumPath -Value ($ChecksumLines -join "`r`n") -Encoding UTF8
$RepoChecksumPath = Join-Path $RepoRoot "docs\buyer\CHECKSUMS.txt"
if (Test-Path (Split-Path -Parent $RepoChecksumPath)) {
    Copy-Item $StageChecksumPath $RepoChecksumPath -Force
}

# 6. Build ZIP Archive via native .NET ZipFile (100% standard PKZIP compatibility)
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
[System.IO.Compression.ZipFile]::CreateFromDirectory($StageDir, $ZipPath, [System.IO.Compression.CompressionLevel]::Optimal, $true)

$ZipHash = (Get-FileHash -Path $ZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -Path ($ZipPath + ".sha256") -Value "$ZipHash  $(Split-Path -Leaf $ZipPath)" -Encoding UTF8
Write-Host "[SUCCESS] ZIP SHA-256: $ZipHash"

$FileCount = (Get-ChildItem -Recurse -File $StageDir).Count
$ZipBytes = (Get-Item $ZipPath).Length
Write-Host "[SUCCESS] Clean source directory: $StageDir ($FileCount files)"
Write-Host "[SUCCESS] Commercial ZIP archive: $ZipPath ($ZipBytes bytes)"

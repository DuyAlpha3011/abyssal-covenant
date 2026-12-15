$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "_common.ps1")

$RootDir = Get-AbyssalRepoRoot -ScriptDir $PSScriptRoot
$PackDir = Join-Path $RootDir "pack"
$DistDir = Join-Path $RootDir "dist"
$CacheDir = Join-Path $RootDir ".cache\packwiz"
$PackwizExe = Join-Path $RootDir "tools\bin\packwiz.exe"

if (!(Test-Path $PackwizExe)) {
    throw "packwiz.exe not found at $PackwizExe"
}

New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
New-Item -ItemType Directory -Path $CacheDir -Force | Out-Null

$PackToml = Get-Content (Join-Path $PackDir "pack.toml") -Raw
if ($PackToml -match 'version\s*=\s*"([^"]+)"') { $Ver = $Matches[1] } else { $Ver = "0.1.0" }

$MrOut = Join-Path $DistDir "abyssal-covenant-$Ver.mrpack"
$CfOut = Join-Path $DistDir "abyssal-covenant-$Ver.zip"

Push-Location $PackDir
try {
    Write-Host "Refreshing packwiz index..."
    & $PackwizExe --cache $CacheDir refresh
    if ($LASTEXITCODE -ne 0) { throw "packwiz refresh failed" }

    Write-Host "Exporting Modrinth .mrpack to $MrOut..."
    & $PackwizExe --cache $CacheDir mr export -o $MrOut
    if ($LASTEXITCODE -ne 0) { throw "packwiz mr export failed" }

    Write-Host "Exporting CurseForge .zip to $CfOut..."
    & $PackwizExe --cache $CacheDir cf export -o $CfOut
    if ($LASTEXITCODE -ne 0) { throw "packwiz cf export failed" }
} finally {
    Pop-Location
}

Get-ChildItem $DistDir | Select-Object Name, Length, LastWriteTime

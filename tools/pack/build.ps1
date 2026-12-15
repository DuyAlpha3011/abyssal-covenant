$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Resolve-Path (Join-Path $ScriptDir "..\..")
$PackDir = Join-Path $RootDir "pack"
$DistDir = Join-Path $RootDir "dist"
$PackwizExe = Join-Path $RootDir "tools\bin\packwiz.exe"

if (!(Test-Path $PackwizExe)) {
    throw "packwiz.exe not found at $PackwizExe"
}

New-Item -ItemType Directory -Path $DistDir -Force | Out-Null

$PackToml = Get-Content (Join-Path $PackDir "pack.toml") -Raw
if ($PackToml -match 'version\s*=\s*"([^"]+)"') { $Ver = $Matches[1] } else { $Ver = "0.1.0" }

$MrOut = Join-Path $DistDir "abyssal-covenant-$Ver.mrpack"
$CfOut = Join-Path $DistDir "abyssal-covenant-$Ver.zip"

Push-Location $PackDir
try {
    Write-Host "Refreshing packwiz index..."
    & $PackwizExe refresh
    if ($LASTEXITCODE -ne 0) { throw "packwiz refresh failed" }

    Write-Host "Exporting Modrinth .mrpack to $MrOut..."
    & $PackwizExe mr export -o $MrOut
    if ($LASTEXITCODE -ne 0) { throw "packwiz mr export failed" }

    Write-Host "Exporting CurseForge .zip to $CfOut..."
    & $PackwizExe cf export -o $CfOut
    if ($LASTEXITCODE -ne 0) { throw "packwiz cf export failed" }
} finally {
    Pop-Location
}

Get-ChildItem $DistDir | Select-Object Name, Length, LastWriteTime

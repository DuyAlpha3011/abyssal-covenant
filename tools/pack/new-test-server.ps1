param(
    [Parameter(Mandatory = $true)]
    [string]$Dest,

    [Parameter(Mandatory = $true)]
    [int]$Port,

    [string]$JavaExe
)

$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "_common.ps1")

$RootDir = Get-AbyssalRepoRoot -ScriptDir $PSScriptRoot
$PackDir = Join-Path $RootDir "pack"
$BinDir = Join-Path $RootDir "tools\bin"
$PackwizExe = Join-Path $BinDir "packwiz.exe"
$BootstrapJar = Join-Path $BinDir "packwiz-installer-bootstrap.jar"

$Java17 = Resolve-Java17 -OverridePath $JavaExe
Write-Host "Using Java 17: $Java17"
if (!(Test-Path $PackwizExe)) {
    throw "packwiz.exe not found at $PackwizExe"
}
if (!(Test-Path $BootstrapJar)) {
    throw "packwiz-installer-bootstrap.jar not found at $BootstrapJar"
}

$PackToml = Get-Content (Join-Path $PackDir "pack.toml") -Raw
if ($PackToml -match 'minecraft\s*=\s*"([^"]+)"') { $McVer = $Matches[1] } else { throw "Cannot parse minecraft version from pack.toml" }
if ($PackToml -match 'forge\s*=\s*"([^"]+)"') { $ForgeVer = $Matches[1] } else { throw "Cannot parse forge version from pack.toml" }

$FullDest = [System.IO.Path]::GetFullPath($Dest)
New-Item -ItemType Directory -Path $FullDest -Force | Out-Null

$WinArgs = Join-Path $FullDest "libraries\net\minecraftforge\forge\$McVer-$ForgeVer\win_args.txt"
if (!(Test-Path $WinArgs)) {
    $InstallerName = "forge-$McVer-$ForgeVer-installer.jar"
    $InstallerPath = Join-Path $BinDir $InstallerName
    if (!(Test-Path $InstallerPath)) {
        $ForgeUrl = "https://maven.minecraftforge.net/net/minecraftforge/forge/$McVer-$ForgeVer/$InstallerName"
        Write-Host "Downloading Forge $McVer-$ForgeVer installer..."
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $ForgeUrl -OutFile $InstallerPath -UseBasicParsing
    }
    Write-Host "Installing Forge server into $FullDest..."
    $proc = Start-Process -FilePath $Java17 -ArgumentList @("-jar", "`"$InstallerPath`"", "--installServer", "`"$FullDest`"") -Wait -PassThru -NoNewWindow
    if ($proc.ExitCode -ne 0) {
        throw "Forge server installation failed with exit code $($proc.ExitCode)"
    }
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Join-Path $FullDest "eula.txt"), "eula=true`n", $Utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $FullDest "user_jvm_args.txt"), "-Xmx3G`n-Xms1G`n", $Utf8NoBom)

$ServerProps = @"
server-port=$Port
online-mode=false
pvp=false
max-players=8
level-name=world
max-tick-time=120000
enable-command-block=true
motd=Abyssal Covenant Test Server
"@
[System.IO.File]::WriteAllText((Join-Path $FullDest "server.properties"), $ServerProps, $Utf8NoBom)

# Pick a free TCP port for local packwiz serve
$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$ServePort = $listener.LocalEndpoint.Port
$listener.Stop()

# Stage pack.toml + mods/ in a temporary directory so concurrent runs never race on R\pack\index.toml
$StageDir = Join-Path ([System.IO.Path]::GetTempPath()) ("abyssal-pw-stage-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $StageDir -Force | Out-Null
Copy-Item (Join-Path $PackDir "pack.toml") $StageDir -Force
Copy-Item (Join-Path $PackDir "index.toml") $StageDir -Force
if (Test-Path (Join-Path $PackDir ".packwizignore")) {
    Copy-Item (Join-Path $PackDir ".packwizignore") $StageDir -Force
}
Copy-Item (Join-Path $PackDir "mods") (Join-Path $StageDir "mods") -Recurse -Force
Push-Location $StageDir
try {
    $pwOut = & $PackwizExe refresh 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Staged packwiz refresh failed: $pwOut" }
} finally {
    Pop-Location
}

Write-Host "Starting temporary packwiz serve on port $ServePort..."
$serveProc = Start-Process -FilePath $PackwizExe -ArgumentList @("serve", "-p", "$ServePort", "-r=false") -WorkingDirectory $StageDir -PassThru -WindowStyle Hidden
try {
    Start-Sleep -Seconds 2
    Write-Host "Syncing server mods via packwiz-installer-bootstrap..."
    Push-Location $FullDest
    try {
        & $Java17 -jar $BootstrapJar -g -s server "http://127.0.0.1:$ServePort/pack.toml"
        if ($LASTEXITCODE -ne 0) {
            throw "packwiz-installer-bootstrap failed with exit code $LASTEXITCODE"
        }
    } finally {
        Pop-Location
    }
} finally {
    if ($serveProc -and !$serveProc.HasExited) {
        Stop-Process -Id $serveProc.Id -Force -ErrorAction SilentlyContinue
    }
    Remove-Item $StageDir -Recurse -Force -ErrorAction SilentlyContinue
}

# Overlay live workspace config, defaultconfigs, and kubejs so uncommitted/unindexed edits are always tested
foreach ($sub in @("config", "defaultconfigs", "kubejs")) {
    $src = Join-Path $PackDir $sub
    $dst = Join-Path $FullDest $sub
    if (Test-Path $src) {
        if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
        Copy-Item -Path $src -Destination $dst -Recurse -Force
    }
}

Write-Host "Test server ready at $FullDest (port $Port, Forge $McVer-$ForgeVer)."

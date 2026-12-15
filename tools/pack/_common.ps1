# Shared portable helpers for Abyssal Covenant pack tooling (Windows PowerShell 5.1)

function Get-AbyssalRepoRoot {
    param(
        [string]$ScriptDir
    )
    if (-not $ScriptDir) {
        $ScriptDir = $PSScriptRoot
    }
    return (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
}

function Get-JavaMajorVersion {
    param(
        [Parameter(Mandatory = $true)]
        [string]$JavaExe
    )
    try {
        if (!(Test-Path -LiteralPath $JavaExe)) { return $null }
    } catch {
        return $null
    }

    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $JavaExe
        $psi.Arguments = "-version"
        $psi.UseShellExecute = $false
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.CreateNoWindow = $true

        $p = New-Object System.Diagnostics.Process
        $p.StartInfo = $psi
        [void]$p.Start()
        $out = $p.StandardOutput.ReadToEnd()
        $err = $p.StandardError.ReadToEnd()
        [void]$p.WaitForExit(10000)
        $text = "$out`n$err"
        if ($text -match 'version\s+"(\d+)(?:\.(\d+))?') {
            $major = [int]$Matches[1]
            if ($major -eq 1 -and $Matches[2]) {
                return [int]$Matches[2]
            }
            return $major
        }
    } catch {
        return $null
    }
    return $null
}

function Resolve-Java17 {
    param(
        [string]$OverridePath
    )

    $candidates = New-Object System.Collections.Generic.List[string]

    if ($OverridePath) {
        $candidates.Add($OverridePath)
    }
    if ($env:ABYSSAL_JAVA17) {
        $candidates.Add($env:ABYSSAL_JAVA17)
    }
    if ($env:JAVA_HOME) {
        $candidates.Add((Join-Path $env:JAVA_HOME "bin\java.exe"))
    }
    if ($env:APPDATA) {
        $candidates.Add((Join-Path $env:APPDATA "PrismLauncher\java\java-runtime-gamma\bin\java.exe"))
        $prismJavaRoot = Join-Path $env:APPDATA "PrismLauncher\java"
        try {
            if (Test-Path -LiteralPath $prismJavaRoot) {
                Get-ChildItem -LiteralPath $prismJavaRoot -Directory -ErrorAction SilentlyContinue | ForEach-Object {
                    $candidates.Add((Join-Path $_.FullName "bin\java.exe"))
                }
            }
        } catch {}
    }

    $searchRoots = New-Object System.Collections.Generic.List[string]
    if ($env:LOCALAPPDATA) {
        $searchRoots.Add((Join-Path $env:LOCALAPPDATA "Packages\Microsoft.4297127D64EC6_8wekyb3d8bbwe\LocalCache\Local\runtime"))
    }
    if ($env:ProgramFiles) {
        $searchRoots.Add((Join-Path $env:ProgramFiles "Eclipse Adoptium"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "Java"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "Microsoft"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "AdoptOpenJDK"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "Zulu"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "BellSoft"))
        $searchRoots.Add((Join-Path $env:ProgramFiles "Amazon Corretto"))
    }
    if (${env:ProgramFiles(x86)}) {
        $searchRoots.Add((Join-Path ${env:ProgramFiles(x86)} "Minecraft Launcher\runtime"))
    }
    if ($env:USERPROFILE) {
        $searchRoots.Add((Join-Path $env:USERPROFILE ".jdks"))
        $searchRoots.Add((Join-Path $env:USERPROFILE "scoop\apps"))
    }

    foreach ($root in $searchRoots) {
        try {
            if ($root -and (Test-Path -LiteralPath $root)) {
                Get-ChildItem -LiteralPath $root -Recurse -Filter "java.exe" -ErrorAction SilentlyContinue | ForEach-Object {
                    $candidates.Add($_.FullName)
                }
            }
        } catch {}
    }

    try {
        $cmd = Get-Command java -ErrorAction SilentlyContinue
        if ($cmd -and $cmd.Source) {
            $candidates.Add($cmd.Source)
        }
    } catch {}

    $seen = @{}
    foreach ($cand in $candidates) {
        if (-not $cand) { continue }
        $key = $cand.ToLowerInvariant()
        if ($seen.ContainsKey($key)) { continue }
        $seen[$key] = $true

        $major = Get-JavaMajorVersion -JavaExe $cand
        if ($major -eq 17) {
            return $cand
        }
    }

    throw "Java 17 (required for Minecraft 1.20.1 Forge) was not found. Checked -JavaExe, `$env:ABYSSAL_JAVA17, `$env:JAVA_HOME, PrismLauncher runtimes, standard Windows JDK folders, and PATH."
}

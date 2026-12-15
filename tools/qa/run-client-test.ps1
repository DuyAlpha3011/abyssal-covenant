param(
    [string]$InstanceName = "AbyssalCovenantQA",
    [string]$WorldName = "QAWorld",
    [string]$ServerAddress = "",
    [string]$ScreensDir = "",
    [string]$PrismExe = "",
    [string]$PrismDataDir = "",
    [int]$StartupTimeoutSec = 420,
    [int]$InWorldWaitSec = 120,
    [string]$LabelPrefix = "run",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
if ([string]::IsNullOrWhiteSpace($ScreensDir)) {
    $ScreensDir = Join-Path $RepoRoot "test\screens"
}

function Find-PrismLauncher {
    param([string]$ExplicitExe)

    if (-not [string]::IsNullOrWhiteSpace($ExplicitExe)) {
        if (Test-Path -LiteralPath $ExplicitExe) { return (Resolve-Path -LiteralPath $ExplicitExe).Path }
        throw "Explicit -PrismExe not found at $ExplicitExe"
    }

    $candidates = @()
    if (-not [string]::IsNullOrWhiteSpace($env:PRISM_LAUNCHER_EXE)) {
        $candidates += $env:PRISM_LAUNCHER_EXE
    }
    if (-not [string]::IsNullOrWhiteSpace($env:PRISM_LAUNCHER_DIR)) {
        $candidates += (Join-Path $env:PRISM_LAUNCHER_DIR "prismlauncher.exe")
    }

    $cmd = Get-Command prismlauncher.exe -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source) {
        $candidates += $cmd.Source
    }

    if ($env:ProgramFiles) {
        $candidates += (Join-Path $env:ProgramFiles "PrismLauncher\prismlauncher.exe")
    }
    if (${env:ProgramFiles(x86)}) {
        $candidates += (Join-Path ${env:ProgramFiles(x86)} "PrismLauncher\prismlauncher.exe")
    }
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\PrismLauncher\prismlauncher.exe")
    }
    if ($env:USERPROFILE) {
        $candidates += (Join-Path $env:USERPROFILE "scoop\apps\prismlauncher\current\prismlauncher.exe")
    }

    # Check Windows Uninstall registry keys (handles custom install drives/folders)
    $regPaths = @(
        "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
        "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
        "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
    )
    foreach ($rp in $regPaths) {
        $items = Get-ItemProperty -Path $rp -ErrorAction SilentlyContinue |
            Where-Object { $_.DisplayName -and $_.DisplayName -match "Prism\s*Launcher" }
        foreach ($it in $items) {
            if ($it.InstallLocation) {
                $loc = $it.InstallLocation.Trim().Trim('"')
                if ($loc) { $candidates += (Join-Path $loc "prismlauncher.exe") }
            }
            if ($it.DisplayIcon) {
                $icon = ($it.DisplayIcon -replace ",\s*-?\d+$", "").Trim().Trim('"')
                if ($icon -and ([System.IO.Path]::GetFileName($icon) -ieq "prismlauncher.exe")) {
                    $candidates += $icon
                }
            }
        }
    }

    foreach ($c in ($candidates | Select-Object -Unique)) {
        if (-not [string]::IsNullOrWhiteSpace($c) -and (Test-Path -LiteralPath $c -ErrorAction SilentlyContinue)) {
            return (Resolve-Path -LiteralPath $c).Path
        }
    }
    throw "prismlauncher.exe not found via -PrismExe, PRISM_LAUNCHER_EXE, PATH, standard directories, or Windows Uninstall registry."
}

function Resolve-PrismDataDir {
    param(
        [string]$ExplicitDataDir,
        [string]$ResolvedPrismExe
    )

    if (-not [string]::IsNullOrWhiteSpace($ExplicitDataDir)) {
        return $ExplicitDataDir
    }
    if (-not [string]::IsNullOrWhiteSpace($env:PRISM_DATA_DIR)) {
        return $env:PRISM_DATA_DIR
    }
    if (-not [string]::IsNullOrWhiteSpace($ResolvedPrismExe)) {
        $exeDir = Split-Path -Parent $ResolvedPrismExe
        if (Test-Path -LiteralPath (Join-Path $exeDir "portable.txt") -ErrorAction SilentlyContinue) {
            return $exeDir
        }
    }
    return (Join-Path $env:APPDATA "PrismLauncher")
}

function Test-Java17Executable {
    param([string]$ExePath)
    if ([string]::IsNullOrWhiteSpace($ExePath) -or -not (Test-Path -LiteralPath $ExePath -ErrorAction SilentlyContinue)) {
        return $false
    }
    $probeExe = $ExePath
    if ([System.IO.Path]::GetFileName($ExePath) -ieq "javaw.exe") {
        $sibling = Join-Path (Split-Path -Parent $ExePath) "java.exe"
        if (Test-Path -LiteralPath $sibling -ErrorAction SilentlyContinue) {
            $probeExe = $sibling
        }
    }
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $probeExe
        $psi.Arguments = "-version"
        $psi.UseShellExecute = $false
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.CreateNoWindow = $true
        $p = [System.Diagnostics.Process]::Start($psi)
        $err = $p.StandardError.ReadToEnd()
        $out = $p.StandardOutput.ReadToEnd()
        $null = $p.WaitForExit(10000)
        $verText = "$err`n$out"
        if ($verText -match 'version\s+"17(\.|")') {
            return $true
        }
    } catch {
        return $false
    }
    return $false
}

function Find-Java17 {
    param([string]$DataDir)

    $candidates = @()
    foreach ($ev in @($env:ABYSSAL_JAVA17, $env:JAVA17_HOME)) {
        if (-not [string]::IsNullOrWhiteSpace($ev)) {
            $clean = $ev.Trim().Trim('"')
            if ($clean -match "\.exe$") {
                $candidates += $clean
            } else {
                $candidates += (Join-Path $clean "bin\javaw.exe")
                $candidates += (Join-Path $clean "bin\java.exe")
            }
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($DataDir)) {
        $prismJava = Join-Path $DataDir "java"
        $candidates += (Join-Path $prismJava "java-runtime-gamma\bin\javaw.exe")
        $candidates += (Join-Path $prismJava "java-runtime-gamma\bin\java.exe")
        if (Test-Path -LiteralPath $prismJava -ErrorAction SilentlyContinue) {
            Get-ChildItem -LiteralPath $prismJava -Directory -ErrorAction SilentlyContinue | ForEach-Object {
                $candidates += (Join-Path $_.FullName "bin\javaw.exe")
                $candidates += (Join-Path $_.FullName "bin\java.exe")
            }
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($env:JAVA_HOME)) {
        $candidates += (Join-Path $env:JAVA_HOME "bin\javaw.exe")
        $candidates += (Join-Path $env:JAVA_HOME "bin\java.exe")
    }

    $roots = @(
        (Join-Path $env:ProgramFiles "Java"),
        (Join-Path $env:ProgramFiles "Eclipse Adoptium"),
        (Join-Path $env:ProgramFiles "Microsoft"),
        (Join-Path $env:ProgramFiles "Zulu"),
        (Join-Path $env:ProgramFiles "BellSoft"),
        (Join-Path $env:ProgramFiles "Amazon Corretto"),
        (Join-Path $env:LOCALAPPDATA "Programs\Eclipse Adoptium"),
        "C:\Java",
        "E:\Java"
    )
    foreach ($r in $roots) {
        if ($r -and (Test-Path -LiteralPath $r -ErrorAction SilentlyContinue)) {
            Get-ChildItem -LiteralPath $r -Directory -ErrorAction SilentlyContinue | ForEach-Object {
                $candidates += (Join-Path $_.FullName "bin\javaw.exe")
                $candidates += (Join-Path $_.FullName "bin\java.exe")
            }
        }
    }

    foreach ($bin in @("javaw.exe", "java.exe")) {
        $cmd = Get-Command $bin -ErrorAction SilentlyContinue
        if ($cmd -and $cmd.Source) { $candidates += $cmd.Source }
    }

    foreach ($c in ($candidates | Select-Object -Unique)) {
        if (Test-Java17Executable -ExePath $c) {
            return (Resolve-Path -LiteralPath $c).Path
        }
    }
    return $null
}

function Get-QAJavaProcess {
    Get-CimInstance Win32_Process -Filter "Name='javaw.exe' OR Name='java.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -and $_.CommandLine -like "*$InstanceName*" }
}

$prismExeResolved = Find-PrismLauncher -ExplicitExe $PrismExe
$prismDataResolved = Resolve-PrismDataDir -ExplicitDataDir $PrismDataDir -ResolvedPrismExe $prismExeResolved
$java17Resolved = Find-Java17 -DataDir $prismDataResolved
$instanceDir = Join-Path $prismDataResolved "instances\$InstanceName"
$mcDir = Join-Path $instanceDir ".minecraft"
$latestLog = Join-Path $mcDir "logs\latest.log"
$crashDir = Join-Path $mcDir "crash-reports"

if ($DryRun) {
    Write-Host "=== run-client-test.ps1 DRY RUN ==="
    Write-Host "RepoRoot:     $RepoRoot"
    Write-Host "ScreensDir:   $ScreensDir"
    Write-Host "PrismExe:     $prismExeResolved"
    Write-Host "PrismDataDir: $prismDataResolved"
    Write-Host "Java17:       $(if ($java17Resolved) { $java17Resolved } else { 'NOT FOUND' })"
    Write-Host "InstanceDir:  $instanceDir (exists=$(Test-Path -LiteralPath $mcDir -ErrorAction SilentlyContinue))"
    exit 0
}

if (-not ("WinCaptureV2" -as [type])) {
    Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;

public class WinCaptureV2 {
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left, Top, Right, Bottom; }

    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);

    [DllImport("dwmapi.dll")]
    public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);

    public static bool CaptureWindow(IntPtr hWnd, string outPath) {
        if (hWnd == IntPtr.Zero || !IsWindowVisible(hWnd)) return false;
        try {
            ShowWindow(hWnd, 9);
            SetForegroundWindow(hWnd);
            System.Threading.Thread.Sleep(350);

            RECT r;
            int hr = DwmGetWindowAttribute(hWnd, 9, out r, Marshal.SizeOf(typeof(RECT)));
            if (hr != 0) {
                if (!GetWindowRect(hWnd, out r)) return false;
            }
            int w = r.Right - r.Left;
            int h = r.Bottom - r.Top;
            if (w < 100 || h < 100) return false;

            using (Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                bool captured = false;
                try {
                    using (Graphics g = Graphics.FromImage(bmp)) {
                        g.CopyFromScreen(r.Left, r.Top, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy);
                    }
                    captured = true;
                } catch {
                    // Fallback to PrintWindow (PW_RENDERFULLCONTENT = 2) when desktop DC is unavailable
                    try {
                        using (Graphics g = Graphics.FromImage(bmp)) {
                            IntPtr hdc = g.GetHdc();
                            try {
                                captured = PrintWindow(hWnd, hdc, 2);
                                if (!captured) {
                                    captured = PrintWindow(hWnd, hdc, 0);
                                }
                            } finally {
                                g.ReleaseHdc(hdc);
                            }
                        }
                    } catch {
                        captured = false;
                    }
                }
                if (!captured) return false;
                bmp.Save(outPath, ImageFormat.Png);
                return true;
            }
        } catch {
            return false;
        }
    }
}
"@ -ReferencedAssemblies System.Drawing
}

if (-not (Test-Path -LiteralPath $mcDir)) {
    throw "Instance .minecraft directory not found at $mcDir. Run install-mrpack.mjs first."
}

$existing = Get-QAJavaProcess
if ($existing) {
    throw "A process for $InstanceName is already running (PID: $($existing.ProcessId -join ',')). Stop it first."
}

New-Item -ItemType Directory -Force -Path $ScreensDir | Out-Null

$launchArgs = @("--launch", $InstanceName)
if (-not [string]::IsNullOrWhiteSpace($ServerAddress)) {
    $launchArgs += @("--server", $ServerAddress)
    $targetDesc = "server '$ServerAddress'"
} else {
    $launchArgs += @("--world", $WorldName)
    $targetDesc = "world '$WorldName'"
}

$startTime = Get-Date
Write-Host "[$($startTime.ToString('HH:mm:ss'))] Launching $InstanceName -> $targetDesc via $prismExeResolved"
$launcherProc = Start-Process -FilePath $prismExeResolved -ArgumentList $launchArgs -PassThru

$javaPid = $null
$inWorldAt = $null
$titleReadyAt = $null
$crashedEarly = $false
$screenshots = @()
$shotOffsets = @(15, 45, 80)
$shotTaken = @{}
$memReport = ""

try {
    $deadline = $startTime.AddSeconds($StartupTimeoutSec)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 3

        $qap = @(Get-QAJavaProcess)
        if ($qap.Count -gt 0) {
            $javaPid = [int]$qap[0].ProcessId
        } elseif ($javaPid -ne $null) {
            Write-Host "[WARN] Java process $javaPid exited unexpectedly."
            $crashedEarly = $true
            break
        }

        if (Test-Path -LiteralPath $latestLog) {
            $logItem = Get-Item -LiteralPath $latestLog
            if ($logItem.LastWriteTime -ge $startTime) {
                $logText = Get-Content -LiteralPath $latestLog -Raw -ErrorAction SilentlyContinue
                if ($logText) {
                    if ($logText -match "Minecraft Crash Report") {
                        Write-Host "[ERROR] Crash report detected in latest.log!"
                        $crashedEarly = $true
                        break
                    }
                    if (-not $titleReadyAt -and ($logText -match "Game took [\d\.]+ seconds to start")) {
                        $titleReadyAt = Get-Date
                        Write-Host "[$($titleReadyAt.ToString('HH:mm:ss'))] Client startup complete."
                    }
                    if (-not $inWorldAt) {
                        # Match genuine in-world join (avoid QuickPlay pre-world datapack advancement load)
                        if ($logText -match "joined the game|logged in with entity id|Saving chunks for level|\[CHAT\]|Loaded \d+ chapter groups|Sending reload packet to clients") {
                            $inWorldAt = Get-Date
                            Write-Host "[$($inWorldAt.ToString('HH:mm:ss'))] World entered detected in latest.log. Waiting ${InWorldWaitSec}s in-world..."
                            $deadline = $inWorldAt.AddSeconds($InWorldWaitSec + 15)
                        }
                    }
                }
            }
        }

        if ($inWorldAt -and $javaPid) {
            $elapsed = ((Get-Date) - $inWorldAt).TotalSeconds
            foreach ($off in $shotOffsets) {
                if ($elapsed -ge $off -and -not $shotTaken[$off]) {
                    $shotTaken[$off] = $true
                    $proc = Get-Process -Id $javaPid -ErrorAction SilentlyContinue
                    if ($proc -and $proc.MainWindowHandle -ne [IntPtr]::Zero) {
                        $outPng = Join-Path $ScreensDir ("{0}_{1}s.png" -f $LabelPrefix, $off)
                        $ok = [WinCaptureV2]::CaptureWindow($proc.MainWindowHandle, $outPng)
                        if ($ok) {
                            Write-Host "[SCREEN] Captured $outPng"
                            $screenshots += $outPng
                        } else {
                            Write-Host "[WARN] CaptureWindow returned false for $outPng (session may be locked/non-interactive)"
                        }
                    }
                }
            }
            if ($elapsed -ge $InWorldWaitSec) {
                Write-Host "[INFO] In-world wait complete (${InWorldWaitSec}s)."
                break
            }
        }
    }

    if (-not $inWorldAt -and -not $crashedEarly) {
        Write-Host "[WARN] Timed out waiting for world entry (${StartupTimeoutSec}s). Capturing fallback screenshot if window exists."
        if ($javaPid) {
            $proc = Get-Process -Id $javaPid -ErrorAction SilentlyContinue
            if ($proc -and $proc.MainWindowHandle -ne [IntPtr]::Zero) {
                $outPng = Join-Path $ScreensDir ("{0}_timeout.png" -f $LabelPrefix)
                if ([WinCaptureV2]::CaptureWindow($proc.MainWindowHandle, $outPng)) {
                    $screenshots += $outPng
                }
            }
        }
    }
} finally {
    # Memory snapshot before stopping
    $finalQap = @(Get-QAJavaProcess)
    foreach ($p in $finalQap) {
        $proc = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
        if ($proc) {
            $wsMb = [math]::Round($proc.WorkingSet64 / 1MB, 1)
            $pmMb = [math]::Round($proc.PrivateMemorySize64 / 1MB, 1)
            $memReport = "PID=$($proc.Id) WorkingSet=${wsMb}MB PrivateMem=${pmMb}MB"
            Write-Host "[PERF] $memReport"
        }
    }

    # Stop ONLY the javaw/java process whose CommandLine contains InstanceName
    foreach ($p in $finalQap) {
        $pidToKill = [int]$p.ProcessId
        Write-Host "[INFO] Stopping $InstanceName process PID=$pidToKill..."
        $proc = Get-Process -Id $pidToKill -ErrorAction SilentlyContinue
        if ($proc) {
            try {
                $null = $proc.CloseMainWindow()
                if (-not $proc.WaitForExit(15000)) {
                    Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
                }
            } catch {
                Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
            }
        }
    }
}

Write-Host "`n=== QA CLIENT SUMMARY ==="
Write-Host "PrismExe: $prismExeResolved"
Write-Host "InstanceDir: $instanceDir"
Write-Host "Screenshots: $($screenshots -join ', ')"
Write-Host "Memory: $memReport"
Write-Host "TitleReady: $($null -ne $titleReadyAt); InWorldReached: $($null -ne $inWorldAt); CrashedEarly: $crashedEarly"

if (Test-Path -LiteralPath $crashDir) {
    $newCrashes = Get-ChildItem -LiteralPath $crashDir -File | Where-Object { $_.LastWriteTime -ge $startTime }
    if ($newCrashes) {
        Write-Host "New Crash Reports:"
        $newCrashes | ForEach-Object { Write-Host "  $($_.FullName)" }
    }
}

if (Test-Path -LiteralPath $latestLog) {
    Write-Host "`n--- Key Feature Checks (Oculus/AbyssalVeil, AbyssalCovenantRP, FTB Quests, Patchouli) ---"
    Select-String -Path $latestLog -Pattern "AbyssalVeil|AbyssalCovenantRP|Loaded shaderpack|Shaderpack|Creating pipeline|Starting custom uniform|FTB Quests|ftbquests|Patchouli|patchouli|Error compiling|Program .* failed|Failed to read level" |
        Where-Object { $_.Line -notmatch "Registering [CS]2[SC] receiver" } |
        Select-Object -First 80 |
        ForEach-Object { Write-Host "$($_.LineNumber): $($_.Line)" }

    Write-Host "`n--- Errors / KubeJS / Shader / Missing Assets in latest.log ---"
    Select-String -Path $latestLog -Pattern "ERROR|FATAL|Exception|KubeJS|Oculus|Iris|Shader|Missing|Unable to load|FileNotFoundException|NoSuchMethodError|ClassNotFoundException|FPS" |
        Select-Object -First 120 |
        ForEach-Object { Write-Host $_.Line }
}

$kjsLogsDir = Join-Path $mcDir "logs\kubejs"
if (Test-Path -LiteralPath $kjsLogsDir) {
    Get-ChildItem -LiteralPath $kjsLogsDir -Filter "*.log" | ForEach-Object {
        $errs = Select-String -Path $_.FullName -Pattern "ERROR|Exception|TypeError|ReferenceError|SyntaxError"
        if ($errs) {
            Write-Host "`n--- KubeJS Log: $($_.Name) ---"
            $errs | Select-Object -First 60 | ForEach-Object { Write-Host $_.Line }
        }
    }
}

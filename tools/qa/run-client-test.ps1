param(
    [string]$InstanceName = "AbyssalCovenantQA",
    [string]$WorldName = "QAWorld",
    [string]$ScreensDir = "C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\test\screens",
    [int]$StartupTimeoutSec = 420,
    [int]$InWorldWaitSec = 120,
    [string]$LabelPrefix = "run"
)

$ErrorActionPreference = "Stop"

function Find-PrismLauncher {
    $candidates = @(
        "$env:ProgramFiles\PrismLauncher\prismlauncher.exe",
        "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe",
        "$env:USERPROFILE\scoop\apps\prismlauncher\current\prismlauncher.exe"
    )
    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) { return $c }
    }
    throw "prismlauncher.exe not found in Program Files, %LOCALAPPDATA%\Programs, or scoop."
}

function Get-QAJavaProcess {
    Get-CimInstance Win32_Process -Filter "Name='javaw.exe' OR Name='java.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -and $_.CommandLine -like "*$InstanceName*" }
}

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Drawing.Imaging;

public class WinCapture {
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

    [DllImport("dwmapi.dll")]
    public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);

    public static bool CaptureWindow(IntPtr hWnd, string outPath) {
        if (hWnd == IntPtr.Zero || !IsWindowVisible(hWnd)) return false;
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
            using (Graphics g = Graphics.FromImage(bmp)) {
                g.CopyFromScreen(r.Left, r.Top, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy);
            }
            bmp.Save(outPath, ImageFormat.Png);
        }
        return true;
    }
}
"@ -ReferencedAssemblies System.Drawing

$prismExe = Find-PrismLauncher
$instanceDir = Join-Path $env:APPDATA "PrismLauncher\instances\$InstanceName"
$mcDir = Join-Path $instanceDir ".minecraft"
$latestLog = Join-Path $mcDir "logs\latest.log"
$crashDir = Join-Path $mcDir "crash-reports"

if (-not (Test-Path $mcDir)) {
    throw "Instance .minecraft directory not found at $mcDir. Run install-mrpack.mjs first."
}

$existing = Get-QAJavaProcess
if ($existing) {
    throw "A process for $InstanceName is already running (PID: $($existing.ProcessId -join ',')). Stop it first."
}

New-Item -ItemType Directory -Force -Path $ScreensDir | Out-Null

$startTime = Get-Date
Write-Host "[$($startTime.ToString('HH:mm:ss'))] Launching $InstanceName -> world '$WorldName' via $prismExe"
$launcherProc = Start-Process -FilePath $prismExe -ArgumentList @("--launch", $InstanceName, "--world", $WorldName) -PassThru

$javaPid = $null
$inWorldAt = $null
$crashedEarly = $false
$screenshots = @()
$shotOffsets = @(15, 55, 105)
$shotTaken = @{}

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

    if ((Test-Path $latestLog)) {
        $logItem = Get-Item $latestLog
        if ($logItem.LastWriteTime -ge $startTime) {
            $logText = Get-Content $latestLog -Raw -ErrorAction SilentlyContinue
            if ($logText) {
                if ($logText -match "Minecraft Crash Report") {
                    Write-Host "[ERROR] Crash report detected in latest.log!"
                    $crashedEarly = $true
                    break
                }
                if (-not $inWorldAt) {
                    if ($logText -match "Saving chunks for level|Joined game|Loaded \d+ advancements|ClientboundLoginPacket|Preparing spawn area: 100%") {
                        # Confirm world actually finished loading (Saving chunks or Loaded advancements usually fires in-world)
                        if ($logText -match "Loaded \d+ advancements|Saving chunks for level|\[CHAT\]") {
                            $inWorldAt = Get-Date
                            Write-Host "[$($inWorldAt.ToString('HH:mm:ss'))] World loaded detected in latest.log. Waiting ${InWorldWaitSec}s in-world..."
                            $deadline = $inWorldAt.AddSeconds($InWorldWaitSec + 15)
                        }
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
                    $ok = [WinCapture]::CaptureWindow($proc.MainWindowHandle, $outPng)
                    if ($ok) {
                        Write-Host "[SCREEN] Captured $outPng"
                        $screenshots += $outPng
                    } else {
                        Write-Host "[WARN] CaptureWindow returned false for $outPng"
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
    Write-Host "[WARN] Timed out waiting for world load (${StartupTimeoutSec}s). Capturing fallback screenshot if window exists."
    if ($javaPid) {
        $proc = Get-Process -Id $javaPid -ErrorAction SilentlyContinue
        if ($proc -and $proc.MainWindowHandle -ne [IntPtr]::Zero) {
            $outPng = Join-Path $ScreensDir ("{0}_timeout.png" -f $LabelPrefix)
            if ([WinCapture]::CaptureWindow($proc.MainWindowHandle, $outPng)) {
                $screenshots += $outPng
            }
        }
    }
}

# Memory snapshot before stopping
$memReport = ""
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

Write-Host "`n=== QA CLIENT SUMMARY ==="
Write-Host "Screenshots: $($screenshots -join ', ')"
Write-Host "Memory: $memReport"
Write-Host "InWorldReached: $($null -ne $inWorldAt); CrashedEarly: $crashedEarly"

if (Test-Path $crashDir) {
    $newCrashes = Get-ChildItem $crashDir -File | Where-Object { $_.LastWriteTime -ge $startTime }
    if ($newCrashes) {
        Write-Host "New Crash Reports:"
        $newCrashes | ForEach-Object { Write-Host "  $($_.FullName)" }
    }
}

if (Test-Path $latestLog) {
    Write-Host "`n--- Errors / KubeJS / Shader / Missing Assets in latest.log ---"
    Select-String -Path $latestLog -Pattern "ERROR|FATAL|Exception|KubeJS|Oculus|Iris|Shader|Missing|Unable to load|FileNotFoundException|NoSuchMethodError|ClassNotFoundException|FPS" |
        Select-Object -First 120 |
        ForEach-Object { Write-Host $_.Line }
}

$kjsLogsDir = Join-Path $mcDir "logs\kubejs"
if (Test-Path $kjsLogsDir) {
    Get-ChildItem $kjsLogsDir -Filter "*.log" | ForEach-Object {
        $errs = Select-String -Path $_.FullName -Pattern "ERROR|Exception|TypeError|ReferenceError|SyntaxError"
        if ($errs) {
            Write-Host "`n--- KubeJS Log: $($_.Name) ---"
            $errs | Select-Object -First 60 | ForEach-Object { Write-Host $_.Line }
        }
    }
}

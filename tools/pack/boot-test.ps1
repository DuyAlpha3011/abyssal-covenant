param(
    [Parameter(Mandatory = $true)]
    [string]$ServerDir,

    [int]$TimeoutSec = 900,

    [string]$JavaExe,

    [string[]]$PostBootCommands = @()
)

$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "_common.ps1")

$FullDir = [System.IO.Path]::GetFullPath($ServerDir)
$Java17 = Resolve-Java17 -OverridePath $JavaExe
Write-Host "Using Java 17: $Java17"

$WinArgsFile = Get-ChildItem -Path (Join-Path $FullDir "libraries\net\minecraftforge\forge") -Filter "win_args.txt" -Recurse | Select-Object -First 1
if (!$WinArgsFile) {
    throw "Forge win_args.txt not found under $FullDir"
}

$LatestLog = Join-Path $FullDir "logs\latest.log"
if (Test-Path $LatestLog) {
    Remove-Item $LatestLog -Force
}

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $Java17
$psi.Arguments = "@user_jvm_args.txt `"@$($WinArgsFile.FullName)`" nogui"
$psi.WorkingDirectory = $FullDir
$psi.UseShellExecute = $false
$psi.RedirectStandardInput = $true
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.CreateNoWindow = $true

$proc = New-Object System.Diagnostics.Process
$proc.StartInfo = $psi

$stdoutLog = Join-Path $FullDir "boot-test-stdout.log"
$stderrLog = Join-Path $FullDir "boot-test-stderr.log"
$outSb = New-Object System.Text.StringBuilder
$errSb = New-Object System.Text.StringBuilder

$outEvent = Register-ObjectEvent -InputObject $proc -EventName OutputDataReceived -Action {
    if ($EventArgs.Data -ne $null) {
        [void]$Event.MessageData.AppendLine($EventArgs.Data)
    }
} -MessageData $outSb
$errEvent = Register-ObjectEvent -InputObject $proc -EventName ErrorDataReceived -Action {
    if ($EventArgs.Data -ne $null) {
        [void]$Event.MessageData.AppendLine($EventArgs.Data)
    }
} -MessageData $errSb

Write-Host "Booting server in $FullDir (timeout ${TimeoutSec}s)..."
[void]$proc.Start()
$proc.BeginOutputReadLine()
$proc.BeginErrorReadLine()

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$doneReached = $false
$stopSent = $false

try {
    while ($sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
        if (Test-Path $LatestLog) {
            try {
                $fs = [System.IO.File]::Open($LatestLog, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
                $sr = New-Object System.IO.StreamReader($fs, [System.Text.Encoding]::UTF8)
                $content = $sr.ReadToEnd()
                $sr.Dispose()
                $fs.Dispose()
                if ($content -match "Done \([^)]+\)!") {
                    $doneReached = $true
                    Write-Host "Server reached Done in $([int]$sw.Elapsed.TotalSeconds)s."
                    foreach ($entry in $PostBootCommands) {
                        if (-not $entry) { continue }
                        foreach ($cmd in ($entry -split ';')) {
                            $trimmed = $cmd.Trim()
                            if ($trimmed) {
                                Write-Host "Sending post-boot command: $trimmed"
                                $proc.StandardInput.WriteLine($trimmed)
                                $proc.StandardInput.Flush()
                                Start-Sleep -Seconds 2
                            }
                        }
                    }
                    Write-Host "Sending 'stop'..."
                    $proc.StandardInput.WriteLine("stop")
                    $proc.StandardInput.Flush()
                    $stopSent = $true
                    break
                }
                if ($content -match "Failed to load datapacks, can't proceed with server load") {
                    Write-Host "Fatal datapack load failure detected in $([int]$sw.Elapsed.TotalSeconds)s; terminating server..."
                    $proc.Kill()
                    break
                }
            } catch {
                # Log temporarily locked, retry next poll
            }
        }
        if ($proc.HasExited) {
            break
        }
        Start-Sleep -Seconds 2
    }

    if ($stopSent) {
        if (!$proc.WaitForExit(60000)) {
            Write-Host "Server did not exit within 60s after stop; terminating..."
            $proc.Kill()
        }
    } elseif (!$proc.HasExited) {
        Write-Host "Timeout reached (${TimeoutSec}s) without Done (; terminating server..."
        $proc.Kill()
    }
} finally {
    Start-Sleep -Milliseconds 500
    Unregister-Event -SourceIdentifier $outEvent.Name -ErrorAction SilentlyContinue
    Unregister-Event -SourceIdentifier $errEvent.Name -ErrorAction SilentlyContinue
    $Utf8NoBom = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllText($stdoutLog, $outSb.ToString(), $Utf8NoBom)
    [System.IO.File]::WriteAllText($stderrLog, $errSb.ToString(), $Utf8NoBom)
}

Write-Host "=== ERROR / Exception lines in logs\latest.log ==="
if (Test-Path $LatestLog) {
    $errLines = Select-String -Path $LatestLog -Pattern "ERROR|Exception|FATAL|Crash" -CaseSensitive:$false
    if ($errLines) {
        $errLines | ForEach-Object { Write-Host "$($_.LineNumber): $($_.Line)" }
    } else {
        Write-Host "(none)"
    }
} else {
    Write-Host "(logs\latest.log missing)"
}

$KubeLogsDir = Join-Path $FullDir "logs\kubejs"
if (Test-Path $KubeLogsDir) {
    foreach ($kf in (Get-ChildItem -Path $KubeLogsDir -Filter "*.log")) {
        Write-Host "=== ERROR / Exception lines in logs\kubejs\$($kf.Name) ==="
        $kLines = Select-String -Path $kf.FullName -Pattern "ERROR|Exception" -CaseSensitive:$false
        if ($kLines) {
            $kLines | ForEach-Object { Write-Host "$($_.LineNumber): $($_.Line)" }
        } else {
            Write-Host "(none)"
        }
    }
}

if ($doneReached) {
    Write-Host "BOOT TEST PASSED (exit code $($proc.ExitCode))."
    exit 0
} else {
    Write-Host "BOOT TEST FAILED (exit code $($proc.ExitCode))."
    exit 1
}

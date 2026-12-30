# Akshaj Chatbot: the one setup command for a Windows computer. Paste this into PowerShell:
#   irm https://akshajtripathi24-ui.github.io/akshaj-chatbot/setup-laptop.ps1 | iex
# It installs Ollama (free, runs AI models) if you don't have it, downloads a model, and adds an "Akshaj Chatbot"
# shortcut to the desktop. It doesn't need an administrator. Run it again to update, or to add another model.
& {
    $ErrorActionPreference = "Stop"
    $ProgressPreference = "SilentlyContinue"   # Windows PowerShell downloads are very slow while it draws a progress bar
    $site = if ($env:AKSHAJ_CHATBOT_SITE) { $env:AKSHAJ_CHATBOT_SITE } else { "https://akshajtripathi24-ui.github.io/akshaj-chatbot" }
    $base = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { $HOME }
    $folder = Join-Path $base "AkshajChatbot"

    $models = @(
        @{ pick = "1"; title = "Fast";    from = "qwen3.5:4b";  id = "akshaj-chatbot:fast";    gb = 4;  ram = 7;  about = "Qwen3.5 4B. Quickest answers." }
        @{ pick = "2"; title = "Smarter"; from = "qwen3.5:9b";  id = "akshaj-chatbot:smarter"; gb = 8;  ram = 15; about = "Qwen3.5 9B. Better answers, about half the speed." }
        @{ pick = "3"; title = "Biggest"; from = "qwen3.5:35b"; id = "akshaj-chatbot:biggest"; gb = 22; ram = 31; about = "Qwen3.5 35B. Best answers. Close other programs first." }
    )

    function Find-Ollama {
        $cmd = Get-Command ollama -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
        if ($env:LOCALAPPDATA) {
            $exe = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
            if (Test-Path $exe) { return $exe }
        }
    }
    function Test-Ollama {
        try { Invoke-RestMethod "http://localhost:11434/api/version" -TimeoutSec 3 | Out-Null; $true } catch { $false }
    }

    try {
        Write-Host "`n=== Akshaj Chatbot setup ===`n" -ForegroundColor Cyan

        # 1. Which model?
        $ram = 0
        try { $ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB) } catch { }
        if ($ram) { Write-Host "This computer has $ram GB of memory.`n" }
        foreach ($m in $models) {
            $warn = if ($ram -and $ram -lt $m.ram) { " (needs more memory than you have)" } else { "" }
            Write-Host "  $($m.pick). $($m.title): $($m.about) About a $($m.gb) GB download.$warn"
        }
        $pick = "$(Read-Host "`nType 1, 2 or 3, then Enter (just Enter = 1)")".Trim()
        if (-not $pick) { $pick = "1" }
        $model = $models | Where-Object { $_.pick -eq $pick }
        if (-not $model) { throw "'$pick' isn't 1, 2 or 3." }

        # 2. Ollama
        $ollama = Find-Ollama
        if (-not $ollama) {
            Write-Host "`nInstalling Ollama..." -ForegroundColor Cyan
            $installer = Join-Path $env:TEMP "OllamaSetup.exe"
            Invoke-WebRequest "https://ollama.com/download/OllamaSetup.exe" -OutFile $installer -UseBasicParsing
            $sig = Get-AuthenticodeSignature $installer
            if ($sig.Status -ne "Valid" -or $sig.SignerCertificate.Subject -notmatch "Ollama") { throw "The Ollama installer isn't signed by Ollama, so I didn't run it." }
            Start-Process $installer -ArgumentList "/VERYSILENT", "/NORESTART" -Wait
            Remove-Item $installer -ErrorAction SilentlyContinue
            $ollama = Find-Ollama
            if (-not $ollama) { throw "Ollama didn't install. Install it from https://ollama.com/download, then run this again." }
        }
        if (-not (Test-Ollama)) {
            $hide = if ($env:OS -eq "Windows_NT") { @{ WindowStyle = "Hidden" } } else { @{} }
            Start-Process $ollama -ArgumentList "serve" @hide
            for ($i = 0; $i -lt 30 -and -not (Test-Ollama); $i++) { Start-Sleep 1 }
            if (-not (Test-Ollama)) { throw "Ollama didn't start. Restart the computer, then run this again." }
        }

        # 3. The model, with its Akshaj Chatbot name
        Write-Host "`nDownloading the model. If it stops, run this again and it carries on..." -ForegroundColor Cyan
        & $ollama pull $model.from
        if ($LASTEXITCODE) { throw "The model didn't download. Check the internet and free space, then run this again." }
        New-Item -ItemType Directory -Force $folder | Out-Null
        $modelfile = Join-Path $folder "Modelfile"
        Set-Content $modelfile -Encoding Ascii -Value @(
            "FROM $($model.from)"
            "PARAMETER num_ctx 8192"
            'SYSTEM "You are Akshaj Chatbot, a friendly AI assistant that Akshaj, the student engineer behind Akshaj Tech, set up. Your brain is an open model called Qwen."'
        )
        & $ollama create $model.id -f $modelfile
        if ($LASTEXITCODE) { throw "Ollama couldn't create $($model.id)." }

        # 4. The chat page
        New-Item -ItemType Directory -Force (Join-Path $folder "js") | Out-Null
        foreach ($f in (Invoke-RestMethod "$site/files.json")) {
            Invoke-WebRequest "$site/$f" -OutFile (Join-Path $folder $f) -UseBasicParsing
        }
        $have = @((Invoke-RestMethod "http://localhost:11434/api/tags").models | ForEach-Object { $_.name })
        $list = @($model) + @($models | Where-Object { $_.id -ne $model.id -and $have -contains $_.id }) |
            ForEach-Object { [pscustomobject]@{ id = $_.id; title = $_.title; about = $_.about } }
        Set-Content (Join-Path $folder "laptop.json") -Encoding Ascii -Value (ConvertTo-Json @($list))

        # 5. The desktop shortcut
        $server = Join-Path $folder "server.ps1"
        if ($env:OS -eq "Windows_NT") {
            $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath("Desktop")) "Akshaj Chatbot.lnk"))
            $link.TargetPath = "powershell.exe"
            $link.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$server`""
            $link.WorkingDirectory = $folder
            $link.WindowStyle = 7   # minimized
            $link.Save()
            Write-Host "`nDone! Opening Akshaj Chatbot. Next time, use the shortcut on your desktop." -ForegroundColor Green
            Start-Process $link.FullName
        } else { Write-Host "`nDone! Start it with: pwsh $server" -ForegroundColor Green }
    } catch {
        Write-Host "`nSetup stopped: $($_.Exception.Message)" -ForegroundColor Red
    }
}

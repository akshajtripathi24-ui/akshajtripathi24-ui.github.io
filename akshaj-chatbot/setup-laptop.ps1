# Akshaj Chatbot: the one setup command for a Windows computer. Paste this into PowerShell:
#   irm https://akshajtripathi24-ui.github.io/akshaj-chatbot/setup-laptop.ps1 | iex
# It installs Ollama (free, runs AI models) if you don't have it, a model, and the app (all of Pi Self-Learning AI), and adds an "Akshaj Chatbot"
# shortcut to the desktop. It doesn't need an administrator. Run it again to update, or to add another model.
& {
    $ErrorActionPreference = "Stop"
    $ProgressPreference = "SilentlyContinue"   # Windows PowerShell downloads are very slow while it draws a progress bar
    $base = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { $HOME }
    $folder = Join-Path $base "AkshajChatbot"

    $models = @(
        @{ pick = "1"; title = "Fast";    from = "qwen3.5:4b";  id = "akshaj-chatbot:fast";    gb = 4;  ram = 7;  about = "Qwen3.5 4B. Quickest answers." }
        @{ pick = "2"; title = "Smarter"; from = "qwen3.5:9b";  id = "akshaj-chatbot:smarter"; gb = 8;  ram = 15; about = "Qwen3.5 9B. Better answers, about half the speed." }
        @{ pick = "3"; title = "Biggest"; from = "qwen3.5:35b"; id = "akshaj-chatbot:biggest"; gb = 22; ram = 31; about = "Qwen3.5 35B. Best answers, but it uses most of 32 GB of memory. Try 1 first." }
    )

    function Find-Ollama {
        $cmd = Get-Command ollama -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
        if ($env:LOCALAPPDATA) {
            $exe = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
            if (Test-Path $exe) { return $exe }
        }
    }
    # Downloads a zipped program and puts the folder that holds $exe into $to
    function Add-Program($url, $exe, $to) {
        if (Test-Path (Join-Path $to $exe)) { return }
        $t = Join-Path ([IO.Path]::GetTempPath()) ("akshaj-" + [guid]::NewGuid().ToString("N"))
        New-Item -ItemType Directory $t | Out-Null
        Invoke-WebRequest $url -OutFile "$t\p.zip" -UseBasicParsing
        Expand-Archive "$t\p.zip" "$t\p"
        $found = Get-ChildItem "$t\p" -Recurse -Filter $exe | Select-Object -First 1
        if (-not $found) { throw "$exe wasn't in the download. Run this again and say N to that part." }
        New-Item -ItemType Directory -Force $to | Out-Null
        Copy-Item (Join-Path $found.DirectoryName "*") $to -Recurse -Force
        Remove-Item $t -Recurse -Force -ErrorAction SilentlyContinue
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
        $pick = if ($env:AKSHAJ_CHATBOT_TEST) { "1" } else { "$(Read-Host "`nType 1, 2 or 3, then Enter (just Enter = 1)")".Trim() }
        if (-not $pick) { $pick = "1" }
        $model = $models | Where-Object { $_.pick -eq $pick }
        if (-not $model) { throw "'$pick' isn't 1, 2 or 3." }

        Write-Host "`nIt can also make pictures, with SD-Turbo (Powered by Stability AI). That's another 2.1 GB, and it's free for"
        Write-Host "personal use: https://huggingface.co/stabilityai/sd-turbo/blob/main/LICENSE.md"
        $pictures = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "pictures" } else { "$(Read-Host "Add pictures? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }

        Write-Host "`nIt can also listen to you and read answers aloud, all on this computer. That's about 900 MB more. The voice is free for"
        Write-Host "personal, non-commercial use."
        $voice = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "pictures" } else { "$(Read-Host "Add voice? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }

        Write-Host "`nIt can make 3D models too: files for 3D printers and CAD programs, with OpenSCAD and PrusaSlicer. That's about 300 MB more."
        $models3d = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "3d" } else { "$(Read-Host "Add 3D tools? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }

        Write-Host "`nIt can check and compile Arduino sketches for the Uno, Nano and Mega, with Arduino's own compiler. That's about 300 MB more."
        $arduino = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "3d" } else { "$(Read-Host "Add Arduino tools? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }

        Write-Host "`nIts self-training can also teach a small model of its own (a helper brain) the facts it checked. That's about 700 MB more, and 1 GB the first time it trains."
        $trainer = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "ollama" } else { "$(Read-Host "Add helper brain training? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }

        # Circuit boards need KiCad. It's big, so check that there's room.
        $hasKicad = [bool](Get-ChildItem "$env:ProgramFiles\KiCad\*\bin\kicad-cli.exe", "$env:LOCALAPPDATA\Programs\KiCad\*\bin\kicad-cli.exe" -ErrorAction SilentlyContinue)
        $boards = $false
        if (-not $hasKicad) {
            $free = [math]::Floor((Get-PSDrive ($env:LOCALAPPDATA.Substring(0, 1))).Free / 1GB)
            Write-Host "`nIt can design circuit boards, with the files a factory needs to make them, using KiCad. That's a big one: about a 1.3 GB download, and 5 GB on your disk. You have $free GB free."
            $boards = if ($env:AKSHAJ_CHATBOT_TEST) { $env:AKSHAJ_CHATBOT_TEST -eq "boards" } elseif ($free -lt 40) { "$(Read-Host "Add circuit boards? Y or N, then Enter (just Enter = N)")".Trim() -match "^[yY]" } else { "$(Read-Host "Add circuit boards? Y or N, then Enter (just Enter = Y)")".Trim() -notmatch "^[nN]" }
        }

        if ($env:AKSHAJ_CHATBOT_TEST -eq "ollama") { $model.from = "qwen3.5:0.8b" }
        if (-not $env:AKSHAJ_CHATBOT_TEST -or $env:AKSHAJ_CHATBOT_TEST -eq "ollama") {
        # 2. Ollama
        $ollama = Find-Ollama
        if (-not $ollama) {
            Write-Host "`nDownloading Ollama. It's over 1 GB, so this can take 5 to 15 minutes..." -ForegroundColor Cyan
            $installer = Join-Path $env:TEMP "OllamaSetup.exe"
            Invoke-WebRequest "https://ollama.com/download/OllamaSetup.exe" -OutFile $installer -UseBasicParsing
            $sig = Get-AuthenticodeSignature $installer
            if ($sig.Status -ne "Valid" -or $sig.SignerCertificate.Subject -notmatch "Ollama") { throw "The Ollama installer isn't signed by Ollama, so I didn't run it." }
            Write-Host "Installing Ollama. This takes a minute or two..." -ForegroundColor Cyan
            # Not Start-Process -Wait: that also waits for Ollama itself, which the installer opens and which never closes.
            $p = Start-Process $installer -ArgumentList "/VERYSILENT", "/NORESTART" -PassThru
            if (-not $p.WaitForExit(900000)) { throw "Ollama's installer is taking too long. Restart the computer, then run this again." }
            Remove-Item $installer -ErrorAction SilentlyContinue
            for ($i = 0; $i -lt 30 -and -not ($ollama = Find-Ollama); $i++) { Start-Sleep 1 }
            if (-not $ollama) { throw "Ollama didn't install. Install it from https://ollama.com/download, then run this again." }
        }
        if (-not (Test-Ollama)) {
            Start-Process $ollama -ArgumentList "serve" -WindowStyle Hidden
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

        } else { Write-Host "Skipping the model (test)." }

        # 4. The app: all of Pi Self-Learning AI, with the Akshaj Chatbot look. Your chats and settings (brain\data) are kept.
        Write-Host "`nInstalling the app..." -ForegroundColor Cyan
        $temp = Join-Path ([IO.Path]::GetTempPath()) ("akshaj-chatbot-" + [guid]::NewGuid().ToString("N"))
        New-Item -ItemType Directory -Force $temp, $folder | Out-Null
        if ($env:AKSHAJ_CHATBOT_SOURCE) { $new = Join-Path $env:AKSHAJ_CHATBOT_SOURCE "pc" }
        else {
            Invoke-WebRequest "https://github.com/akshajtripathi24-ui/akshaj-chatbot/archive/refs/heads/main.zip" -OutFile "$temp\app.zip" -UseBasicParsing
            Expand-Archive "$temp\app.zip" $temp
            $new = Join-Path $temp "akshaj-chatbot-main\pc"
        }
        $app = Join-Path $folder "pc"
        New-Item -ItemType Directory -Force $app | Out-Null
        Copy-Item (Join-Path $new "*") $app -Recurse -Force

        # 5. Python, in the app's own folder, so it can't clash with any other Python
        $uv = Join-Path $folder "uv.exe"
        if (-not (Test-Path $uv)) {
            Invoke-WebRequest "https://github.com/astral-sh/uv/releases/latest/download/uv-x86_64-pc-windows-msvc.zip" -OutFile "$temp\uv.zip" -UseBasicParsing
            Expand-Archive "$temp\uv.zip" "$temp\uv"
            Copy-Item (Get-ChildItem "$temp\uv" -Recurse -Filter uv.exe | Select-Object -First 1).FullName $uv
        }
        $env:UV_PYTHON_INSTALL_DIR = Join-Path $folder "python"
        $venv = Join-Path $folder "venv"
        $python = Join-Path $venv "Scripts\python.exe"
        if (-not (Test-Path $python)) {
            & $uv venv --quiet --python 3.13 --managed-python $venv
            if ($LASTEXITCODE) { throw "Python didn't install. Check the internet, then run this again." }
        }
        & $uv pip install --quiet --python $python -r (Join-Path $app "requirements.txt")
        if ($LASTEXITCODE) { throw "Some of the app's parts didn't install. Check the internet, then run this again." }
        Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue

        # 6. Tell the app which model to use, and keep its other settings
        $file = Join-Path $app "brain\config.json"
        $config = if (Test-Path $file) { Get-Content $file -Raw | ConvertFrom-Json } else { [pscustomobject]@{ math_paused = $true } }
        $config | Add-Member -NotePropertyName model -NotePropertyValue $model.id -Force
        [IO.File]::WriteAllText($file, ($config | ConvertTo-Json -Depth 9))

        # 7. Pictures
        if ($pictures) {
            Write-Host "`nAdding pictures..." -ForegroundColor Cyan
            $sd = Join-Path $folder "sd"
            New-Item -ItemType Directory -Force "$sd\bin", "$sd\nsfw" | Out-Null
            if (-not (Test-Path "$sd\bin\sd-cli.exe")) {
                $release = Invoke-RestMethod "https://api.github.com/repos/leejet/stable-diffusion.cpp/releases/latest" -Headers @{ "User-Agent" = "akshaj-chatbot" }
                # The plain processor version for Windows. The others need a special graphics card.
                $zips = $release.assets | Where-Object { $_.name -match "win.*\.zip$" -and $_.name -notmatch "cuda|cudart|vulkan|rocm|sycl|opencl|arm" }
                $zip = @($zips | Where-Object { $_.name -match "avx2" }) + @($zips | Where-Object { $_.name -match "cpu" }) + @($zips) | Select-Object -First 1
                if ($env:AKSHAJ_CHATBOT_TEST) { Write-Host "Release $($release.tag_name): $($release.assets.name -join ', ')`nChosen: $($zip.name)" }
                if (-not $zip) { throw "The picture program isn't available for Windows right now. Run this again and say N to pictures." }
                $temp2 = Join-Path ([IO.Path]::GetTempPath()) ("akshaj-sd-" + [guid]::NewGuid().ToString("N"))
                New-Item -ItemType Directory $temp2 | Out-Null
                Invoke-WebRequest $zip.browser_download_url -OutFile "$temp2\sd.zip" -UseBasicParsing
                Expand-Archive "$temp2\sd.zip" "$temp2\sd"
                $exe = Get-ChildItem "$temp2\sd" -Recurse -Include sd-cli.exe, sd.exe | Select-Object -First 1
                Copy-Item (Join-Path $exe.DirectoryName "*") "$sd\bin" -Recurse -Force
                if ($exe.Name -ne "sd-cli.exe") { Copy-Item $exe.FullName "$sd\bin\sd-cli.exe" }
                Remove-Item $temp2 -Recurse -Force -ErrorAction SilentlyContinue
            }
            $hf = "https://huggingface.co"
            $files = [ordered]@{
                "taesd.safetensors" = "$hf/madebyollin/taesd/resolve/main/diffusion_pytorch_model.safetensors"
                "nsfw\model_int8.onnx" = "$hf/onnx-community/nsfw_image_detection-ONNX/resolve/main/onnx/model_int8.onnx"
                "nsfw\config.json" = "$hf/onnx-community/nsfw_image_detection-ONNX/resolve/main/config.json"
                "nsfw\preprocessor_config.json" = "$hf/onnx-community/nsfw_image_detection-ONNX/resolve/main/preprocessor_config.json"
                "sd_turbo-q8_0.gguf" = "$hf/Green-Sky/SD-Turbo-GGUF/resolve/main/sd_turbo-f16-q8_0.gguf"
            }
            foreach ($f in $files.Keys) {
                $to = Join-Path $sd $f
                if (-not (Test-Path $to)) {
                    Write-Host "  $f"
                    Invoke-WebRequest $files[$f] -OutFile "$to.part" -UseBasicParsing
                    Move-Item "$to.part" $to
                }
            }
        }

        # 8. Voice
        if ($voice) {
            Write-Host "`nAdding voice..." -ForegroundColor Cyan
            & $uv pip install --quiet --python $python -r (Join-Path $app "requirements-voice.txt")
            if ($LASTEXITCODE) { throw "Voice didn't install. Check the internet, then run this again." }
            $dir = Join-Path $folder "voice"
            New-Item -ItemType Directory -Force $dir | Out-Null
            foreach ($f in "en_US-lessac-medium.onnx", "en_US-lessac-medium.onnx.json") {
                $to = Join-Path $dir $f
                if (-not (Test-Path $to)) {
                    Invoke-WebRequest "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/$f" -OutFile "$to.part" -UseBasicParsing
                    Move-Item "$to.part" $to
                }
            }
            foreach ($f in "voices-v1.0.bin", "kokoro-v1.0.fp16.onnx") {    # the natural voices (Kokoro, Apache 2.0)
                $to = Join-Path $dir $f
                if (-not (Test-Path $to)) {
                    Invoke-WebRequest "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f" -OutFile "$to.part" -UseBasicParsing
                    Move-Item "$to.part" $to
                }
            }
            & $python (Join-Path $app "get_voice.py") $dir
            if ($LASTEXITCODE) { throw "The listening models didn't download. Check the internet, then run this again." }
        }

        # 9. 3D tools
        if ($models3d) {
            Write-Host "`nAdding 3D tools..." -ForegroundColor Cyan
            $programs = Join-Path $folder "programs"
            Add-Program "https://github.com/openscad/openscad/releases/download/openscad-2021.01/OpenSCAD-2021.01-x86-64.zip" "openscad.com" "$programs\openscad"
            $release = Invoke-RestMethod "https://api.github.com/repos/prusa3d/PrusaSlicer/releases/latest" -Headers @{ "User-Agent" = "akshaj-chatbot" }
            $zip = $release.assets | Where-Object { $_.name -match "^PrusaSlicer-[\d.]+(-win64)?\.zip$" } | Select-Object -First 1
            if ($env:AKSHAJ_CHATBOT_TEST) { Write-Host "Slicer $($release.tag_name): $($release.assets.name -join ', ')`nChosen: $($zip.name) $([math]::Round($zip.size / 1MB)) MB" }
            if ($zip) { Add-Program $zip.browser_download_url "prusa-slicer-console.exe" "$programs\slicer" }
            else { Write-Host "PrusaSlicer has no Windows zip right now, so print files (G-code) are left out. Everything else in 3D works." -ForegroundColor Yellow }
            & $uv pip install --quiet --python $python cadquery-ocp
            if ($LASTEXITCODE) { throw "The CAD file maker didn't install. Check the internet, then run this again." }
        }

        # 10. Arduino tools
        if ($arduino) {
            Write-Host "`nAdding Arduino tools..." -ForegroundColor Cyan
            $home_ = Join-Path $folder "programs\arduino"
            Add-Program "https://github.com/arduino/arduino-cli/releases/download/v1.6.1/arduino-cli_1.6.1_Windows_64bit.zip" "arduino-cli.exe" $home_
            $env:ARDUINO_DIRECTORIES_DATA = Join-Path $home_ "data"
            $env:ARDUINO_DIRECTORIES_USER = Join-Path $home_ "user"
            $env:ARDUINO_DIRECTORIES_DOWNLOADS = Join-Path $home_ "downloads"
            $cli = Join-Path $home_ "arduino-cli.exe"
            & $cli core update-index --no-color
            if (-not $LASTEXITCODE) { & $cli core install arduino:avr --skip-post-install --no-color }
            if ($LASTEXITCODE) { throw "The Arduino compiler didn't download. Check the internet, then run this again." }
            & $cli lib update-index --no-color
            & $cli lib install Servo LiquidCrystal Stepper --no-color
            if ($LASTEXITCODE) { Write-Host "The extra Arduino libraries didn't download. Sketches that don't use them still work." -ForegroundColor Yellow }
            Remove-Item $env:ARDUINO_DIRECTORIES_DOWNLOADS -Recurse -Force -ErrorAction SilentlyContinue
        }

        # 11. Circuit boards
        if ($boards) {
            Write-Host "`nDownloading KiCad. It's about 1.3 GB, so this can take 5 to 20 minutes..." -ForegroundColor Cyan
            $release = Invoke-RestMethod "https://api.github.com/repos/KiCad/kicad-source-mirror/releases/latest" -Headers @{ "User-Agent" = "akshaj-chatbot" }
            $file = $release.assets | Where-Object { $_.name -match "^kicad-[\d.]+-x86_64\.exe$" } | Select-Object -First 1
            $exe = Join-Path ([IO.Path]::GetTempPath()) "kicad-setup.exe"
            $ok = $false
            if ($file) {
                & curl.exe -fL --retry 3 --progress-bar -o $exe $file.browser_download_url
                if (-not $LASTEXITCODE -and (Get-AuthenticodeSignature $exe).Status -eq "Valid") {
                    Write-Host "Installing KiCad. This takes about 5 minutes..." -ForegroundColor Cyan
                    $p = Start-Process $exe -ArgumentList "/S", "/currentuser" -PassThru
                    $ok = $p.WaitForExit(1800000) -and (Get-ChildItem "$env:LOCALAPPDATA\Programs\KiCad\*\bin\kicad-cli.exe" -ErrorAction SilentlyContinue)
                }
                Remove-Item $exe -Force -ErrorAction SilentlyContinue
            }
            if (-not $ok) { Write-Host "KiCad didn't install, so circuit boards are left out. Everything else works. Run this again to try once more." -ForegroundColor Yellow }
        }

        # 12. Helper brain training: in its own Python, because these tools are big and need their own versions
        if ($trainer) {
            Write-Host "`nAdding helper brain training..." -ForegroundColor Cyan
            $tools = Join-Path $folder "programs\trainer"
            $trainPython = Join-Path $tools "Scripts\python.exe"
            if (-not (Test-Path $trainPython)) { & $uv venv --quiet --python 3.12 --managed-python $tools }
            & $uv pip install --quiet --python $trainPython "torch>=2.8" "transformers>=5,<6" "peft>=0.18" safetensors sentencepiece
            if ($LASTEXITCODE) { Write-Host "The training tools didn't install, so helper brain training is left out. Everything else works. Run this again to try once more." -ForegroundColor Yellow }
        }

        # 13. The desktop shortcut
        $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath("Desktop")) "Akshaj Chatbot.lnk"))
        $link.TargetPath = $python
        $link.Arguments = "-X utf8 `"$(Join-Path $app "app.py")`""
        $link.WorkingDirectory = $app
        $link.WindowStyle = 7   # minimized
        $link.Save()
        Write-Host "`nDone! Next time, use the Akshaj Chatbot shortcut on your desktop." -ForegroundColor Green
        if (-not $env:AKSHAJ_CHATBOT_TEST) { Write-Host "Opening it now. The first start can take a minute."; Start-Process $link.FullName }
    } catch {
        Write-Host "`nSetup stopped: $($_.Exception.Message)" -ForegroundColor Red
    }
}

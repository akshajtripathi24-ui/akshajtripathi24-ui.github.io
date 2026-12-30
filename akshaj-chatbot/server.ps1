# Shows the Akshaj Chatbot page on this computer only (http://localhost:8777). Close this window to stop it.
param([int]$Port = 8777, [switch]$NoBrowser)
$ErrorActionPreference = "Stop"
$url = "http://localhost:$Port/"
$types = @{ ".html" = "text/html"; ".css" = "text/css"; ".js" = "text/javascript"; ".json" = "application/json"; ".svg" = "image/svg+xml" }

function Test-Url($u) { try { Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 3 | Out-Null; $true } catch { $false } }
function Open-Page { if (-not $NoBrowser) { Start-Process $url } }

if (-not (Test-Url "http://localhost:11434/api/version")) {
    $ollama = (Get-Command ollama -ErrorAction SilentlyContinue).Source
    if (-not $ollama) { $ollama = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe" }
    $hide = if ($env:OS -eq "Windows_NT") { @{ WindowStyle = "Hidden" } } else { @{} }
    Start-Process $ollama -ArgumentList "serve" @hide
}
if (Test-Url "${url}laptop.json") { Open-Page; exit }   # it's already running

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
$listener.Start()
Write-Host "Akshaj Chatbot is running at $url`nClose this window to stop it."
Open-Page
try {
    while ($listener.IsListening) {
        # Wait in short steps, so Ctrl+C works
        $wait = $listener.GetContextAsync()
        while (-not $wait.Wait(300)) { }
        $c = $wait.Result
        try {
            $name = $c.Request.Url.AbsolutePath.TrimStart("/")
            if (-not $name) { $name = "chat.html" }
            $file = Join-Path $PSScriptRoot $name
            # Only the app's own files, nothing else on the computer
            if ($name -match "^(js/)?[a-z-]+(\.html|\.css|\.js|\.json|\.svg)$" -and (Test-Path $file)) {
                $bytes = [IO.File]::ReadAllBytes($file)
                $c.Response.ContentType = $types[[IO.Path]::GetExtension($name)] + "; charset=utf-8"
                $c.Response.Headers["Cache-Control"] = "no-cache"
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else { $c.Response.StatusCode = 404 }
        } catch { Write-Host "Couldn't send a file: $_" }
        finally { try { $c.Response.Close() } catch { } }
    }
} finally { $listener.Stop() }

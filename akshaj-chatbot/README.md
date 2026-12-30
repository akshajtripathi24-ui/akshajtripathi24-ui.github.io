# 💬 Akshaj Chatbot

**Chat now: https://akshajtripathi24-ui.github.io/akshaj-chatbot/chat.html** · [Project page and build log](https://akshajtripathi24-ui.github.io/akshaj-chatbot/)

An AI chatbot that runs on your own computer. It's free, there's no account, and your messages never leave your device.

The brain is [Qwen](https://huggingface.co/Qwen), an open model by Alibaba (Apache 2.0). This project didn't train it: it's the app around it.

## In your browser
Open the link above and click **Start**. The model downloads once (about 0.5 GB) and stays in the browser.

| Model | When it's used |
|---|---|
| Qwen3.5 0.8B | Fast, on a graphics chip (WebGPU) |
| Qwen3 0.6B | Fast, on computers without a usable graphics chip |
| Qwen3 1.7B | Smarter, needs a good graphics chip |

## On a Windows PC
Paste this into PowerShell. It installs [Ollama](https://ollama.com) if needed, asks which model you want, and adds a desktop shortcut:

```powershell
irm https://akshajtripathi24-ui.github.io/akshaj-chatbot/setup-laptop.ps1 | iex
```

To remove it, uninstall Ollama in Windows Settings, then delete `%LOCALAPPDATA%\AkshajChatbot`, `%USERPROFILE%\.ollama` and the shortcut.

## The files
| File | What it does |
|---|---|
| `persona.js` | Who the chatbot is. Edit this to change its personality |
| `chat.html`, `chat.css`, `chat.js` | The chat page |
| `worker.js` | Runs the model inside the browser |
| `chat-sw.js` | Turns on all the processor cores, and keeps the page for offline use |
| `setup-laptop.ps1`, `server.ps1` | The Windows version |

The browser version also loads Transformers.js 4.4.0 (Apache 2.0) and ONNX Runtime Web 1.31.1 (MIT) from jsDelivr.

To try changes, run `python -m http.server` in this folder's parent and open `http://localhost:8000/akshaj-chatbot/chat.html`.

MIT License.

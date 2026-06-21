# Antigravity Developer & Maintenace Guide

This guide is designed for single-developer workflows. Since you are the sole maintainer of this repository, this document outlines local configurations, debugging protocols, and code extension guidelines.

---

## 1. Setup & Environment Configurations

### Local Model Ports
Antigravity automatically discovers local model servers. Ensure your local instances run on their standard ports:
- **LM Studio:** `http://localhost:1234/v1`
- **Ollama:** `http://localhost:11434`

To add new local ports, edit `backend/app/config.py`:
```python
LM_STUDIO_URL = "http://localhost:1234/v1"
OLLAMA_URL = "http://localhost:11434"
```

### Cloud APIs Smart Routing
Smart routing maps specialized NIM endpoints:
- **Planning:** `nvidia/nemotron-3-ultra-550b-a55b` (utilizes `enable_thinking: True` and a `16384` token budget).
- **Coding & DevOps:** `qwen/qwen3.5-397b-a17b`
- **Reviewing:** `stepfun-ai/step-3.7-flash`

API keys are mapped inside `backend/app/config.py` using `NVIDIA_KEYS`. Ensure keys are updated securely.

---

## 2. Code Extension Guidelines

### Adding New Hands-Free Voice Commands
Voice commands are intercepted inside the frontend client. To define a new voice instruction:
1. Open [App.tsx](file:///c:/projects/Yukti_AI/frontend/src/App.tsx).
2. Locate `handleVoiceCommand`.
3. Add a matching conditional check on `cleanText`:
   ```typescript
   else if (cleanText.includes('my command') || cleanText.includes('alternative phase')) {
     setVoiceStatus('processing');
     setVoiceTranscript(`Yukti: Executing command...`);
     speakResponse("Action triggered, sir.");
     // Implement action logic (e.g. trigger states, make API calls)
   }
   ```

### Customizing Chat Dialog Fallbacks
Simulated conversational query responses are registered in the backend for rapid offline verification. To extend these:
1. Open [main.py](file:///c:/projects/Yukti_AI/backend/app/main.py).
2. Locate the `voice_chat` handler.
3. Append a matching condition on `user_message_lower`:
   ```python
   elif "custom topic" in user_message_lower:
       reply = "Your custom response message, sir."
       return {"success": True, "reply": reply}
   ```

---

## 3. Maintaining the Project Alone (Single-Developer Workflow)

- **Local Storage Cache:** The last selected project workspace path is cached locally in `localStorage` under `yukti-directory-path`. If you ever need to clear the active sandbox setup, run `localStorage.removeItem('yukti-directory-path')` or click "Browse..." in the top console.
- **Git Commit Workflow:** J.A.R.V.I.S. DevOps agent automatically runs `git init`, `git add .`, and `git commit` inside the sandboxed project folder (`backend/projects/[projectName]`) upon successfully passing the build compiler checks. This provides automated local version history within sandbox directories.
- **Vite Hot Module Replacement (HMR):** The frontend supports HMR. Modifying React components in the workspace automatically compiles and updates the browser view in real-time. If components crash due to syntax errors, check the Vite task output.

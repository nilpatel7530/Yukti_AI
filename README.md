# Antigravity — The Agentic Software Development Operating System

> **"Think. Plan. Build. Ship."**

Unlike standard AI-assisted code editors, **Antigravity** is a complete, multi-agent operating system for software engineering. Built as an open, local-first platform with a premium **Apple-inspired "Liquid Glass" light interface**, Antigravity decouples the IDE from vendor lock-in. Grounded in the **"Bring Your Own Model" (BYOM)** philosophy, it dynamically orchestrates cloud LLMs and local server models to design, write, review, test, and commit code directly onto your filesystem.

---

## 🏗️ Core Architecture & Pipeline

```mermaid
graph TD
    A[Frontend UI: React + TypeScript] <-->|HTTP / SSE / Polling| B[FastAPI Agent Runtime]
    
    B -->|Smart Router| C{Model Selector}
    C -->|Cloud APIs| D[NVIDIA NIM Cloud]
    C -->|Local API: 1234| E[LM Studio Local]
    C -->|Local API: 11434| F[Ollama Local]
    C -->|Simulation Mode| G[Mock Llama-3 Offline]
    
    B <-->|Execution| H[MCP Tools Layer]
    H -->|Native Dialog| I[Windows Explorer Picker]
    H <-->|FS / Subprocess| J[Target Workspace Path]
```

Antigravity coordinates a team of specialized agents, each dynamically routed to models suited for their specific strengths:
1. **Planner Agent**: Analyzes your goal and builds a phase-by-phase implementation plan (Default: `nvidia/nemotron-3-ultra-550b-a55b` with deep reasoning/thinking enabled).
2. **Coder Agent**: Writes code in real-time, streaming character-by-character into the editor (Default: `qwen/qwen3.5-397b-a17b` for developer tasks).
3. **Reviewer Agent**: Evaluates generated files for bugs, security risks, and performance bottlenecks (Default: `stepfun-ai/step-3.7-flash` for rapid reviews).
4. **DevOps Agent**: Sets up container configs (e.g. `Dockerfile`), runs compiler/syntax checks in the sandbox, and commits files via Git.
5. **Research Agent**: Queries libraries and returns summarized documentation references.

---

## 🎨 Premium Liquid Glass UX

Redesigned around a classic **VS Code layout** styled with a Sonoma light-glass aesthetic, Antigravity features:
- **Left Activity Bar**: Vertical tabs for toggling Primary Sidebar panels. Defaults to the File Explorer for an IDE-first feel.
- **Primary Sidebar**: Formatted drawers for the File Explorer, BYOM Routing selections, MCP server status dashboard, and Agent Marketplace preset recipes.
- **Top Card Console**: A prominent card at the top-center containing a large Instructions text box, the Work Directory path field, and a topmost Windows Explorer file chooser trigger.
- **Horizontal Progress Timeline**: Progress stages floating across the top card tracking agent states from goal submission to shipped build.
- **Code Editor Area**: Monaco-style editor displaying file trees and active code. Supports real-time character typing animations during agent code generation streams.
- **Bottom Status Bar**: Status indicators displaying the selected absolute workspace path, active smart routing settings, and local Ollama/LM Studio connection ports.

---

## 🎙️ J.A.R.V.I.S. Voice-First Architecture

Antigravity features a hands-free, voice-activated orchestration loop inspired by Iron Man's JARVIS. Users can speak commands directly to design, write, test, and commit code.

```mermaid
graph TD
    A[User Voice input] -->|Porcupine Wake Word| B[Speech-to-Text: Whisper.cpp / Deepgram]
    B -->|Transcribed Text| C[Reasoning Brain: Qwen / Claude / Gemini]
    C -->|Orchestration: LangGraph / CrewAI| D[Agent Team: Planner / Coder / Reviewer / DevOps]
    D -->|Tool Execution| E[Sandbox FS / Compiler Shell]
    E -->|Status Outputs| F[Text-to-Speech: Piper / Browser SpeechSynth]
    F -->|Voice Feedback| A
```

### Stack & Integrations
- **Wake Word Detection:** Picovoice Porcupine (auto-listens and activates on *"Antigravity"*, *"Hey Antigravity"*, or *"Jarvis"*).
- **Speech-to-Text (STT):**
  - *Local:* Whisper.cpp / Faster Whisper (for offline privacy).
  - *Cloud:* Deepgram / AssemblyAI (for low latency and high accuracy).
- **Text-to-Speech (TTS):** Browser Web Speech Synthesis or local Piper TTS.
- **Agent Orchestration Framework:** LangGraph / CrewAI for advanced multi-agent loops.
- **Contextual Memory System:** Automatically remembers user preferences like target framework (*Laravel*), target database (*MySQL*), styling preferences (*Tailwind*), and hosting/VPS environments.

### Conversational Examples
- **Coding:**
  * *User:* `"Antigravity, add JWT authentication."`
  * *Assistant:* `"Yes, sir. I'll create the middleware, update API routes, generate test cases, and install dependencies."`
- **Debugging:**
  * *User:* `"Antigravity, why is database login failing?"`
  * *Assistant:* `"Checking connection logs, sir... Found a database authentication issue within the .env configuration."`
- **Refactoring:**
  * *User:* `"Antigravity, optimize this repository."`
  * *Assistant:* `"Scanning repository structure, sir... I have identified 17 performance issues."`

### Real Jarvis Mode (Hands-Free Operations)
Operate the entire development lifecycle purely through vocal commands:
- *"Antigravity, open the project."*
- *"Run checks and tests."*
- *"Fix any failing test assertions."*
- *"Commit these changes to git."*
- *"Deploy the build package to production."*

---

## 🔌 Bring Your Own Model & Smart Routing

Antigravity features **Smart Model Routing (@auto)** which leverages specialized NIM endpoints by applying appropriate model parameters (such as `extra_body` thinking/reasoning flags) and dynamically fetching model-specific API keys:
- `nvidia/nemotron-3-ultra-550b-a55b`: Configured with topmost `enable_thinking: True` and a `reasoning_budget` of `16384` tokens.
- `deepseek-ai/deepseek-v4-flash`: Configured with `thinking: True` and `reasoning_effort: "high"`.
- `deepseek-ai/deepseek-v4-pro`: Configured with `thinking: False`.
- `stepfun-ai/step-3.7-flash` & `minimaxai/minimax-m3`: Configured for fast completions and multimodal inputs.

### Local Server Port Discovery
The backend checks local ports `localhost:1234` (LM Studio) and `localhost:11434` (Ollama) to discover loaded models. If endpoints are offline, the frontend supports a **Local-First Offline Simulation** toggle to showcase complete, bug-free agent cycles with simulated model contents.

---

## 📁 Repository Layout

- [**`backend/`**](file:///C:/projects/Yukti_AI/backend): Python FastAPI Agent Runtime.
  - [**`app/main.py`**](file:///C:/projects/Yukti_AI/backend/app/main.py): Server entry point, exposes endpoints for directory browsing, workspace listings, and SSE streaming.
  - [**`app/agent_core.py`**](file:///C:/projects/Yukti_AI/backend/app/agent_core.py): Coordinates Planner, Coder, Reviewer, DevOps, and Research agents; structures prompts and routes LLM requests.
  - [**`app/mcp.py`**](file:///C:/projects/Yukti_AI/backend/app/mcp.py): MCP tool integrations (filesystem list/read/write, terminal command shell runner).
  - [**`app/models_registry.py`**](file:///C:/projects/Yukti_AI/backend/app/models_registry.py): Queries local ports to discover active model providers.
  - [**`app/config.py`**](file:///C:/projects/Yukti_AI/backend/app/config.py): Key mappings for NIM endpoints, URLs, and defaults.
- [**`frontend/`**](file:///C:/projects/Yukti_AI/frontend): Vite + React + TypeScript App.
  - [**`src/App.tsx`**](file:///C:/projects/Yukti_AI/frontend/src/App.tsx): Main dashboard (header, activity bar, sidebar tabs, top console, code workspace, bottom status bar).
  - [**`src/index.css`**](file:///C:/projects/Yukti_AI/frontend/src/index.css): Light-mode Apple glassmorphism styling, animated pastels, and agent glowing shadows.

---

## 🚀 Setup & Installation

### Prerequisities
Ensure you have **Python 3.10+** and **Node.js v25+** installed on your system.

### 1. Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # Linux/macOS:
   source .venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install the node packages:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the local interface: **`http://localhost:5173/`**

---

## 💡 How to Run a Build
1. Open the UI at `http://localhost:5173/`.
2. Navigate to the **BYOM Routing** tab in the sidebar and click **Detect** to hook local model backends.
3. Click the **Browse...** button in the top panel to launch the Windows Explorer directory dialog and select your work folder.
4. Input your high-level goal in the massive text area.
5. Select a preset from the **Marketplace** (or choose **Smart Routing**).
6. Click **Deploy Agent Team** to start the pipeline and watch the multi-agent software engineering lifecycle compile!
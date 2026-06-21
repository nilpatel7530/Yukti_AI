# Antigravity System Architecture

This document describes the design, pipeline flow, and technical modules of the Antigravity Agentic Software Development Operating System.

## System Topology Overview

Antigravity operates as a decoupled local-first development system, separating the user interface from the agent runtime:

```mermaid
graph TD
    A[Frontend React Dashboard] <-->|Server-Sent Events / HTTP| B[FastAPI Agent Runtime]
    B -->|Workspace Discovery| C[MCP Tools System]
    B -->|Model Smart Router| D[NVIDIA NIM Cloud / Local LLMs]
    C -->|Filsystem Operations| E[Target Projects Sandbox]
```

---

## 1. Multi-Agent Engine (`backend/app/agent_core.py`)

The runtime coordinates a team of specialized agent roles, implementing a phase-based loop:

```mermaid
sequenceDiagram
    participant U as User
    participant P as Planner
    participant R as Research
    participant C as Coder
    participant V as Reviewer
    participant D as DevOps

    U->>P: Submit Goal
    P->>R: Research Tech Setup
    R-->>P: Return Documentation
    P-->>U: Stream Project Phase Plan
    loop For Each Phase File
        C->>R: Fetch structural standards
        R-->>C: Structural standards
        C-->>U: Stream character delta (SSE)
        C->>V: Dispatch code block
        V-->>U: Stream Quality Review Report
    end
    D->>U: Execute build compiler check
    D->>U: Execute Git init & commit
```

### Agent Roles & Specs
1. **Planner Agent:** Analyzes the target goal, searches documentation, and outputs a JSON array representing the sequential build phases.
2. **Research Agent:** Performs contextual searches for framework rules and layout formats, reducing LLM hallucinations.
3. **Coder Agent:** Generates production-ready code. Character deltas are streamed directly to the frontend workspace editor.
4. **Reviewer Agent:** Validates completed code modules for syntax errors, performance bottlenecks, and security vulnerabilities.
5. **DevOps Agent:** Writes a target `Dockerfile`, runs compilers (`php -l` or `python -m py_compile`), and commits changes.

---

## 2. Voice-First Engine & Wake Word Loop

The hands-free execution is handled via browser WebSpeech and backend NLP mapping:

```mermaid
graph LR
    A[Microphone Listener] -->|Auto-Listen Loop| B{Wake Word: "Yukti"?}
    B -->|No| A
    B -->|Yes| C{Contains command?}
    C -->|No| D[Standby Greetings TTS]
    C -->|Yes| E[Execute hands-free command]
    D --> A
    E --> A
```

### Execution Channels
- **Auto-Listen:** Continuous speech monitoring via `webkitSpeechRecognition`. Loop feedback is mitigated by disabling STT during synthesis (`speechSynthesis.speak`).
- **Wake Word matching:** Matches `"Yukti"`, `"Hey Yukti"`, or phonetic matches like `yukt`, `yukthi`, `ukti`, etc.
- **Hands-Free Directives:**
  - *Folder Picker:* `"open project"` triggers `handleBrowseDirectory()`.
  - *DevOps Tests:* `"run tests"` triggers containerized compilation.
  - *Automated Save:* `"commit changes"` stages files and commits.
  - *Ship Build:* `"deploy to production"` triggers production Docker builds.

---

## 3. Contextual Memory System

Memory preferences are loaded from the UI settings and appended to the user goal prompt context, guiding LLM generation:
- **Preferred Framework:** Appends layout requirements (e.g. *Laravel* directories).
- **Preferred Database:** Directs entity designs (e.g. *MySQL* configurations).
- **Preferred UI:** Injects stylesheet selectors (e.g. *Tailwind CSS* classes).
- **Preferred Hosting:** Adapts server setup (e.g. *Cloudflare + VPS* configuration).

---

## 4. SSE Events Pipeline (`backend/app/main.py`)

Status and code chunk updates are dispatched as text streams utilizing FastAPI's `StreamingResponse`:
- `event: routing_info`: Routes model keys and parameters.
- `event: status`: Dispatches agent role transition logs.
- `event: plan`: Streams the draft checklist array.
- `event: code_stream_start`: Opens the file buffer.
- `event: code_chunk`: Streams typing characters.
- `event: code_stream_end`: Closes the file editor stream.
- `event: review`: Delivers the reviewer's markdown report.

# Antigravity Design System & Component Spec

This document details the visual design specifications, Skueomorphic Apple "Liquid Glass" styling tokens, layouts, components, and animations of the Antigravity UI.

---

## 🎨 1. Design System & CSS Tokens (`frontend/src/index.css`)

Antigravity features a skeuomorphic Light Glass theme that mimics the Apple Sonoma/Tahoe glass interface. It handles custom light and dark modes utilizing HSL variables and linear gradients.

### Core Visual Variables

| Token Class | Variable | Light Mode | Dark Mode | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Backgrounds** | `--bg-body` | Pastel light-blue gradient | Deep dark-indigo gradient | Animated multi-stop linear background |
| | `--bg-header` | `rgba(255, 255, 255, 0.55)` | `rgba(15, 23, 42, 0.55)` | Translucent header backdrop |
| | `--bg-editor` | `rgba(255, 255, 255, 0.75)` | `rgba(15, 23, 42, 0.5)` | Soft glass editor backdrop |
| **Borders** | `--border-glass`| `rgba(255, 255, 255, 0.65)` | `rgba(255, 255, 255, 0.1)` | Fine specular edge boundary |
| | `--border-highlight`| `rgba(255, 255, 255, 0.85)`| `rgba(255, 255, 255, 0.06)`| Inside specular light rim |
| **Shadows** | `--shadow-subtle`| `0 4px 12px rgba(15,23,42,0.02)`| `0 4px 12px rgba(0,0,0,0.35)` | Flat overlay depth shadow |
| | `--shadow-liquid`| Purple ambient glow | Dense dark shadow drop | Ambient glow overlay |

### Accent Palette
- **Planning Agent:** Violet (`#A78BFA` / `--color-planner`)
- **Coding Agent:** Cyber Blue (`#3B82F6` / `--color-coder`)
- **Reviewer Agent:** Emerald Green (`#10B981` / `--color-reviewer`)
- **DevOps Agent:** Sunset Orange (`#F97316` / `--color-devops`)
- **Research Agent:** Amber Yellow (`#EAB308` / `--color-research`)
- **System Indicator:** Indigo (`#6366F1` / `--color-system`)

---

## 📐 2. Layout Grid Specs

The system divides the viewport into a 3x3 Skeuomorphic Grid:

```
+-------------------------------------------------------------+
|                     HEADER (Height: 56px)                   |
+----+-----------------------+--------------------------------+
| A  |    SIDEBAR DRAWER     |       MAIN CONSOLE AREA        |
| C  |    (Width: 260px)     |       (Height: 230px)          |
| T  |                       +--------------------------------+
| I  |                       |         CODE WORKSPACE         |
| V  |                       |                                |
| I  |                       |                                |
| T  |                       |                                |
| Y  |                       |                                |
|    |                       +--------------------------------+
| B  |                       |       TERMINAL CONSOLE         |
| A  |                       |       (Height: 180px)          |
| R  |                       |                                |
+----+-----------------------+--------------------------------+
|                   STATUS BAR (Height: 24px)                 |
+-------------------------------------------------------------+
```

- **Activity Bar:** Vertical 56px navigation bar holding toggle button triggers.
- **Sidebar Drawer:** 260px panel loading explorer trees, settings, MCP dashboard, or preset marketplace.
- **Workspace Split:** Sub-divided vertically into the code editor/console and a 340px right panel containing agent node status bubbles and voice controls.

---

## 🧩 3. Key Components & Elements

### Header Bar
- **App Logo & Title:** 36px speculative logo with dynamic H1 naming.
- **Smart Model Status:** Visual tag linking active NIM routing connections.
- **Offline Simulation:** Checkbox toggle mapping offline simulated model responses.
- **Tahoe Theme Toggler:** Specular sliding switch widget toggling between light and dark themes.

### File Explorer (`explorer`)
- **Directory Path display:** Renders the folder name.
- **File Nodes list:** Specular item blocks highlighting the `activeFile` with a soft violet shadow (`--bg-active-item`).

### BYOM Routing panel (`byom`)
- **Model selector boxes:**Specially styled HTML `<select>` dropdowns mapping model endpoints.
- **Port Discovery list:** Status labels indicating Ollama (11434) and LM Studio (1234) connectivity.
- **J.A.R.V.I.S. settings:**
  - Speech-To-Text / Orchestrator dropdowns.
  - Skeuomorphic memory toggle switch (sliding circle indicator).
  - framework, database, and hosting configuration selectors.

### Main Card Console
- **Work Directory inputs:** Specifies the absolute filesystem path and folder ID.
- **"Browse..." button:** Styled skeuomorphic secondary button.
- **Instructions Textarea:** 110px box accepting natural text commands.
- **Action Control buttons:** Premium purple-to-cyber gradient buttons initiating deployments, or secondary red outline buttons halting executions.

### Right Sidebar (Agent Engine & Voice Core)
- **Active Agent Nodes:** Horizontal bubble layout. When an agent is dispatched, the corresponding bubble scale expands (`1.08x`) and animates an ambient pulse glow (`pulseGlow`).
- **J.A.R.V.I.S. Developer Core:**
  - **Auto-Listen Glass Switch:** Apple-style 42px x 22px sliding switch. When activated, the slider slides 20px right and glows purple-cyber.
  - **Mic Activation Button:** 48px circular button. Idle state: transparent. Speaking/Listening: glows red/violet and pulses (`micPulse` / `wakePulse`).
  - **Audio Equalizer Visualizer:** 5-bar voice bouncing visualizer utilizing custom animations (`bounce`) with incremental delay properties.
  - **Transcript Box:** Specular text block outputting real-time spoken transcripts.

---

## ⚡ 4. Animations & Micro-Interactions

### A. Background Animated Pastels
CSS `gradientBG` shifts the background linear gradient angle continuously over 18 seconds, adding visual premium feel.

### B. Mic Pulsating Glow (`micPulse` / `wakePulse`)
- **Active Listening:** Red ambient pulse `0 0 20px rgba(239, 68, 68, 0.8)`.
- **Wake Detected:** Violet-cyber ambient scaling pulse `0 0 30px rgba(124, 58, 237, 0.9)`.

### C. Skeuomorphic Slider Transitions
Switches translate using smooth `cubic-bezier(0.175, 0.885, 0.32, 1.275)` springs, preventing sudden jumps.

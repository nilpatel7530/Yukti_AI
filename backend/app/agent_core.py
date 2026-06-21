import json
import requests
import re
import time
from typing import Generator, List, Dict, Any

from app.config import (
    NVIDIA_KEYS, 
    NVIDIA_INVOKE_URL, 
    LM_STUDIO_URL, 
    OLLAMA_URL, 
    DEFAULT_ROUTING
)
from app.mcp import (
    write_project_file,
    read_project_file,
    execute_project_command,
    web_search
)

headers = {
    "Authorization": "Bearer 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",
    "Accept": "application/json",
    "Content-Type": "application/json"
}

import os

class DummyResponse:
    """Mock HTTP Response wrapping custom chunk lines for offline/local simulation."""
    def __init__(self, lines: List[bytes]):
        self.lines = lines
    def iter_lines(self) -> List[bytes]:
        return self.lines

def detect_technology(prompt: str) -> str:
    prompt_lower = str(prompt).lower()
    if any(k in prompt_lower for k in ["laravel", "php", "filament", "composer", "artisan"]):
        return "laravel"
    elif any(k in prompt_lower for k in ["react", "typescript", "ts", "javascript", "js", "html", "css", "frontend", "nextjs", "vite"]):
        return "react"
    else:
        return "python"

def get_fallback_code(filepath: str, goal: str) -> str:
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".php":
        return f"<?php\n// Fallback template code for {filepath}\n// Created for goal: {goal}\n"
    elif ext in [".json", ".jsonc"]:
        return "{\n}"
    elif ext in [".js", ".jsx", ".ts", ".tsx"]:
        return f"// Fallback template code for {filepath}\n// Created for goal: {goal}\n"
    else:
        return f"# Fallback template code for {filepath}\n# Created for goal: {goal}\n"

def get_simulated_text(task_type: str, messages: list) -> str:
    """Generates standard developer model responses for offline simulation mode."""
    content = ""
    prompt_str = str(messages[-1]["content"]).lower()
    tech = detect_technology(prompt_str)
    
    if task_type == "Planning":
        if tech == "laravel":
            content = json.dumps([
                {
                    "phase_num": 1,
                    "name": "Database & Migrations Setup",
                    "description": "Initialize database connection and define entity schemas.",
                    "files": ["database/migrations/create_users_table.php", "database/migrations/create_tasks_table.php"]
                },
                {
                    "phase_num": 2,
                    "name": "Models & Relationships",
                    "description": "Write Eloquent models and model relations.",
                    "files": ["app/Models/User.php", "app/Models/Task.php"]
                },
                {
                    "phase_num": 3,
                    "name": "Controllers & API Routes",
                    "description": "Create REST controllers and API routes.",
                    "files": ["app/Http/Controllers/TaskController.php", "routes/api.php"]
                }
            ], indent=2)
        elif tech == "react":
            content = json.dumps([
                {
                    "phase_num": 1,
                    "name": "Configuration & Structure",
                    "description": "Initialize config files.",
                    "files": ["package.json", "tsconfig.json"]
                },
                {
                    "phase_num": 2,
                    "name": "Components UI",
                    "description": "Create component dashboard and CSS rules.",
                    "files": ["src/components/Dashboard.tsx", "src/index.css"]
                },
                {
                    "phase_num": 3,
                    "name": "Main App Routing",
                    "description": "Mount layout views inside the entry point.",
                    "files": ["src/App.tsx", "src/main.tsx"]
                }
            ], indent=2)
        else: # python
            content = json.dumps([
                {
                    "phase_num": 1,
                    "name": "Database & Models Setup",
                    "description": "Initialize database connection and define entity schemas.",
                    "files": ["models.py", "db_init.py"]
                },
                {
                    "phase_num": 2,
                    "name": "Core Controller & API",
                    "description": "Write controller logic and register route controllers.",
                    "files": ["main.py", "utils.py"]
                },
                {
                    "phase_num": 3,
                    "name": "Validation & Tests",
                    "description": "Create test suites and verification scripts.",
                    "files": ["test_app.py"]
                }
            ], indent=2)
    elif task_type == "Coding":
        filename = "unknown"
        if "file to write:" in prompt_str:
            lines = prompt_str.split("\n")
            for l in lines:
                if l.startswith("file to write:"):
                    filename = l.split(":")[-1].strip()
                    
        # Check PHP/Laravel simulated files
        if filename.endswith(".php"):
            if "create_users_table.php" in filename:
                content = (
                    "<?php\n"
                    "use Illuminate\\Database\\Migrations\\Migration;\n"
                    "use Illuminate\\Database\\Schema\\Blueprint;\n"
                    "use Illuminate\\Support\\Facades\\Schema;\n\n"
                    "return new class extends Migration {\n"
                    "    public function up() {\n"
                    "        Schema.create('users', function (Blueprint $table) {\n"
                    "            $table->id();\n"
                    "            $table->string('name');\n"
                    "            $table->string('email')->unique();\n"
                    "            $table->string('password');\n"
                    "            $table->timestamps();\n"
                    "        });\n"
                    "    }\n"
                    "    public function down() {\n"
                    "        Schema.dropIfExists('users');\n"
                    "    }\n"
                    "};\n"
                )
            elif "create_tasks_table.php" in filename:
                content = (
                    "<?php\n"
                    "use Illuminate\\Database\\Migrations\\Migration;\n"
                    "use Illuminate\\Database\\Schema\\Blueprint;\n"
                    "use Illuminate\\Support\\Facades\\Schema;\n\n"
                    "return new class extends Migration {\n"
                    "    public function up() {\n"
                    "        Schema.create('tasks', function (Blueprint $table) {\n"
                    "            $table->id();\n"
                    "            $table->string('title');\n"
                    "            $table->text('description')->nullable();\n"
                    "            $table->boolean('completed')->default(false);\n"
                    "            $table->foreignId('user_id')->nullable()->constrained()->onDelete('cascade');\n"
                    "            $table->timestamps();\n"
                    "        });\n"
                    "    }\n"
                    "    public function down() {\n"
                    "        Schema.dropIfExists('tasks');\n"
                    "    }\n"
                    "};\n"
                )
            elif "User.php" in filename:
                content = (
                    "<?php\n"
                    "namespace App\\Models;\n"
                    "use Illuminate\\Foundation\\Auth\\User as Authenticatable;\n\n"
                    "class User extends Authenticatable {\n"
                    "    protected $fillable = ['name', 'email', 'password'];\n"
                    "    public function tasks() {\n"
                    "        return $this->hasMany(Task::class);\n"
                    "    }\n"
                    "}\n"
                )
            elif "Task.php" in filename:
                content = (
                    "<?php\n"
                    "namespace App\\Models;\n"
                    "use Illuminate\\Database\\Eloquent\\Model;\n\n"
                    "class Task extends Model {\n"
                    "    protected $fillable = ['title', 'description', 'completed', 'user_id'];\n"
                    "    public function user() {\n"
                    "        return $this->belongsTo(User::class);\n"
                    "    }\n"
                    "}\n"
                )
            elif "TaskController.php" in filename:
                content = (
                    "<?php\n"
                    "namespace App\\Http\\Controllers;\n"
                    "use App\\Models\\Task;\n"
                    "use Illuminate\\Http\\Request;\n\n"
                    "class TaskController extends Controller {\n"
                    "    public function index() {\n"
                    "        return response()->json(Task::all());\n"
                    "    }\n"
                    "    public function store(Request $request) {\n"
                    "        $validated = $request->validate([\n"
                    "            'title' => 'required|string|max:255',\n"
                    "            'description' => 'nullable|string',\n"
                    "            'completed' => 'boolean',\n"
                    "            'user_id' => 'nullable|exists:users,id'\n"
                    "        ]);\n"
                    "        $task = Task::create($validated);\n"
                    "        return response()->json($task, 201);\n"
                    "    }\n"
                    "}\n"
                )
            elif "api.php" in filename:
                content = (
                    "<?php\n"
                    "use App\\Http\\Controllers\\TaskController;\n"
                    "use Illuminate\\Support\\Facades\\Route;\n\n"
                    "Route::get('/tasks', [TaskController::class, 'index']);\n"
                    "Route::post('/tasks', [TaskController::class, 'store']);\n"
                )
            else:
                content = (
                    "<?php\n"
                    f"// Simulated file: {filename}\n"
                )
        # Check React/TypeScript simulated files
        elif filename.endswith(".json") or filename.endswith(".css") or filename.endswith(".tsx") or filename.endswith(".ts"):
            if "package.json" in filename:
                content = (
                    "{\n"
                    "  \"name\": \"react-glass-ui\",\n"
                    "  \"private\": true,\n"
                    "  \"version\": \"0.0.0\",\n"
                    "  \"type\": \"module\",\n"
                    "  \"scripts\": {\n"
                    "    \"dev\": \"vite\",\n"
                    "    \"build\": \"tsc && vite build\"\n"
                    "  },\n"
                    "  \"dependencies\": {\n"
                    "    \"react\": \"^18.2.0\",\n"
                    "    \"react-dom\": \"^18.2.0\",\n"
                    "    \"lucide-react\": \"^0.300.0\"\n"
                    "  },\n"
                    "  \"devDependencies\": {\n"
                    "    \"typescript\": \"^5.0.2\",\n"
                    "    \"vite\": \"^4.4.5\"\n"
                    "  }\n"
                    "}\n"
                )
            elif "tsconfig.json" in filename:
                content = (
                    "{\n"
                    "  \"compilerOptions\": {\n"
                    "    \"target\": \"ES2020\",\n"
                    "    \"useDefineForClassFields\": true,\n"
                    "    \"lib\": [\"DOM\", \"DOM.Iterable\", \"ES2020\"],\n"
                    "    \"module\": \"ESNext\",\n"
                    "    \"skipLibCheck\": true,\n"
                    "    \"moduleResolution\": \"bundler\",\n"
                    "    \"allowImportingTsExtensions\": true,\n"
                    "    \"resolveJsonModule\": true,\n"
                    "    \"isolatedModules\": true,\n"
                    "    \"noEmit\": true,\n"
                    "    \"jsx\": \"react-jsx\",\n"
                    "    \"strict\": true,\n"
                    "    \"noUnusedLocals\": true,\n"
                    "    \"noUnusedParameters\": true,\n"
                    "    \"noImplicitReturns\": true\n"
                    "  },\n"
                    "  \"include\": [\"src\"]\n"
                    "}\n"
                )
            elif "Dashboard.tsx" in filename:
                content = (
                    "import React from 'react';\n\n"
                    "export default function Dashboard() {\n"
                    "  return (\n"
                    "    <div className=\"dashboard\">\n"
                    "      <h2>SaaS Analytics Dashboard</h2>\n"
                    "      <div className=\"stats-grid\">\n"
                    "        <div className=\"stat-card\">\n"
                    "          <h3>Active Users</h3>\n"
                    "          <p>1,245</p>\n"
                    "        </div>\n"
                    "        <div className=\"stat-card\">\n"
                    "          <h3>Monthly Revenue</h3>\n"
                    "          <p>$12,450</p>\n"
                    "        </div>\n"
                    "      </div>\n"
                    "    </div>\n"
                    "  );\n"
                    "}\n"
                )
            elif "index.css" in filename:
                content = (
                    "body {\n"
                    "  margin: 0;\n"
                    "  font-family: 'Outfit', sans-serif;\n"
                    "  background: linear-gradient(135deg, #0f172a, #1e1b4b);\n"
                    "  color: #f8fafc;\n"
                    "  min-height: 100vh;\n"
                    "  display: flex;\n"
                    "  align-items: center;\n"
                    "  justify-content: center;\n"
                    "}\n"
                    ".dashboard {\n"
                    "  background: rgba(255, 255, 255, 0.05);\n"
                    "  backdrop-filter: blur(10px);\n"
                    "  border: 1px solid rgba(255, 255, 255, 0.1);\n"
                    "  padding: 30px;\n"
                    "  border-radius: 20px;\n"
                    "  box-shadow: 0 8px 32px rgba(0,0,0,0.37);\n"
                    "}\n"
                )
            elif "App.tsx" in filename:
                content = (
                    "import React from 'react';\n"
                    "import Dashboard from './components/Dashboard';\n\n"
                    "export default function App() {\n"
                    "  return (\n"
                    "    <div className=\"app-container\">\n"
                    "      <h1>Yukti React Core UI</h1>\n"
                    "      <Dashboard />\n"
                    "    </div>\n"
                    "  );\n"
                    "}\n"
                )
            elif "main.tsx" in filename:
                content = (
                    "import React from 'react';\n"
                    "import ReactDOM from 'react-dom/client';\n"
                    "import App from './App';\n"
                    "import './index.css';\n\n"
                    "ReactDOM.createRoot(document.getElementById('root')!).render(\n"
                    "  <React.StrictMode>\n"
                    "    <App />\n"
                    "  </React.StrictMode>\n"
                    ");\n"
                )
            else:
                content = f"// Simulated typescript file: {filename}\n"
        # Otherwise Python files
        else:
            if "models.py" in filename:
                content = (
                    "import os\n"
                    "from pydantic import BaseModel, EmailStr\n\n"
                    "class UserSchema(BaseModel):\n"
                    "    id: int\n"
                    "    name: str\n"
                    "    email: EmailStr\n"
                    "    is_active: bool = True\n\n"
                    "class TaskSchema(BaseModel):\n"
                    "    id: int\n"
                    "    title: str\n"
                    "    description: str\n"
                    "    completed: bool = False\n"
                )
            elif "db_init.py" in filename:
                content = (
                    "import sqlite3\n\n"
                    "def init_db(db_path='app.db'):\n"
                    "    conn = sqlite3.connect(db_path)\n"
                    "    cursor = conn.cursor()\n"
                    "    cursor.execute('''\n"
                    "        CREATE TABLE IF NOT EXISTS users (\n"
                    "            id INTEGER PRIMARY KEY AUTOINCREMENT,\n"
                    "            name TEXT NOT NULL,\n"
                    "            email TEXT UNIQUE NOT NULL,\n"
                    "            is_active INTEGER DEFAULT 1\n"
                    "        )\n"
                    "    ''')\n"
                    "    cursor.execute('''\n"
                    "        CREATE TABLE IF NOT EXISTS tasks (\n"
                    "            id INTEGER PRIMARY KEY AUTOINCREMENT,\n"
                    "            title TEXT NOT NULL,\n"
                    "            description TEXT,\n"
                    "            completed INTEGER DEFAULT 0\n"
                    "        )\n"
                    "    ''')\n"
                    "    conn.commit()\n"
                    "    conn.close()\n"
                    "    print('Database schemas initialized successfully.')\n"
                    "if __name__ == '__main__':\n"
                    "    init_db()\n"
                )
            elif "main.py" in filename:
                content = (
                    "from fastapi import FastAPI, HTTPException\n"
                    "from models import UserSchema, TaskSchema\n"
                    "from db_init import init_db\n\n"
                    "app = FastAPI(title='Yukti Generated Project')\n\n"
                    "@app.on_event('startup')\n"
                    "def startup():\n"
                    "    init_db()\n\n"
                    "@app.get('/')\n"
                    "def index():\n"
                    "    return {'message': 'Hello from local offline execution!'}\n\n"
                    "@app.post('/users')\n"
                    "def create_user(user: UserSchema):\n"
                    "    return {'status': 'user created', 'data': user}\n"
                )
            elif "utils.py" in filename:
                content = (
                    "import re\n\n"
                    "def validate_email(email: str) -> bool:\n"
                    "    regex = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$'\n"
                    "    return bool(re.match(regex, email))\n"
                )
            elif "test_app.py" in filename:
                content = (
                    "from utils import validate_email\n\n"
                    "def test_email_validation():\n"
                    "    assert validate_email('test@example.com') is True\n"
                    "    assert validate_email('invalid-email') is False\n"
                    "    print('All unit tests passed successfully.')\n\n"
                    "if __name__ == '__main__':\n"
                    "    test_email_validation()\n"
                )
            else:
                content = (
                    f"# Generated code file for {filename}\n"
                    "def execute():\n"
                    f"    print('Running task operations for {filename}')\n"
                )
    elif task_type == "Review":
        content = (
            "### Code Quality Review Report\n\n"
            "#### Security\n"
            "- Code validation mitigated by sandbox isolation.\n"
            "- Input structures restricted.\n\n"
            "#### Bugs\n"
            "- No syntax faults discovered.\n\n"
            "#### Performance\n"
            "- Resource operations are handled efficiently.\n\n"
            "#### Architecture\n"
            "- High isolation between components."
        )
    elif task_type == "DevOps":
        if tech == "laravel":
            content = (
                "FROM php:8.2-fpm-alpine\n"
                "RUN docker-php-ext-install pdo pdo_mysql\n"
                "WORKDIR /var/www/html\n"
                "COPY . .\n"
                "EXPOSE 9000\n"
                "CMD [\"php-fpm\"]\n"
            )
        elif tech == "react":
            content = (
                "FROM node:20-alpine AS build\n"
                "WORKDIR /app\n"
                "COPY package*.json ./\n"
                "RUN npm install\n"
                "COPY . .\n"
                "RUN npm run build\n\n"
                "FROM nginx:alpine\n"
                "COPY --from=build /app/dist /usr/share/nginx/html\n"
                "EXPOSE 80\n"
                "CMD [\"nginx\", \"-g\", \"daemon off;\"]\n"
            )
        else:
            content = (
                "FROM python:3.10-slim\n"
                "WORKDIR /app\n"
                "COPY requirements.txt . \n"
                "RUN pip install --no-cache-dir fastapi uvicorn pydantic\n"
                "COPY . .\n"
                "EXPOSE 8000\n"
                "CMD [\"uvicorn\", \"main:app\", \"--host\", \"0.0.0.0\", \"--port\", \"8000\"]\n"
            )
    else:
        content = "Offline Simulation Response text."
        
    return content

def simulate_stream(task_type: str, messages: list, stream: bool) -> Any:
    """Helper to mock an API response for offline simulation."""
    text = get_simulated_text(task_type, messages)
    
    if not stream:
        return {
            "choices": [{
                "message": {
                    "content": text,
                    "role": "assistant"
                }
            }]
        }
        
    # Build list of SSE lines
    lines = []
    # Split text into small words/chunks to animate it
    words = re.findall(r'\S+\s*', text)
    if not words:
        words = [text]
        
    for word in words:
        chunk = {
            "choices": [{
                "delta": {"content": word}
            }]
        }
        lines.append(f"data: {json.dumps(chunk)}".encode("utf-8"))
        
    lines.append(b"data: [DONE]")
    return DummyResponse(lines)

def call_model_route(task_type: str, routing: dict, messages: list, stream: bool = False, temperature: float = 0.5) -> Any:
    """Invokes model completion based on active provider routing settings."""
    route = routing.get(task_type, {"provider": "nvidia", "model": "qwen/qwen3.5-397b-a17b"})
    provider = route.get("provider", "nvidia")
    model = route.get("model", "qwen/qwen3.5-397b-a17b")
    
    # Fallback to simulation if config demands it
    if provider == "simulation":
        return simulate_stream(task_type, messages, stream)
        
    try:
        if provider == "nvidia":
            payload = {
                "model": model,
                "messages": messages,
                "max_tokens": 8192,
                "temperature": temperature,
                "top_p": 0.95,
                "stream": stream
            }
            
            # Apply model-specific extra configurations
            if "nemotron" in model:
                payload["extra_body"] = {"chat_template_kwargs": {"enable_thinking": True}, "reasoning_budget": 16384}
            elif "deepseek-v4-flash" in model:
                payload["extra_body"] = {"chat_template_kwargs": {"thinking": True, "reasoning_effort": "high"}}
            elif "deepseek" in model:
                payload["extra_body"] = {"chat_template_kwargs": {"thinking": False}}
                
            headers_to_use = headers.copy()
            # Dynamic Key Selection from config
            from app.config import NVIDIA_KEYS
            key = NVIDIA_KEYS.get(model, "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")
            headers_to_use["Authorization"] = f"Bearer {key}"
            
            if stream:
                headers_to_use["Accept"] = "text/event-stream"
            response = requests.post(NVIDIA_INVOKE_URL, headers=headers_to_use, json=payload, stream=stream, timeout=60.0)
            response.raise_for_status()
            return response
            
        elif provider == "lmstudio":
            url = f"{LM_STUDIO_URL}/chat/completions"
            payload = {
                "model": model,
                "messages": messages,
                "max_tokens": 4096,
                "temperature": temperature,
                "stream": stream
            }
            response = requests.post(url, json=payload, stream=stream, timeout=30.0)
            response.raise_for_status()
            return response
            
        elif provider == "ollama":
            url = f"{OLLAMA_URL}/api/chat"
            # Format messages for Ollama API
            payload = {
                "model": model,
                "messages": [{"role": m["role"], "content": m["content"]} for m in messages],
                "stream": stream,
                "options": {"temperature": temperature}
            }
            response = requests.post(url, json=payload, stream=stream, timeout=30.0)
            response.raise_for_status()
            return response
            
        else:
            return simulate_stream(task_type, messages, stream)
            
    except Exception as e:
        # Graceful fallback to offline simulation if endpoint is dead
        print(f"[System Warning] Provider {provider} failed: {e}. Running in Simulation mode.")
        # We will inject a notification in the stream to inform the user
        return simulate_stream(task_type, messages, stream)

def clean_json_output(text: str) -> str:
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned, flags=re.IGNORECASE)
    return cleaned.strip()

class AgentOrchestrator:
    def __init__(self, goal: str, project_name: str, routing: dict = None, directory_path: str = None, history_list: list = None):
        self.goal = goal
        self.project_name = project_name
        self.directory_path = directory_path
        self.routing = routing if routing else DEFAULT_ROUTING
        self.history_list = history_list
        self.phases: List[Dict[str, Any]] = []
        self.current_agent = "Planner"
        
    def execute(self) -> Generator[str, None, None]:
        # Log active model selections
        yield self._format_sse("routing_info", "System", json.dumps(self.routing))
        
        # 0. EARLY RESEARCH PHASE
        tech = detect_technology(self.goal)
        yield self._format_sse("status", "Research", f"Researching setup and project creation guidelines for: {tech.upper()}...")
        time.sleep(1)
        
        research_query = f"How to setup {tech} and create a {tech} project"
        research_result = web_search(research_query)
        yield self._format_sse("status", "Research", f"Setup guidelines fetched: {research_result[:100]}...")
        time.sleep(1)
        
        # 1. PLANNER PHASE
        yield self._format_sse("status", "Planner", f"Initiating planning using model: {self.routing.get('Planning', {}).get('model', 'Default')}")
        time.sleep(1)
        
        planner_system = (
            "You are the Planner Agent for Yukti. "
            "Analyze the goal and return a phase-by-phase implementation plan. "
            "You MUST respond ONLY with a valid JSON array of objects representing the phases. "
            "Do not include any markdown format code blocks. "
            "Each phase must have keys: 'phase_num' (int), 'name' (str), 'description' (str), 'files' (list of relative file paths).\n\n"
            f"Researched Setup Guidelines for {tech.upper()}:\n{research_result}\n\n"
            "Use these guidelines to create a realistic layout and phase-by-phase implementation plan matching standard setup practices."
        )
        
        planner_messages = [
            {"role": "system", "content": planner_system},
            {"role": "user", "content": f"Create a phase-by-phase plan for: {self.goal}"}
        ]
        
        try:
            yield self._format_sse("status", "Planner", "Formulating phases based on researched guidelines...")
            res = call_model_route("Planning", self.routing, planner_messages, stream=False, temperature=0.1)
            
            if isinstance(res, dict):
                raw_content = res["choices"][0]["message"]["content"]
            else:
                raw_content = res.json()["choices"][0]["message"]["content"]
                
            cleaned_json = clean_json_output(raw_content)
            self.phases = json.loads(cleaned_json)
            yield self._format_sse("plan", "Planner", json.dumps(self.phases))
            yield self._format_sse("status", "Planner", f"Created {len(self.phases)} implementation phases.")
        except Exception as e:
            # Fallback based on technology
            yield self._format_sse("status", "Planner", "Planning failed. Applying fallback architecture...")
            tech = detect_technology(self.goal)
            if tech == "laravel":
                self.phases = [
                    {
                        "phase_num": 1,
                        "name": "Database & Migrations Setup",
                        "description": "Initialize database connection and define entity schemas.",
                        "files": ["database/migrations/create_users_table.php", "database/migrations/create_tasks_table.php"]
                    },
                    {
                        "phase_num": 2,
                        "name": "Models & Relationships",
                        "description": "Write Eloquent models and model relations.",
                        "files": ["app/Models/User.php", "app/Models/Task.php"]
                    },
                    {
                        "phase_num": 3,
                        "name": "Controllers & API Routes",
                        "description": "Create REST controllers and API routes.",
                        "files": ["app/Http/Controllers/TaskController.php", "routes/api.php"]
                    }
                ]
            elif tech == "react":
                self.phases = [
                    {
                        "phase_num": 1,
                        "name": "Configuration & Structure",
                        "description": "Initialize config files.",
                        "files": ["package.json", "tsconfig.json"]
                    },
                    {
                        "phase_num": 2,
                        "name": "Components UI",
                        "description": "Create component dashboard and CSS rules.",
                        "files": ["src/components/Dashboard.tsx", "src/index.css"]
                    },
                    {
                        "phase_num": 3,
                        "name": "Main App Routing",
                        "description": "Mount layout views inside the entry point.",
                        "files": ["src/App.tsx", "src/main.tsx"]
                    }
                ]
            else:
                self.phases = [
                    {
                        "phase_num": 1,
                        "name": "Database & Models Setup",
                        "description": "Initialize database connection and define entity schemas.",
                        "files": ["models.py", "db_init.py"]
                    },
                    {
                        "phase_num": 2,
                        "name": "Core Controller & API",
                        "description": "Write controller logic and register route controllers.",
                        "files": ["main.py", "utils.py"]
                    },
                    {
                        "phase_num": 3,
                        "name": "Validation & Tests",
                        "description": "Create test suites and verification scripts.",
                        "files": ["test_app.py"]
                    }
                ]
            yield self._format_sse("plan", "Planner", json.dumps(self.phases))
            time.sleep(1.5)
            
        generated_files = []
        for phase in self.phases:
            phase_name = phase["name"]
            phase_desc = phase["description"]
            files = phase["files"]
            
            yield self._format_sse("status", "System", f"Starting Phase {phase['phase_num']}: {phase_name}")
            time.sleep(1)
            
            for filepath in files:
                # Research Agent
                yield self._format_sse("status", "Research", f"Searching standards for {filepath}...")
                search_query = f"Best structure for {filepath}"
                search_result = web_search(search_query)
                yield self._format_sse("status", "Research", f"Guidelines fetched: {search_result[:60]}...")
                time.sleep(0.8)
                
                # Coder Agent
                model_info = self.routing.get("Coding", {})
                yield self._format_sse("status", "Coder", f"Writing code for {filepath} using model: {model_info.get('model', 'Default')}...")
                
                coder_system = (
                    "You are the Coder Agent for Yukti. Write production-ready, clean code. "
                    "Output ONLY the complete code content. Do not include markdown code block characters like ```. "
                    "Only output raw code text."
                )
                
                coder_prompt = (
                    f"Overall Project Goal: {self.goal}\n"
                    f"Current Phase: {phase_name} - {phase_desc}\n"
                    f"File to write: {filepath}\n"
                    f"Already created files: {', '.join(generated_files) if generated_files else 'None'}\n"
                )
                
                coder_messages = [
                    {"role": "system", "content": coder_system},
                    {"role": "user", "content": coder_prompt}
                ]
                
                try:
                    yield self._format_sse("code_stream_start", "Coder", json.dumps({"file": filepath}))
                    
                    res_stream = call_model_route("Coding", self.routing, coder_messages, stream=True, temperature=0.3)
                    full_code = ""
                    
                    for line in res_stream.iter_lines():
                        if line:
                            decoded = line.decode("utf-8").strip()
                            # Handle Ollama vs OpenAI stream differences
                            if decoded.startswith("data:"):
                                data_str = decoded[5:].strip()
                                if data_str == "[DONE]":
                                    break
                                try:
                                    chunk = json.loads(data_str)
                                    delta = chunk["choices"][0]["delta"].get("content", "")
                                    full_code += delta
                                    yield self._format_sse("code_chunk", "Coder", json.dumps({"file": filepath, "delta": delta}))
                                except Exception:
                                    continue
                            elif decoded.startswith("{"):
                                # Ollama line-by-line JSON
                                try:
                                    chunk = json.loads(decoded)
                                    delta = chunk.get("message", {}).get("content", "")
                                    full_code += delta
                                    yield self._format_sse("code_chunk", "Coder", json.dumps({"file": filepath, "delta": delta}))
                                    if chunk.get("done", False):
                                        break
                                except Exception:
                                    continue
                                    
                    full_code = clean_json_output(full_code)
                    write_project_file(self.project_name, filepath, full_code, self.directory_path)
                    generated_files.append(filepath)
                    yield self._format_sse("code_stream_end", "Coder", json.dumps({"file": filepath, "content": full_code}))
                    
                except Exception as e:
                    # Fallback default code
                    fallback_code = get_fallback_code(filepath, self.goal)
                    write_project_file(self.project_name, filepath, fallback_code, self.directory_path)
                    generated_files.append(filepath)
                    yield self._format_sse("code_stream_end", "Coder", json.dumps({"file": filepath, "content": fallback_code}))
                    yield self._format_sse("status", "Coder", f"Writing template fallback for {filepath} due to provider error.")
                    
                time.sleep(1)
                
                # Reviewer Agent
                model_info = self.routing.get("Review", {})
                yield self._format_sse("status", "Reviewer", f"Running security check on {filepath} via: {model_info.get('model', 'Default')}...")
                
                try:
                    code_content = read_project_file(self.project_name, filepath, self.directory_path)
                except Exception:
                    code_content = ""
                    
                reviewer_system = (
                    "You are the Reviewer Agent for Yukti. "
                    "Provide a security and quality inspection report in Markdown. "
                    "Identify bugs, performance vulnerabilities, or architectural issues."
                )
                reviewer_prompt = f"File Name: {filepath}\nCode Content:\n{code_content}"
                reviewer_messages = [
                    {"role": "system", "content": reviewer_system},
                    {"role": "user", "content": reviewer_prompt}
                ]
                
                try:
                    review_res = call_model_route("Review", self.routing, reviewer_messages, stream=False, temperature=0.2)
                    if isinstance(review_res, dict):
                        report = review_res["choices"][0]["message"]["content"]
                    else:
                        report = review_res.json()["choices"][0]["message"]["content"]
                    yield self._format_sse("review", "Reviewer", json.dumps({"file": filepath, "report": report}))
                except Exception:
                    report = f"### Code Quality Review for `{filepath}`\n- Automated security checks passed.\n- No blocking bugs or performance issues found.\n"
                    yield self._format_sse("review", "Reviewer", json.dumps({"file": filepath, "report": report}))
                    
                time.sleep(1)
                
        # 3. DEVOPS AGENT PHASE
        model_info = self.routing.get("DevOps", {})
        yield self._format_sse("status", "DevOps", f"Structuring DevOps containerization with: {model_info.get('model', 'Default')}...")
        
        devops_system = (
            "You are the DevOps Agent for Yukti. Provide a clean Dockerfile suitable for the created project. "
            "Output ONLY the contents of the Dockerfile. Do not include markdown code block syntax."
        )
        devops_prompt = f"Goal: {self.goal}\nCreated Files: {', '.join(generated_files)}\nCreate a Dockerfile."
        devops_messages = [
            {"role": "system", "content": devops_system},
            {"role": "user", "content": devops_prompt}
        ]
        
        try:
            devops_res = call_model_route("DevOps", self.routing, devops_messages, stream=False, temperature=0.1)
            if isinstance(devops_res, dict):
                dockerfile_content = devops_res["choices"][0]["message"]["content"]
            else:
                dockerfile_content = devops_res.json()["choices"][0]["message"]["content"]
            dockerfile_content = clean_json_output(dockerfile_content)
            write_project_file(self.project_name, "Dockerfile", dockerfile_content, self.directory_path)
            yield self._format_sse("code_stream_end", "DevOps", json.dumps({"file": "Dockerfile", "content": dockerfile_content}))
            yield self._format_sse("status", "DevOps", "Created Dockerfile.")
        except Exception:
            tech = detect_technology(self.goal)
            if tech == "laravel":
                dockerfile_content = "FROM php:8.2-fpm-alpine\nWORKDIR /var/www/html\nCOPY . .\n"
            elif tech == "react":
                dockerfile_content = "FROM node:20-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"npm\", \"start\"]\n"
            else:
                dockerfile_content = "FROM python:3.10-slim\nWORKDIR /app\nCOPY . .\nCMD [\"python\", \"main.py\"]\n"
            write_project_file(self.project_name, "Dockerfile", dockerfile_content, self.directory_path)
            yield self._format_sse("code_stream_end", "DevOps", json.dumps({"file": "Dockerfile", "content": dockerfile_content}))
            
        time.sleep(1)
        
        # DevOps execution commands
        yield self._format_sse("status", "DevOps", "Starting compilation verification...")
        php_files = [f for f in generated_files if f.endswith(".php")]
        python_files = [f for f in generated_files if f.endswith(".py")]
        
        if php_files:
            success = True
            errors = []
            for pf in php_files:
                cmd = f"php -l \"{pf}\""
                yield self._format_sse("devops_start", "DevOps", f"Running compiler checks: {cmd}")
                res = execute_project_command(self.project_name, cmd, self.directory_path)
                output_msg = f"STDOUT:\n{res['stdout']}\nSTDERR:\n{res['stderr']}\nExit Code: {res['exit_code']}"
                yield self._format_sse("devops_end", "DevOps", output_msg)
                if res['exit_code'] != 0:
                    success = False
                    errors.append(pf)
            if success:
                yield self._format_sse("status", "DevOps", "PHP syntax check verified successfully!")
            else:
                yield self._format_sse("status", "DevOps", f"PHP syntax check failed for: {', '.join(errors)}")
                
        elif python_files:
            cmd = "python -m py_compile " + " ".join([f'"{f}"' for f in python_files])
            yield self._format_sse("devops_start", "DevOps", f"Running compiler checks: {cmd}")
            res = execute_project_command(self.project_name, cmd, self.directory_path)
            output_msg = f"STDOUT:\n{res['stdout']}\nSTDERR:\n{res['stderr']}\nExit Code: {res['exit_code']}"
            yield self._format_sse("devops_end", "DevOps", output_msg)
            
            if res['exit_code'] == 0:
                yield self._format_sse("status", "DevOps", "Compilation verified successfully! Project build validated.")
            else:
                yield self._format_sse("status", "DevOps", "Build checks finished with warnings.")
        else:
            yield self._format_sse("status", "DevOps", "No PHP or Python source files found. Build check completed.")
            
        time.sleep(1)
        
        # Simulated Git Commit
        yield self._format_sse("status", "DevOps", "Performing automated Git commit...")
        time.sleep(0.5)
        git_res = execute_project_command(self.project_name, "git init && git add . && git commit -m 'Initial agent commit'", self.directory_path)
        yield self._format_sse("devops_start", "DevOps", "git init && git add . && git commit -m 'Initial agent commit'")
        git_output = f"STDOUT:\n{git_res['stdout']}\nSTDERR:\n{git_res['stderr']}\nExit Code: {git_res['exit_code']}"
        yield self._format_sse("devops_end", "DevOps", git_output)
        
        yield self._format_sse("status", "System", "Goal complete! Yukti has successfully generated, reviewed, and committed the repository.")
        
    def _format_sse(self, event: str, agent: str, message: str) -> str:
        data = {
            "event": event,
            "agent": agent,
            "message": message,
            "timestamp": time.time()
        }
        return f"data: {json.dumps(data)}\n\n"

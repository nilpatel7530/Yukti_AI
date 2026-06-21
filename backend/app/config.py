import os

# Cloud Model Keys & Endpoints
NVIDIA_INVOKE_URL = "https://integrate.api.nvidia.com/v1/chat/completions"

NVIDIA_KEYS = {
    "qwen/qwen3.5-397b-a17b": os.environ.get("NVIDIA_API_KEY_QWEN", os.environ.get("NVIDIA_API_KEY", "")),
    "stepfun-ai/step-3.7-flash": os.environ.get("NVIDIA_API_KEY_STEPFUN", os.environ.get("NVIDIA_API_KEY", "")),
    "nvidia/nemotron-3-ultra-550b-a55b": os.environ.get("NVIDIA_API_KEY_NEMOTRON", os.environ.get("NVIDIA_API_KEY", "")),
    "minimaxai/minimax-m3": os.environ.get("NVIDIA_API_KEY_MINIMAX", os.environ.get("NVIDIA_API_KEY", "")),
    "deepseek-ai/deepseek-v4-pro": os.environ.get("NVIDIA_API_KEY_DEEPSEEK_PRO", os.environ.get("NVIDIA_API_KEY", "")),
    "deepseek-ai/deepseek-v4-flash": os.environ.get("NVIDIA_API_KEY_DEEPSEEK_FLASH", os.environ.get("NVIDIA_API_KEY", ""))
}

# Local Model Endpoints
LM_STUDIO_URL = "http://localhost:1234/v1"
OLLAMA_URL = "http://localhost:11434"

# Default Model Routing Configurations (Smart Routing @auto)
DEFAULT_ROUTING = {
    "Planning": {"provider": "nvidia", "model": "nvidia/nemotron-3-ultra-550b-a55b"},
    "Coding": {"provider": "nvidia", "model": "qwen/qwen3.5-397b-a17b"},
    "Review": {"provider": "nvidia", "model": "stepfun-ai/step-3.7-flash"},
    "DevOps": {"provider": "nvidia", "model": "qwen/qwen3.5-397b-a17b"}
}

# Directories
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECTS_DIR = os.path.join(BASE_DIR, "projects")

# Ensure projects directory exists
os.makedirs(PROJECTS_DIR, exist_ok=True)

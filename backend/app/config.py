import os

# Cloud Model Keys & Endpoints
NVIDIA_INVOKE_URL = "https://integrate.api.nvidia.com/v1/chat/completions"

NVIDIA_KEYS = {
    "qwen/qwen3.5-397b-a17b": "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",
    "stepfun-ai/step-3.7-flash": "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",
    "nvidia/nemotron-3-ultra-550b-a55b": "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",
    "minimaxai/minimax-m3": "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",
    "deepseek-ai/deepseek-v4-pro": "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",
    "deepseek-ai/deepseek-v4-flash": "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"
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

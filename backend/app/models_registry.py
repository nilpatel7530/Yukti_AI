import requests

LM_STUDIO_DEFAULT = "http://localhost:1234/v1"
OLLAMA_DEFAULT = "http://localhost:11434"

def detect_lm_studio(url: str = LM_STUDIO_DEFAULT) -> dict:
    """Queries LM Studio local server to discover loaded models."""
    try:
        response = requests.get(f"{url}/models", timeout=1.0)
        if response.status_code == 200:
            data = response.json()
            # Standard OpenAI list format
            models = [m["id"] for m in data.get("data", [])]
            return {
                "provider": "lmstudio",
                "status": "connected",
                "url": url,
                "models": models
            }
    except Exception:
        pass
        
    return {
        "provider": "lmstudio",
        "status": "disconnected",
        "url": url,
        "models": []
    }

def detect_ollama(url: str = OLLAMA_DEFAULT) -> dict:
    """Queries Ollama local server to discover loaded models."""
    try:
        response = requests.get(f"{url}/api/tags", timeout=1.0)
        if response.status_code == 200:
            data = response.json()
            models = [m["name"] for m in data.get("models", [])]
            return {
                "provider": "ollama",
                "status": "connected",
                "url": url,
                "models": models
            }
    except Exception:
        pass
        
    return {
        "provider": "ollama",
        "status": "disconnected",
        "url": url,
        "models": []
    }

def auto_discover_all(lm_url: str = LM_STUDIO_DEFAULT, ollama_url: str = OLLAMA_DEFAULT) -> dict:
    """Gathers status across local model backends."""
    return {
        "lmstudio": detect_lm_studio(lm_url),
        "ollama": detect_ollama(ollama_url)
    }

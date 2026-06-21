import os
import subprocess

from app.config import PROJECTS_DIR

def get_project_path(project_name: str, directory_path: str = None) -> str:
    """Gets the absolute path, using directory_path if specified, or falling back to projects sandbox."""
    if directory_path:
        # Resolve absolute path
        path = os.path.abspath(directory_path)
    else:
        # Prevent traversal
        clean_name = os.path.basename(project_name)
        path = os.path.abspath(os.path.join(PROJECTS_DIR, clean_name))
        
    os.makedirs(path, exist_ok=True)
    return path

def list_files_recursive(project_name: str, directory_path: str = None) -> list:
    """Lists all files in the directory recursively."""
    proj_path = get_project_path(project_name, directory_path)
    file_list = []
    
    for root, dirs, files in os.walk(proj_path):
        # Skip internal files/folders
        dirs[:] = [d for d in dirs if d not in ('.git', 'node_modules', '__pycache__', 'venv', '.venv')]
        
        for file in files:
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, proj_path).replace("\\", "/")
            file_list.append({
                "path": rel_path,
                "size": os.path.getsize(full_path),
                "is_dir": False
            })
            
    # Include empty directories
    for root, dirs, files in os.walk(proj_path):
        dirs[:] = [d for d in dirs if d not in ('.git', 'node_modules', '__pycache__', 'venv', '.venv')]
        for d in dirs:
            full_path = os.path.join(root, d)
            rel_path = os.path.relpath(full_path, proj_path).replace("\\", "/")
            if not os.listdir(full_path):
                file_list.append({
                    "path": rel_path,
                    "size": 0,
                    "is_dir": True
                })
                
    return file_list

def read_project_file(project_name: str, filepath: str, directory_path: str = None) -> str:
    """Reads the content of a file."""
    proj_path = get_project_path(project_name, directory_path)
    safe_filepath = os.path.normpath(filepath).lstrip("\\/")
    full_path = os.path.abspath(os.path.join(proj_path, safe_filepath))
    
    if not full_path.startswith(proj_path):
        raise ValueError("Access Denied: Path traversal detected")
        
    if not os.path.exists(full_path):
        raise FileNotFoundError(f"File {filepath} not found")
        
    with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
        return f.read()

def write_project_file(project_name: str, filepath: str, content: str, directory_path: str = None) -> str:
    """Writes content to a file, creating directories if needed."""
    proj_path = get_project_path(project_name, directory_path)
    safe_filepath = os.path.normpath(filepath).lstrip("\\/")
    full_path = os.path.abspath(os.path.join(proj_path, safe_filepath))
    
    if not full_path.startswith(proj_path):
        raise ValueError("Access Denied: Path traversal detected")
        
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'w', encoding='utf-8') as f:
        f.write(content)
        
    return f"Successfully wrote {len(content)} characters to {filepath}"

def execute_project_command(project_name: str, command: str, directory_path: str = None) -> dict:
    """Runs a shell command inside the custom target directory."""
    proj_path = get_project_path(project_name, directory_path)
    
    try:
        result = subprocess.run(
            command,
            shell=True,
            cwd=proj_path,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=30
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "exit_code": result.returncode
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "Command execution timed out after 30 seconds",
            "exit_code": -1
        }
    except Exception as e:
        return {
            "stdout": "",
            "stderr": f"Error executing command: {str(e)}",
            "exit_code": -2
        }

def web_search(query: str) -> str:
    """Simulates a documentation/web search for the agent."""
    query_lower = query.lower()
    
    if "filament" in query_lower:
        return (
            "Filament v4 widgets allow you to create rich dashboards. "
            "You create a widget using 'php artisan make:filament-widget StatsOverviewWidget --stats-overview'. "
            "Filament widgets use Tailwind CSS classes and standard Blade rendering. "
            "To display a widget in a page, list it in the 'getHeaderWidgets()' or 'getFooterWidgets()' methods."
        )
    elif "laravel" in query_lower:
        return (
            "Laravel 13 structure incorporates simplified routing and application configurations. "
            "Controllers should use standard resource routing. Migrations should define columns using Fluent syntax. "
            "Models should define mass-assignable properties in the '$fillable' array or configure '$guarded'."
        )
    elif "react" in query_lower:
        return (
            "React projects are typically created using Vite: 'npm create vite@latest my-app -- --template react-ts'. "
            "Standard structure has 'src/' containing 'components/', 'App.tsx', 'index.css', and 'main.tsx'. "
            "Styling uses HSL variables, dark mode styles, and flex layouts."
        )
    elif "fastapi" in query_lower or "python" in query_lower:
        return (
            "FastAPI microservices use virtual environments: 'python -m venv .venv'. "
            "Standard layout involves 'main.py' for app initiation, 'models.py' for Pydantic/SQLAlchemy schemas, "
            "and database utilities in 'db_init.py' or 'database.py'."
        )
    elif "docker" in query_lower:
        return (
            "Standard multi-stage Dockerfile for FastAPI/Node development:\n"
            "- Use alpine images for lightweight containers.\n"
            "- Expose appropriate ports (8000 for FastAPI, 5173 for Vite).\n"
            "- Set environment variables: PYTHONUNBUFFERED=1, NODE_ENV=production."
        )
    else:
        return (
            f"Documentation Search results for '{query}':\n"
            "1. Found standard tutorials and API guides corresponding to this topic.\n"
            "2. Recommended practice is to design modular components, implement solid error checking, "
            "and verify code correctness with localized automated tests."
        )

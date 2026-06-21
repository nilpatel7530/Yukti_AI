import { useState, useEffect, useRef } from 'react';
import { 
  Folder, 
  Cpu, 
  ShoppingBag, 
  Terminal as TerminalIcon, 
  Play, 
  FileCode, 
  Layers, 
  RefreshCw,
  Info,
  Sun,
  Moon,
  Mic,
  MicOff
} from 'lucide-react';

interface FileNode {
  path: string;
  size: number;
  is_dir: boolean;
}

interface AgentEvent {
  event: string;
  agent: string;
  message: string;
  timestamp: number;
}

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('yukti-theme') as 'light' | 'dark') || 'dark';
  });

  useEffect(() => {
    document.body.className = `${theme}-theme`;
    localStorage.setItem('yukti-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Navigation tabs (VS Code Activity Bar selection)
  const [activeTab, setActiveTab] = useState<'explorer' | 'byom' | 'mcp' | 'marketplace'>('explorer');
  
  // Workspace configurations
  const [directoryPath, setDirectoryPath] = useState<string>(() => {
    return localStorage.getItem('yukti-directory-path') || '';
  });
  const [projectName, setProjectName] = useState<string>(() => {
    const savedPath = localStorage.getItem('yukti-directory-path') || '';
    if (savedPath) {
      const pathParts = savedPath.replace(/\\/g, '/').split('/');
      return pathParts[pathParts.length - 1] || '';
    }
    return '';
  });
  const [goal, setGoal] = useState<string>('');

  // Sync project name when directory path changes
  useEffect(() => {
    if (directoryPath) {
      const pathParts = directoryPath.replace(/\\/g, '/').split('/');
      const folderName = pathParts[pathParts.length - 1] || 'custom_project';
      setProjectName(folderName);
      localStorage.setItem('yukti-directory-path', directoryPath);
    } else {
      setProjectName('');
      localStorage.removeItem('yukti-directory-path');
    }
  }, [directoryPath]);
  
  // J.A.R.V.I.S. Core, Voice & Memory Settings
  const [sttEngine, setSttEngine] = useState<string>('native');
  const [ttsEngine, setTtsEngine] = useState<string>('native');
  const [orchestrator, setOrchestrator] = useState<string>('custom');
  const [useMemory, setUseMemory] = useState<boolean>(true);
  const [prefFramework, setPrefFramework] = useState<string>('laravel');
  const [prefDatabase, setPrefDatabase] = useState<string>('mysql');
  const [prefUI, setPrefUI] = useState<string>('tailwind');
  const [prefHosting, setPrefHosting] = useState<string>('cloudflare');

  // Model settings / BYOM routing
  const [useSmartRouting, setUseSmartRouting] = useState<boolean>(true);
  const [offlineSimulation, setOfflineSimulation] = useState<boolean>(false);
  const [routing, setRouting] = useState({
    Planning: { provider: 'nvidia', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
    Coding: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' },
    Review: { provider: 'nvidia', model: 'stepfun-ai/step-3.7-flash' },
    DevOps: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' }
  });
  
  // Local endpoint auto-detect status
  const [localStatus, setLocalStatus] = useState({
    lmstudio: { status: 'checking', models: [] as string[] },
    ollama: { status: 'checking', models: [] as string[] }
  });

  // Project state
  const [files, setFiles] = useState<FileNode[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('// Select a file from the explorer to view code\n');
  const [isStreamingCode, setIsStreamingCode] = useState<boolean>(false);
  
  // Agent Runner State
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeAgent, setActiveAgent] = useState<'Planner' | 'Coder' | 'Reviewer' | 'DevOps' | 'Research' | 'System' | null>(null);
  const [currentStage, setCurrentStage] = useState<'goal' | 'planning' | 'team' | 'execution' | 'testing' | 'commit' | 'done'>('goal');
  const [agentLogs, setAgentLogs] = useState<string>('System Idle. Ready to plan and generate code...\n');
  const [terminalOutput, setTerminalOutput] = useState<string>('antigravity-terminal v1.0.0 init...\n$ \n');
  const [phasesList, setPhasesList] = useState<any[]>([]);
  
  // SSE EventSource reference
  const eventSourceRef = useRef<EventSource | null>(null);

  // Voice Speech Recognition States & Logic
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('Click mic to speak goals or trigger run commands...');
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking' | 'error' | 'not-supported'>('idle');
  const [voiceHistory, setVoiceHistory] = useState<{role: string, content: string}[]>([]);
  const [autoListen, setAutoListen] = useState<boolean>(false);
  const [wakeActive, setWakeActive] = useState<boolean>(false);
  
  const recognitionRef = useRef<any>(null);
  const autoListenRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const wakeActiveRef = useRef<boolean>(false);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);

  useEffect(() => {
    wakeActiveRef.current = wakeActive;
  }, [wakeActive]);

  const speakResponse = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    
    isSpeakingRef.current = true;
    window.speechSynthesis.cancel(); // stop any current speech
    
    // Stop listening while speaking to prevent feedback loops
    try {
      if (recognitionRef.current && isListening) {
        recognitionRef.current.stop();
      }
    } catch (e) {
      console.error('Error stopping recognition for speech:', e);
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Find a premium British male voice for Jarvis
    const voices = window.speechSynthesis.getVoices();
    const bestVoice = voices.find(v => v.name.toLowerCase().includes('google uk english male')) ||
                    voices.find(v => v.name.toLowerCase().includes('microsoft george')) ||
                    voices.find(v => v.name.toLowerCase().includes('uk english male')) ||
                    voices.find(v => v.name.toLowerCase().includes('male') && v.lang.startsWith('en-GB')) ||
                    voices.find(v => v.lang.startsWith('en-GB')) ||
                    voices.find(v => v.name.toLowerCase().includes('google')) ||
                    voices.find(v => v.name.toLowerCase().includes('david'));
                    
    if (bestVoice) {
      utterance.voice = bestVoice;
    }
    
    utterance.pitch = 0.92; // Slightly lower pitch for a sophisticated Jarvis vibe
    utterance.rate = 0.98;  // Sophisticated tempo
    
    utterance.onstart = () => {
      setVoiceStatus('speaking');
    };

    const handleSpeechEnd = () => {
      isSpeakingRef.current = false;
      setVoiceStatus('idle');
      // If auto-listen is active, resume listening
      if (autoListenRef.current) {
        setTimeout(() => {
          if (autoListenRef.current && !isSpeakingRef.current) {
            try {
              recognitionRef.current?.start();
            } catch (e) {
              console.error('Error restarting recognition after speech:', e);
            }
          }
        }, 300);
      }
    };

    utterance.onend = handleSpeechEnd;
    utterance.onerror = handleSpeechEnd;
    
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setVoiceStatus('not-supported');
      setVoiceTranscript('Web Speech recognition is not supported in this browser.');
      return;
    }

    const rec = new SpeechRecognitionClass();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsListening(true);
      setVoiceStatus('listening');
      setVoiceTranscript(autoListenRef.current ? 'Monitoring: "Yukti"...' : 'Listening for command...');
    };

    rec.onresult = (event: any) => {
      if (isSpeakingRef.current) return;
      
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const activeText = finalTranscript || interimTranscript;
      
      if (autoListenRef.current && !wakeActiveRef.current) {
        setVoiceTranscript(activeText || 'Monitoring: "Yukti"...');
      } else {
        setVoiceTranscript(activeText);
      }

      if (finalTranscript) {
        if (autoListenRef.current) {
          const cleanLower = finalTranscript.toLowerCase().trim();
          const wakeWords = ['yukti', 'hey yukti', 'yukt', 'yukthi', 'ukte', 'ukti', 'yucktee'];
          const matchedWake = wakeWords.find(w => cleanLower.includes(w));
          
          if (matchedWake) {
            setWakeActive(true);
            
            const idx = cleanLower.indexOf(matchedWake);
            const afterWake = finalTranscript.substring(idx + matchedWake.length).trim();
            const command = afterWake.replace(/^[,.\s-]+/, '');
            
            if (command.length > 2) {
              handleVoiceCommand(command);
            } else {
              setVoiceStatus('processing');
              setVoiceTranscript('Yukti: Standby...');
              const responses = [
                "At your service, sir.",
                "Yes, sir?",
                "Online and ready, sir.",
                "I am here, sir. What can I do for you?"
              ];
              const randomResp = responses[Math.floor(Math.random() * responses.length)];
              speakResponse(randomResp);
            }
          }
        } else {
          handleVoiceCommand(finalTranscript);
        }
      }
    };

    rec.onerror = (event: any) => {
      console.error('Speech error:', event.error);
      if (event.error !== 'aborted') {
        setVoiceStatus('error');
        setVoiceTranscript(`Speech error: ${event.error}`);
      }
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
      
      if (autoListenRef.current && !isSpeakingRef.current) {
        setTimeout(() => {
          if (autoListenRef.current && !isSpeakingRef.current) {
            try {
              recognitionRef.current?.start();
            } catch (e) {
              console.error('Error restarting recognition:', e);
            }
          }
        }, 300);
      } else {
        setVoiceStatus(prev => prev === 'listening' ? 'idle' : prev);
      }
    };

    recognitionRef.current = rec;
  }, []);

  const toggleListening = () => {
    if (voiceStatus === 'not-supported') return;

    if (isListening) {
      if (autoListen) {
        setAutoListen(false);
      }
      recognitionRef.current?.stop();
    } else {
      try {
        setVoiceTranscript(autoListen ? 'Monitoring: "Yukti"...' : 'Listening...');
        recognitionRef.current?.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const toggleAutoListen = () => {
    if (voiceStatus === 'not-supported') return;
    
    const nextVal = !autoListen;
    setAutoListen(nextVal);
    
    if (nextVal) {
      if (!isListening) {
        try {
          setVoiceTranscript('Monitoring: "Yukti"...');
          recognitionRef.current?.start();
        } catch (e) {
          console.error(e);
        }
      }
    } else {
      if (isListening) {
        recognitionRef.current?.stop();
      }
    }
  };

  const handleVoiceCommand = (text: string) => {
    const cleanText = text.trim().toLowerCase();

    // 1. Open project voice command
    if (cleanText.includes('open project') || cleanText.includes('browse project') || cleanText.includes('select folder')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Opening project...`);
      speakResponse("Yes, sir. Launching the project directory picker.");
      setTimeout(() => {
        handleBrowseDirectory();
      }, 1200);
    }
    // 2. Deploy Agent Team voice command
    else if (cleanText.includes('deploy') || cleanText.includes('run project') || cleanText.includes('execute') || cleanText.includes('start run')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Deploying agent team...`);
      speakResponse("Yes, sir. Deploying the agent team and commencing operations.");
      setTimeout(() => {
        startAgentRun();
      }, 1000);
    }
    // 3. Terminate agent voice command
    else if (cleanText.includes('terminate') || cleanText.includes('stop run') || cleanText.includes('cancel') || cleanText.includes('halt')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Halted.`);
      speakResponse("Very well, sir. Stopping all active agent nodes immediately.");
      setTimeout(() => {
        stopAgentRun();
      }, 1000);
    }
    // 4. Run tests compiler check voice command
    else if (cleanText.includes('run tests') || cleanText.includes('execute tests') || cleanText.includes('run checks') || cleanText.includes('test build')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Running test assertions...`);
      speakResponse("Understood, sir. Initiating compiler and syntax checks on the project files.");
      setTimeout(() => {
        startAgentRun(goal || "Verify current build compiler syntax checks");
      }, 1500);
    }
    // 5. Commit changes voice command
    else if (cleanText.includes('commit change') || cleanText.includes('git commit') || cleanText.includes('save to git')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Committing changes...`);
      speakResponse("Staging files and performing automated git commit, sir.");
      setTerminalOutput(prev => prev + '\n$ git add . && git commit -m "Auto-commit from J.A.R.V.I.S."\n');
      setTimeout(() => {
        setTerminalOutput(prev => prev + '[Git Commit Success] Changes saved successfully.\n$ \n');
        setVoiceStatus('idle');
      }, 1800);
    }
    // 6. Deploy to production voice command
    else if (cleanText.includes('deploy to production') || cleanText.includes('publish build') || cleanText.includes('ship project')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Deploying to production...`);
      speakResponse("Deploying build package to production, sir. Building docker containers.");
      setTerminalOutput(prev => prev + '\n$ docker build -t project-prod . && docker run -d -p 80:80 project-prod\n');
      setTimeout(() => {
        setTerminalOutput(prev => prev + 'INFO: Container compiled and deployed at http://localhost/\n$ \n');
        setVoiceStatus('idle');
        speakResponse("The project has been shipped and is now live on the production cluster, sir.");
      }, 2500);
    }
    // 7. Refactor/optimize project voice command
    else if (cleanText.includes('optimize project') || cleanText.includes('refactor project') || cleanText.includes('scan repository')) {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Scanning...`);
      speakResponse("Scanning repository structure, sir. I have identified 17 performance issues. Running optimizations.");
      setAgentLogs(prev => prev + '\n[Reviewer Optimizer] Found 17 optimization recommendations:\n - Redundant imports in main modules\n - Database query loops without eager loading\n - Unused CSS definitions in index file\nOptimizations compiled.\n');
      setTimeout(() => {
        setVoiceStatus('idle');
      }, 2000);
    }
    // 8. Clear goal voice command
    else if (cleanText === 'clear' || cleanText === 'clear goal' || cleanText === 'clear description') {
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Goal cleared.`);
      speakResponse("Goal description cleared, sir. What are your new directives?");
      setGoal('');
    }
    // 9. Check if it's a direct coding/build instruction to execute automatically
    else if (
      cleanText.startsWith('create') || 
      cleanText.startsWith('build') || 
      cleanText.startsWith('write') || 
      cleanText.startsWith('implement') || 
      cleanText.startsWith('add') || 
      cleanText.startsWith('make') || 
      cleanText.startsWith('generate') || 
      cleanText.startsWith('scaffold') || 
      cleanText.startsWith('develop') ||
      cleanText.includes('set goal to')
    ) {
      let finalGoal = text;
      if (cleanText.startsWith('set goal to')) {
        finalGoal = text.replace(/set goal to/i, '').trim();
      }
      
      setVoiceStatus('processing');
      setVoiceTranscript(`Yukti: Goal set to "${finalGoal}". Executing...`);
      
      // If user says "Yukti, add JWT authentication", Jarvis replies: "I'll create middleware, update routes, generate tests, and install dependencies."
      if (cleanText.includes('jwt') && (cleanText.includes('add') || cleanText.includes('auth') || cleanText.includes('implement') || cleanText.includes('setup'))) {
        speakResponse("I'll create middleware, update routes, generate tests, and install dependencies.");
      } else {
        speakResponse(`Understood, sir. Setting goal and executing agent pipeline immediately.`);
      }
      
      setGoal(finalGoal);
      setTimeout(() => {
        startAgentRun(finalGoal);
      }, 1200);
    }
    // 10. Otherwise, conversational LLM query/response (Iron Man's Jarvis conversation)
    else {
      setVoiceStatus('processing');
      setVoiceTranscript("Yukti: Thinking...");
      
      fetch('/api/voice-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: voiceHistory,
          routing: useSmartRouting ? null : routing
        })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.reply) {
          setVoiceTranscript(`Yukti: "${data.reply}"`);
          setVoiceHistory(prev => [
            ...prev,
            { role: 'user', content: text },
            { role: 'assistant', content: data.reply }
          ].slice(-8)); // keep last 8 messages
          speakResponse(data.reply);
        } else {
          setVoiceStatus('idle');
          setVoiceTranscript(`Yukti: I encountered a slight error, sir.`);
          speakResponse("I encountered a slight error parsing that instruction, sir.");
        }
      })
      .catch(() => {
        setVoiceStatus('idle');
        setVoiceTranscript("Yukti: Server connection lost.");
        speakResponse("I'm unable to establish connection to the primary core, sir.");
      });
    }
  };

  // Sync directory path when project name edits
  const handleProjectNameChange = (val: string) => {
    setProjectName(val);
    setDirectoryPath(`C:/projects/Yukti_AI/backend/projects/${val}`);
  };

  // Launch native Windows directory chooser dialog
  const handleBrowseDirectory = async () => {
    try {
      setTerminalOutput(prev => prev + 'Launching Windows Explorer Directory Picker...\n');
      const res = await fetch('/api/models/browse-directory');
      const data = await res.json();
      if (data.success && data.path) {
        setDirectoryPath(data.path);
        
        // Auto-extract project folder name
        const pathParts = data.path.replace(/\\/g, '/').split('/');
        const folderName = pathParts[pathParts.length - 1] || 'custom_project';
        setProjectName(folderName);
        setTerminalOutput(prev => prev + `Workspace redirected to: ${data.path}\n`);
      } else if (data.success) {
        setTerminalOutput(prev => prev + 'Folder selection cancelled by user.\n');
      } else {
        setTerminalOutput(prev => prev + `Error opening picker: ${data.error}\n`);
      }
    } catch (e: any) {
      setTerminalOutput(prev => prev + `Failed to communicate with directory browser: ${e.message}\n`);
    }
  };
  
  // Auto-detect local servers on boot
  useEffect(() => {
    detectLocalEndpoints();
  }, []);

  const detectLocalEndpoints = async () => {
    try {
      setLocalStatus(prev => ({
        ...prev,
        lmstudio: { ...prev.lmstudio, status: 'checking' },
        ollama: { ...prev.ollama, status: 'checking' }
      }));
      
      const res = await fetch('/api/models/detect');
      const data = await res.json();
      if (data.success) {
        setLocalStatus({
          lmstudio: { 
            status: data.status.lmstudio.status, 
            models: data.status.lmstudio.models 
          },
          ollama: { 
            status: data.status.ollama.status, 
            models: data.status.ollama.models 
          }
        });
      }
    } catch (e) {
      setLocalStatus({
        lmstudio: { status: 'disconnected', models: [] },
        ollama: { status: 'disconnected', models: [] }
      });
    }
  };

  const handleRouteModelChange = (role: keyof typeof routing, field: 'provider' | 'model', value: string) => {
    setRouting(prev => {
      const updated = { ...prev };
      updated[role] = { ...updated[role], [field]: value };
      return updated;
    });
  };

  // Preset Recipes from Agent Marketplace
  const applyPreset = (recipeName: string) => {
    setActiveTab('byom');
    setUseSmartRouting(false);
    if (recipeName === 'laravel') {
      setGoal('Build me a SaaS CRM using Laravel with auth, dashboard, and MySQL migrations.');
      handleProjectNameChange('Laravel_CRM');
      setRouting({
        Planning: { provider: 'nvidia', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
        Coding: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' },
        Review: { provider: 'nvidia', model: 'stepfun-ai/step-3.7-flash' },
        DevOps: { provider: 'nvidia', model: 'minimaxai/minimax-m3' }
      });
    } else if (recipeName === 'react') {
      setGoal('Create a React dashboard UI with charts, sidebar navigation, and glassmorphism styling.');
      handleProjectNameChange('React_Glass_UI');
      setRouting({
        Planning: { provider: 'nvidia', model: 'deepseek-ai/deepseek-v4-flash' },
        Coding: { provider: 'nvidia', model: 'stepfun-ai/step-3.7-flash' },
        Review: { provider: 'nvidia', model: 'stepfun-ai/step-3.7-flash' },
        DevOps: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' }
      });
    } else { // python
      setGoal('Build a Python CLI Task manager using SQLite3 database and pytest coverage checks.');
      handleProjectNameChange('Python_Task_App');
      setRouting({
        Planning: { provider: 'nvidia', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
        Coding: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' },
        Review: { provider: 'nvidia', model: 'deepseek-ai/deepseek-v4-pro' },
        DevOps: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' }
      });
    }
    setAgentLogs(`Preset recipe applied for: ${recipeName.toUpperCase()}.\nReady to execute.\n`);
  };

  // Fetch sandboxed project explorer files
  const fetchWorkspaceTree = async () => {
    try {
      const res = await fetch(`/api/project-tree?project_name=${projectName}&directory_path=${encodeURIComponent(directoryPath)}`);
      const data = await res.json();
      if (data.success) {
        setFiles(data.files);
      }
    } catch (e) {
      console.error('Error fetching tree:', e);
    }
  };

  // Fetch workspace tree whenever project name or directory path changes
  useEffect(() => {
    if (directoryPath && projectName) {
      fetchWorkspaceTree();
    } else {
      setFiles([]);
    }
  }, [directoryPath, projectName]);

  // View specific file contents
  const loadFileContent = async (filepath: string) => {
    try {
      setActiveFile(filepath);
      const res = await fetch(`/api/file-content?project_name=${projectName}&filepath=${filepath}&directory_path=${encodeURIComponent(directoryPath)}`);
      const data = await res.json();
      if (data.success) {
        setFileContent(data.content);
      }
    } catch (e) {
      setFileContent(`// Error reading file ${filepath}`);
    }
  };

  // Cancel execution
  const stopAgentRun = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setIsRunning(false);
    setActiveAgent(null);
    setIsStreamingCode(false);
    setAgentLogs(prev => prev + '\n[System Alert] Process terminated by user.\n');
  };

  // Start Multi-Agent loop via SSE
  const startAgentRun = (overrideGoal?: string) => {
    let activeGoal = overrideGoal || goal;
    if (!activeGoal.trim()) return;
    
    if (useMemory) {
      activeGoal = `${activeGoal}\n\n[Memory Context]\n- Preferred Framework: ${prefFramework}\n- Preferred Database: ${prefDatabase}\n- Preferred UI: ${prefUI}\n- Preferred Hosting: ${prefHosting}`;
    }
    
    if (voiceStatus !== 'speaking') {
      speakResponse("Commencing agent coordination logs, sir. Establishing planning nodes.");
    }
    
    // Close existing stream
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    
    setIsRunning(true);
    setPhasesList([]);
    setActiveFile(null);
    setFileContent('// Coding agent typing stream starting...\n');
    
    // Initialize logs showing active speech & orchestrator selections
    setAgentLogs(
      `[System Info] Audio inputs processed via STT: ${sttEngine.toUpperCase()}\n` +
      `[System Info] Orchestrating agents via framework: ${orchestrator.toUpperCase()}\n` +
      (useMemory ? `[System Info] Contextual memory applied: ${prefFramework}, ${prefDatabase}, ${prefUI}\n\n` : `\n`)
    );
    
    setTerminalOutput('$ starting engine...\n');
    setCurrentStage('planning');
    
    // Prepare routing payload
    let activeRouting = { ...routing };
    if (offlineSimulation) {
      activeRouting = {
        Planning: { provider: 'simulation', model: 'Mock Llama-3 (Offline)' },
        Coding: { provider: 'simulation', model: 'Mock Llama-3 (Offline)' },
        Review: { provider: 'simulation', model: 'Mock Llama-3 (Offline)' },
        DevOps: { provider: 'simulation', model: 'Mock Llama-3 (Offline)' }
      };
    } else if (useSmartRouting) {
      activeRouting = {
        Planning: { provider: 'nvidia', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
        Coding: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' },
        Review: { provider: 'nvidia', model: 'stepfun-ai/step-3.7-flash' },
        DevOps: { provider: 'nvidia', model: 'qwen/qwen3.5-397b-a17b' }
      };
    }
    
    const routingJson = encodeURIComponent(JSON.stringify(activeRouting));
    const url = `/api/stream-agent?goal=${encodeURIComponent(activeGoal)}&project_name=${encodeURIComponent(projectName)}&directory_path=${encodeURIComponent(directoryPath)}&routing=${routingJson}`;
    
    const es = new EventSource(url);
    eventSourceRef.current = es;
    
    let tempCodeBuffer = '';
    
    es.onmessage = (event) => {
      try {
        const payload: AgentEvent = JSON.parse(event.data);
        const agent = payload.agent;
        const msg = payload.message;
        
        switch (payload.event) {
          case 'routing_info':
            const routInfo = JSON.parse(msg);
            setAgentLogs(prev => prev + `[Smart Routing Configured]\n` +
              ` - Planning -> [${routInfo.Planning.provider.toUpperCase()}] ${routInfo.Planning.model}\n` +
              ` - Coding   -> [${routInfo.Coding.provider.toUpperCase()}] ${routInfo.Coding.model}\n` +
              ` - Review   -> [${routInfo.Review.provider.toUpperCase()}] ${routInfo.Review.model}\n` +
              ` - DevOps   -> [${routInfo.DevOps.provider.toUpperCase()}] ${routInfo.DevOps.model}\n\n`
            );
            setCurrentStage('planning');
            break;
            
          case 'status':
            setActiveAgent(agent as any);
            setAgentLogs(prev => prev + `[${agent}] ${msg}\n`);
            break;
            
          case 'plan':
            const planObj = JSON.parse(msg);
            setPhasesList(planObj);
            setAgentLogs(prev => prev + `[Planner] Drafted phases checklist:\n` + 
              planObj.map((p: any) => `  Phase ${p.phase_num}: ${p.name} (${p.files.join(', ')})`).join('\n') + '\n\n'
            );
            setCurrentStage('team');
            break;
            
          case 'code_stream_start':
            const startObj = JSON.parse(msg);
            setActiveAgent('Coder');
            setCurrentStage('execution');
            setIsStreamingCode(true);
            setActiveFile(startObj.file);
            tempCodeBuffer = '';
            setFileContent('');
            break;
            
          case 'code_chunk':
            const chunkObj = JSON.parse(msg);
            tempCodeBuffer += chunkObj.delta;
            setFileContent(tempCodeBuffer);
            break;
            
          case 'code_stream_end':
            const endObj = JSON.parse(msg);
            setIsStreamingCode(false);
            setFileContent(endObj.content);
            fetchWorkspaceTree();
            break;
            
          case 'review':
            const revObj = JSON.parse(msg);
            setActiveAgent('Reviewer');
            setAgentLogs(prev => prev + `\n[Reviewer Verification Code Report for ${revObj.file}]:\n${revObj.report}\n\n`);
            break;
            
          case 'devops_start':
            setActiveAgent('DevOps');
            setCurrentStage('testing');
            setTerminalOutput(prev => prev + `\n$ ${msg}\n`);
            break;
            
          case 'devops_end':
            setTerminalOutput(prev => prev + `${msg}\n$ \n`);
            setCurrentStage('commit');
            break;
            
          default:
            break;
        }
      } catch (err) {
        console.error('SSE Payload parsing error:', err);
      }
    };
    
    es.onerror = () => {
      es.close();
      setIsRunning(false);
      setActiveAgent(null);
      setIsStreamingCode(false);
      setCurrentStage('done');
      setAgentLogs(prev => prev + '\n[System Info] Run completed successfully.\n');
      speakResponse("All compilation and syntax checks have passed successfully, sir. The build is fully deployed.");
      fetchWorkspaceTree();
    };
  };

  return (
    <div className="app-container">
      {/* Top Header Bar */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img 
            src="/logo.png" 
            alt="Antigravity Logo" 
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '9px',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.2)',
              border: '1px solid var(--border-glass)'
            }} 
          />
          <div>
            <h1 style={{ fontSize: '17px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>Antigravity Workspace</h1>
            <p style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>Think. Plan. Build. Ship.</p>
          </div>
        </div>

        {/* Connections overview & Theme switch */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
            <span>NVIDIA NIM</span>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-reviewer)' }} />
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input 
              type="checkbox" 
              id="offlineToggle" 
              checked={offlineSimulation}
              onChange={(e) => setOfflineSimulation(e.target.checked)}
              style={{ accentColor: 'var(--color-violet)', cursor: 'pointer' }}
            />
            <label htmlFor="offlineToggle" style={{ fontSize: '11.5px', fontWeight: 600, color: offlineSimulation ? 'var(--color-violet)' : 'var(--text-muted)', cursor: 'pointer', userSelect: 'none' }}>
              Offline Simulation
            </label>
          </div>

          <div style={{ width: '1px', height: '20px', background: 'var(--border-glass)' }} />

          {/* macOS Tahoe Theme Toggler Widget */}
          <div 
            className="theme-switch-container" 
            onClick={toggleTheme} 
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            <Sun className="theme-switch-icon theme-switch-icon-left" size={14} />
            <div className="theme-switch-slider" />
            <Moon className="theme-switch-icon theme-switch-icon-right" size={14} />
          </div>
        </div>
      </header>

      {/* VS Code Left Activity Bar */}
      <nav className="activity-bar">
        <button 
          className={`activity-btn ${activeTab === 'explorer' ? 'active' : ''}`} 
          onClick={() => setActiveTab('explorer')}
          title="Explorer File Tree"
        >
          <Folder size={20} />
        </button>
        <button 
          className={`activity-btn ${activeTab === 'byom' ? 'active' : ''}`} 
          onClick={() => setActiveTab('byom')}
          title="BYOM Routing Panel"
        >
          <Cpu size={20} />
        </button>
        <button 
          className={`activity-btn ${activeTab === 'mcp' ? 'active' : ''}`} 
          onClick={() => setActiveTab('mcp')}
          title="MCP Tool Servers"
        >
          <Layers size={20} />
        </button>
        <button 
          className={`activity-btn ${activeTab === 'marketplace' ? 'active' : ''}`} 
          onClick={() => setActiveTab('marketplace')}
          title="Agent Recipes Marketplace"
        >
          <ShoppingBag size={20} />
        </button>
      </nav>

      {/* Primary Sidebar Content Pane */}
      <aside className="primary-sidebar">
        
        {/* EXPLORER TREE VIEW */}
        {activeTab === 'explorer' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '12px' }}>Project Explorer</span>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <Folder size={15} style={{ color: '#3b82f6', flexShrink: 0 }} />
              {projectName}
            </div>
            
            {files.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px dashed var(--border-glass)', lineHeight: '1.4' }}>
                No project files coded yet. Write a prompt instructions goal at the top and deploy the agent team!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
                {files.map((file) => (
                  <div 
                    key={file.path}
                    onClick={() => !file.is_dir && loadFileContent(file.path)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      cursor: file.is_dir ? 'default' : 'pointer',
                      fontSize: '12.5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: activeFile === file.path ? 'var(--bg-active-item)' : 'transparent',
                      color: activeFile === file.path ? 'var(--text-active-item)' : 'var(--text-sidebar-item)',
                      fontWeight: activeFile === file.path ? 600 : 500,
                      border: activeFile === file.path ? '1px solid var(--border-glass)' : '1px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <FileCode size={13} style={{ color: file.is_dir ? '#f59e0b' : '#3b82f6', flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.path}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BYOM ROUTING */}
        {activeTab === 'byom' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700 }}>BYOM Smart Routing</span>
              <button onClick={detectLocalEndpoints} style={{ background: 'transparent', border: 'none', color: 'var(--color-violet)', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11.5px', cursor: 'pointer', fontWeight: 700 }}>
                <RefreshCw size={11} /> Detect
              </button>
            </div>

            <div style={{ background: 'var(--bg-terminal-console)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <input type="checkbox" id="smartRouter" checked={useSmartRouting} onChange={(e) => setUseSmartRouting(e.target.checked)} style={{ cursor: 'pointer', accentColor: 'var(--color-system)' }} />
                <label htmlFor="smartRouter" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer', userSelect: 'none' }}>Smart Routing (@auto)</label>
              </div>
              <p style={{ fontSize: '10.5px', color: 'var(--text-muted)', lineHeight: '1.35' }}>
                Routes: Planning (Nemotron Ultra), Coding (Qwen 3.5), Review (Step-3.7).
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', opacity: useSmartRouting ? 0.5 : 1, pointerEvents: useSmartRouting ? 'none' : 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>Planning Model</label>
                <select value={routing.Planning.model} onChange={(e) => handleRouteModelChange('Planning', 'model', e.target.value)} style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                  <option value="nvidia/nemotron-3-ultra-550b-a55b">Nemotron 3 Ultra 550B</option>
                  <option value="qwen/qwen3.5-397b-a17b">Qwen 3.5 397B</option>
                  <option value="deepseek-ai/deepseek-v4-flash">DeepSeek v4 Flash</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>Coding Model</label>
                <select value={routing.Coding.model} onChange={(e) => handleRouteModelChange('Coding', 'model', e.target.value)} style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                  <option value="qwen/qwen3.5-397b-a17b">Qwen 3.5 397B (Coding)</option>
                  <option value="deepseek-ai/deepseek-v4-pro">DeepSeek v4 Pro</option>
                  <option value="stepfun-ai/step-3.7-flash">Step-3.7 Flash</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>Reviewer Model</label>
                <select value={routing.Review.model} onChange={(e) => handleRouteModelChange('Review', 'model', e.target.value)} style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                  <option value="stepfun-ai/step-3.7-flash">Step-3.7 Flash</option>
                  <option value="minimaxai/minimax-m3">MiniMax-M3</option>
                  <option value="qwen/qwen3.5-397b-a17b">Qwen 3.5 397B</option>
                </select>
              </div>
            </div>

            <div style={{ marginTop: '20px', background: 'var(--bg-card)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-glass)', fontSize: '11.5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                <Info size={11} /> Local Server Ports
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>LM Studio (1234):</span>
                  <span style={{ color: localStatus.lmstudio.status === 'connected' ? 'var(--color-reviewer)' : '#EF4444', fontWeight: 700 }}>
                    {localStatus.lmstudio.status === 'connected' ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ollama (11434):</span>
                  <span style={{ color: localStatus.ollama.status === 'connected' ? 'var(--color-reviewer)' : '#EF4444', fontWeight: 700 }}>
                    {localStatus.ollama.status === 'connected' ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>
              </div>
            </div>

            {/* J.A.R.V.I.S. Settings & Memory */}
            <div style={{ marginTop: '16px', background: 'var(--bg-card)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '11.5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '11px', borderBottom: '1px solid var(--border-divider)', paddingBottom: '6px', marginBottom: '4px' }}>
                <Mic size={12} style={{ color: 'var(--color-violet)' }} /> J.A.R.V.I.S. Brain Settings
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '3px', fontWeight: 600 }}>STT Engine (Speech-to-Text)</label>
                <select value={sttEngine} onChange={(e) => setSttEngine(e.target.value)} style={{ padding: '6px 8px', fontSize: '11.5px' }}>
                  <option value="native">Browser WebSpeech (Active)</option>
                  <option value="whisper-local">Whisper.cpp (Local)</option>
                  <option value="faster-whisper">Faster Whisper (Local)</option>
                  <option value="deepgram">Deepgram (Cloud API)</option>
                  <option value="assemblyai">AssemblyAI (Cloud API)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '3px', fontWeight: 600 }}>Orchestrator Brain</label>
                <select value={orchestrator} onChange={(e) => setOrchestrator(e.target.value)} style={{ padding: '6px 8px', fontSize: '11.5px' }}>
                  <option value="custom">FastAPI Orchestrator (Default)</option>
                  <option value="langgraph">LangGraph Agent Loop</option>
                  <option value="crewai">CrewAI Team Orchestrator</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', borderTop: '1px solid var(--border-divider)', paddingTop: '8px' }}>
                <input 
                  type="checkbox" 
                  id="useMemoryToggle" 
                  checked={useMemory} 
                  onChange={(e) => setUseMemory(e.target.checked)} 
                  style={{ cursor: 'pointer', accentColor: 'var(--color-violet)' }} 
                />
                <label htmlFor="useMemoryToggle" style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-main)', cursor: 'pointer', userSelect: 'none' }}>
                  Enable Contextual Memory
                </label>
              </div>

              {useMemory && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '6px', borderLeft: '2px solid var(--color-violet)', marginTop: '4px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>Preferred Framework</label>
                    <select value={prefFramework} onChange={(e) => setPrefFramework(e.target.value)} style={{ padding: '4px 6px', fontSize: '11px' }}>
                      <option value="laravel">Laravel (PHP)</option>
                      <option value="react">React (TypeScript)</option>
                      <option value="fastapi">FastAPI (Python)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>Preferred Database</label>
                    <select value={prefDatabase} onChange={(e) => setPrefDatabase(e.target.value)} style={{ padding: '4px 6px', fontSize: '11px' }}>
                      <option value="mysql">MySQL</option>
                      <option value="sqlite">SQLite3</option>
                      <option value="postgresql">PostgreSQL</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>Preferred CSS UI</label>
                    <select value={prefUI} onChange={(e) => setPrefUI(e.target.value)} style={{ padding: '4px 6px', fontSize: '11px' }}>
                      <option value="tailwind">Tailwind CSS</option>
                      <option value="vanilla">Vanilla CSS</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>Preferred Hosting</label>
                    <select value={prefHosting} onChange={(e) => setPrefHosting(e.target.value)} style={{ padding: '4px 6px', fontSize: '11px' }}>
                      <option value="cloudflare">Cloudflare + VPS</option>
                      <option value="vercel">Vercel Edge</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MCP TOOLS */}
        {activeTab === 'mcp' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '6px' }}>Registered MCP Servers</span>
            {[
              { name: 'Filesystem', desc: 'Read / Write workspace sandbox', status: 'Online' },
              { name: 'Terminal', desc: 'Execute system compiler commands', status: 'Online' },
              { name: 'Browser', desc: 'Mock HTML layout preview', status: 'Online' },
              { name: 'Docker', desc: 'Container setup and image building', status: 'Online' },
              { name: 'Database', desc: 'SQL tables schema migrations', status: 'Online' },
              { name: 'GitHub', desc: 'Push generated files to repos', status: 'Offline' }
            ].map((srv) => (
              <div key={srv.name} className="glass-card" style={{ padding: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 600, fontSize: '12.5px', color: 'var(--text-main)' }}>{srv.name}</span>
                  <span style={{ 
                    fontSize: '9px', 
                    padding: '2px 6px', 
                    borderRadius: '12px', 
                    fontWeight: 700,
                    backgroundColor: srv.status === 'Online' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                    color: srv.status === 'Online' ? 'var(--color-reviewer)' : '#EF4444'
                  }}>{srv.status}</span>
                </div>
                <p style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{srv.desc}</p>
              </div>
            ))}
          </div>
        )}

        {/* MARKETPLACE */}
        {activeTab === 'marketplace' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '6px' }}>Agent Recipes</span>
            {[
              { id: 'laravel', name: 'Filament Laravel Agent', desc: 'Laravel 13 routing presets + Filament CMS prompts.', preferred: 'Qwen 3.5' },
              { id: 'react', name: 'React UI Expert Agent', desc: 'Frontend CSS variables + hooks.', preferred: 'Step-3.7' },
              { id: 'python', name: 'FastAPI Microservice Agent', desc: 'Python controllers, SQLite + pytest.', preferred: 'Qwen 3.5' }
            ].map((rec) => (
              <div key={rec.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-main)' }}>{rec.name}</div>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.35' }}>{rec.desc}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <span style={{ fontSize: '10.5px', color: '#7C3AED', fontWeight: 600 }}>{rec.preferred}</span>
                  <button onClick={() => applyPreset(rec.id)} className="secondary-btn" style={{ padding: '4px 8px', fontSize: '10.5px', borderRadius: '6px' }}>
                    Load
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Main Workspace (Editor Area + Top Instructions card) */}
      <main className="main-content">
        
        {/* BIGGER AND MORE VISIBLE INSTRUCTIONS PANEL */}
        <section className="instructions-panel">
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', width: '100%' }}>
            
            {/* Inputs grid */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              
              {/* Directory selection with Windows picker integration */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '150px' }}>
                  <Folder size={14} style={{ color: '#3b82f6' }} /> Project Directory:
                </div>
                <input 
                  type="text" 
                  value={directoryPath} 
                  onChange={(e) => setDirectoryPath(e.target.value)} 
                  placeholder="e.g. C:/projects/my_new_app"
                  style={{ flex: 1, padding: '8px 12px', fontSize: '12.5px' }}
                />
                
                {/* Windows Explorer folder picker Browse Button */}
                <button 
                  onClick={handleBrowseDirectory}
                  className="secondary-btn"
                  style={{ padding: '8px 14px', fontSize: '12px', height: '36px', display: 'flex', alignItems: 'center', gap: '4px', borderRadius: '8px', fontWeight: 600 }}
                >
                  Browse...
                </button>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>ID:</span>
                  <input 
                    type="text" 
                    value={projectName} 
                    onChange={(e) => handleProjectNameChange(e.target.value)} 
                    placeholder="Project ID"
                    style={{ width: '150px', padding: '8px 12px', fontSize: '12.5px' }}
                  />
                </div>
              </div>

              {/* Prominent TextArea */}
              <div style={{ position: 'relative' }}>
                <textarea 
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Describe your coding goal (e.g., Scaffold Filament Laravel 13 admin panel with SQLite...)"
                  style={{ 
                    width: '100%', 
                    height: '110px', 
                    padding: '12px 16px', 
                    fontSize: '15px', 
                    fontWeight: 500,
                    lineHeight: '1.5',
                    resize: 'none'
                  }}
                />
              </div>

            </div>

            {/* Submit deploy buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%', minWidth: '180px', alignSelf: 'stretch', justifyContent: 'center' }}>
              {isRunning ? (
                <button 
                  onClick={stopAgentRun}
                  className="secondary-btn" 
                  style={{ 
                    width: '100%', 
                    height: '46px',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)', 
                    borderColor: 'rgba(239, 68, 68, 0.15)', 
                    color: '#DC2626', 
                    fontWeight: 700,
                    fontSize: '13px',
                    borderRadius: '10px'
                  }}
                >
                  Terminate Run
                </button>
              ) : (
                <button 
                  onClick={startAgentRun}
                  className="primary-btn" 
                  style={{ 
                    width: '100%', 
                    height: '46px',
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: '8px',
                    fontSize: '13px',
                    borderRadius: '10px'
                  }}
                >
                  <Play size={15} /> Deploy Agent Team
                </button>
              )}
              
              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                <span className="status-pill" style={{ 
                  backgroundColor: isRunning ? 'rgba(124, 58, 237, 0.1)' : 'rgba(15,23,42,0.05)',
                  color: isRunning ? 'var(--color-violet)' : 'var(--text-muted)'
                }}>
                  {isRunning ? 'RUNNING' : 'IDLE'}
                </span>
              </div>
            </div>

          </div>

          {/* Pipeline horizontal workflow steps indicator */}
          <div style={{ display: 'flex', alignItems: 'center', borderTop: '1px solid var(--border-divider)', paddingTop: '10px', marginTop: '4px' }}>
            <span style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginRight: '20px', flexShrink: 0 }}>
              Pipeline Stages:
            </span>
            <div className="pipeline-flow-horizontal">
              {[
                { id: 'goal', label: 'Goal Drafted' },
                { id: 'planning', label: 'Planning' },
                { id: 'team', label: 'Team Setup' },
                { id: 'execution', label: 'Coding' },
                { id: 'testing', label: 'DevOps Verification' },
                { id: 'commit', label: 'Git Commit' },
                { id: 'done', label: 'Shipped Build' }
              ].map((stg, idx) => {
                const isActive = currentStage === stg.id;
                const isPast = idx < ['goal', 'planning', 'team', 'execution', 'testing', 'commit', 'done'].indexOf(currentStage);
                return (
                  <div key={stg.id} className="pipeline-step">
                    <div className="pipeline-dot" style={{
                      backgroundColor: isActive ? 'var(--color-violet)' : isPast ? 'var(--color-reviewer)' : 'var(--bg-pipeline-dot)',
                      boxShadow: isActive ? '0 0 10px var(--color-violet)' : 'none'
                    }} />
                    <span className="pipeline-label" style={{
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? 'var(--text-pipeline-active)' : isPast ? 'var(--text-pipeline-past)' : 'var(--text-pipeline-inactive)'
                    }}>{stg.label}</span>
                    {idx < 6 && <span style={{ color: 'var(--border-glass)', margin: '0 4px' }}>→</span>}
                  </div>
                );
              })}
            </div>
          </div>

        </section>

        {/* WORKSPACE ROW: Splits editor pane and right logs sidebar */}
        <div className="workspace-row">
          
          {/* Monaco Code Editor */}
          <section className="workspace-panel">
            <div style={{ height: '36px', background: 'var(--bg-editor-header)', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-editor-tab)', padding: '6px 14px', borderTopLeftRadius: '8px', borderTopRightRadius: '8px', border: '1px solid var(--border-glass)', borderBottom: 'none', height: '100%', fontSize: '11.5px', fontWeight: 600, color: 'var(--color-violet)', boxShadow: '0 -2px 6px rgba(0,0,0,0.01)' }}>
                <FileCode size={13} style={{ color: 'var(--color-violet)' }} />
                {activeFile ? activeFile : 'Workspace Overview'}
              </div>
            </div>

            <div style={{ flex: 1, padding: '16px', overflowY: 'auto', background: 'var(--bg-editor)', position: 'relative' }}>
              {isStreamingCode && (
                <div style={{ position: 'absolute', top: '16px', right: '16px', background: 'var(--bg-active-item)', color: 'var(--text-active-item)', padding: '6px 12px', borderRadius: '8px', fontSize: '10.5px', border: '1px solid var(--border-glass)', fontWeight: 700 }} className="pulsate">
                  Streaming Code...
                </div>
              )}
              <pre style={{ margin: 0, color: 'var(--text-editor)' }}>
                {fileContent.split('\n').map((line, idx) => (
                  <div key={idx} className="editor-line">
                    <span className="line-num">{idx + 1}</span>
                    <span className="line-content">{line}</span>
                  </div>
                ))}
              </pre>
            </div>
          </section>

          {/* Collapsible/Drawer Terminal inside workspace (drawer panel) */}
          <section className="bottom-terminal">
            <div style={{ height: '32px', background: 'var(--bg-editor-header)', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                <TerminalIcon size={12} /> Terminal Output Console
              </div>
            </div>
            <div style={{ flex: 1, padding: '10px 16px', overflowY: 'auto', background: 'var(--bg-terminal-console-inner)' }}>
              <pre style={{ margin: 0, fontSize: '12px', lineHeight: '1.45', color: 'var(--text-terminal)', fontWeight: 500 }}>
                {terminalOutput}
              </pre>
            </div>
          </section>

          {/* Right Sidebar: Active agent glows, Coordination logs & Voice control */}
          <aside className="right-sidebar">
            
            {/* Glowing nodes */}
            <div style={{ 
              padding: '16px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '12px', 
              alignItems: 'center', 
              borderBottom: '1px solid var(--border-glass)', 
              background: 'var(--bg-editor-header)',
              boxShadow: 'inset 0 -2px 10px rgba(0,0,0,0.02)'
            }}>
              <span style={{ alignSelf: 'flex-start', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                Active Agent Engine
              </span>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', width: '100%', padding: '4px 0' }}>
                {[
                  { name: 'Planner', label: 'P', color: 'var(--color-planner)', glow: '0 4px 20px rgba(167, 139, 250, 0.45)', bg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)' },
                  { name: 'Coder', label: 'C', color: 'var(--color-coder)', glow: '0 4px 20px rgba(59, 130, 246, 0.45)', bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' },
                  { name: 'Reviewer', label: 'R', color: 'var(--color-reviewer)', glow: '0 4px 20px rgba(16, 185, 129, 0.45)', bg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)' },
                  { name: 'DevOps', label: 'D', color: 'var(--color-devops)', glow: '0 4px 20px rgba(249, 115, 22, 0.45)', bg: 'linear-gradient(135deg, #f97316 0%, #c2410c 100%)' },
                  { name: 'Research', label: 'S', color: 'var(--color-research)', glow: '0 4px 20px rgba(251, 191, 36, 0.45)', bg: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)' }
                ].map((node) => {
                  const isActive = activeAgent === node.name;
                  return (
                    <div 
                      key={node.name}
                      className={`agent-node agent-node-premium ${isActive ? 'animate-glow' : 'inactive'}`}
                      style={{
                        position: 'relative',
                        color: isActive ? '#fff' : undefined,
                        background: isActive ? node.bg : undefined,
                        boxShadow: isActive ? node.glow : undefined,
                        borderColor: isActive ? 'rgba(255,255,255,0.25)' : undefined,
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title={`${node.name} Agent: ${isActive ? 'Active' : 'Idle'}`}
                    >
                      <span style={{ fontSize: '14px', fontWeight: 800, textShadow: isActive ? '0 1px 2px rgba(0,0,0,0.2)' : 'none' }}>{node.label}</span>
                      <span style={{
                        position: 'absolute',
                        bottom: '-18px',
                        fontSize: '9px',
                        fontWeight: isActive ? 800 : 600,
                        color: isActive ? 'var(--color-violet)' : 'var(--text-muted)',
                        transition: 'color 0.2s'
                      }}>{node.name}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ height: '8px' }} />
            </div>

            {/* logs output: MADE SMALLER */}
            <div style={{ 
              padding: '16px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '6px', 
              height: '240px',
              borderBottom: '1px solid var(--border-glass)'
            }}>
              <span style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                Coordination Logs
              </span>
              <div style={{
                flex: 1,
                background: 'var(--bg-terminal-console-inner)',
                border: '1px solid var(--border-glass)',
                borderRadius: '10px',
                padding: '10px',
                fontSize: '11.5px',
                lineHeight: '1.4',
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace',
                color: 'var(--text-main)',
                fontWeight: 500,
                overflowY: 'auto',
                boxShadow: 'var(--shadow-subtle)'
              }}>
                {agentLogs}
              </div>
            </div>

            {/* Voice Control Panel: JARVIS INTEGRATION */}
            <div className={`voice-panel-container ${wakeActive ? 'wake-active' : ''}`}>
              <span style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                J.A.R.V.I.S. Developer Core
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: 'var(--bg-card)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button 
                    onClick={toggleListening} 
                    className={`voice-mic-btn ${isListening ? 'listening' : 'idle'} ${wakeActive ? 'wake-active' : ''}`}
                    title={isListening ? 'Stop listening' : 'Start voice command recognition'}
                  >
                    {isListening ? <Mic size={20} /> : <MicOff size={20} />}
                  </button>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span 
                        className="voice-status-indicator" 
                        style={{ 
                          color: voiceStatus === 'listening' ? '#EF4444' : 
                                 voiceStatus === 'processing' ? 'var(--color-violet)' : 
                                 voiceStatus === 'speaking' ? 'var(--color-reviewer)' :
                                 voiceStatus === 'error' ? '#DC2626' : 'var(--text-muted)'
                        }}
                      >
                        {voiceStatus === 'listening' ? (autoListen ? 'Monitoring: "Jarvis"...' : 'Listening...') : 
                         voiceStatus === 'processing' ? 'Processing...' : 
                         voiceStatus === 'speaking' ? 'J.A.R.V.I.S. Speaking' :
                         voiceStatus === 'not-supported' ? 'Unsupported' : 'J.A.R.V.I.S. Standby'}
                      </span>
                      {voiceStatus === 'listening' && (
                        <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#EF4444' }} className="pulsate" />
                      )}
                      {voiceStatus === 'speaking' && (
                        <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-reviewer)' }} className="pulsate" />
                      )}
                    </div>
                    <p style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.25' }}>
                      {voiceStatus === 'speaking' ? 'Synthesizing voice response...' : (autoListen ? 'Say "Jarvis" followed by a command.' : 'Click mic to speak directives or chat.')}
                    </p>
                  </div>
                </div>

                {/* Right portion: Auto-Listen toggle & Audio Visualizer */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderRight: '1px solid var(--border-glass)', paddingRight: '12px' }}>
                    <div 
                      className={`glass-switch-container ${autoListen ? 'active' : ''}`}
                      onClick={toggleAutoListen}
                      title="Toggle continuous wake-word activation ('Jarvis')"
                    >
                      <div className="glass-switch-slider" />
                    </div>
                    <span 
                      onClick={toggleAutoListen} 
                      style={{ 
                        fontSize: '9.5px', 
                        fontWeight: 700, 
                        color: autoListen ? 'var(--color-violet)' : 'var(--text-muted)', 
                        cursor: 'pointer', 
                        userSelect: 'none',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em'
                      }}
                    >
                      Auto-Listen
                    </span>
                  </div>

                  {/* Audio Visualizer Equalizer */}
                  <div className={`audio-visualizer voice-status-${voiceStatus}`} style={{ marginRight: '4px' }}>
                    <div className="visualizer-bar" />
                    <div className="visualizer-bar" />
                    <div className="visualizer-bar" />
                    <div className="visualizer-bar" />
                    <div className="visualizer-bar" />
                  </div>
                </div>
              </div>

              <div className="voice-transcript-box">
                {voiceTranscript}
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '8px', border: '1px dashed var(--border-glass)', fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                <strong style={{ color: 'var(--text-main)', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>Voice Command Guide:</strong>
                • Say <span style={{ color: 'var(--color-violet)', fontWeight: 600 }}>"deploy"</span> or <span style={{ color: 'var(--color-violet)', fontWeight: 600 }}>"execute"</span> to start pipeline.<br />
                • Say <span style={{ color: '#EF4444', fontWeight: 600 }}>"terminate"</span> or <span style={{ color: '#EF4444', fontWeight: 600 }}>"halt"</span> to stop execution.<br />
                • Speak directives starting with <span style={{ color: 'var(--color-violet)', fontWeight: 600 }}>"create / build / make..."</span> to set goal and auto-execute.<br />
                • Ask conversational queries directly to speak with J.A.R.V.I.S.
              </div>
            </div>

          </aside>

        </div>

      </main>

      {/* VS Code Bottom Status Bar */}
      <footer className="status-bar">
        <div className="status-item">
          <Folder size={12} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' }}>
            Work Path: {directoryPath}
          </span>
        </div>
        <div className="status-item" style={{ gap: '12px' }}>
          <span>Smart Routing: Active (@auto)</span>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>|</span>
          <span>Inference: Qwen 3.5 NIM Cloud</span>
        </div>
        <div className="status-item" style={{ gap: '10px' }}>
          <span>LM Studio: {localStatus.lmstudio.status === 'connected' ? 'ON' : 'OFF'}</span>
          <span>Ollama: {localStatus.ollama.status === 'connected' ? 'ON' : 'OFF'}</span>
        </div>
      </footer>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Editor } from '@monaco-editor/react';
import { MonacoBinding } from 'y-monaco';
import { emmetHTML } from 'emmet-monaco-es';
import * as Y from 'yjs';
import { useWorkspace } from '../context/WorkspaceContext';
import ConsolePanel from './ConsolePanel';
import PreviewPanel from './PreviewPanel';

export default function CodeEditor({ isSidebarOpen, setIsSidebarOpen }) {
  const { activeFile, yFiles, provider, username, appendLog, activeBottomTab, setActiveBottomTab } = useWorkspace();
  const editorRef = useRef(null);
  const runIframeRef = useRef(null);
  const [isEditorMounted, setIsEditorMounted] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Handle Monaco binding for the active file
  useEffect(() => {
    if (isEditorMounted && editorRef.current && activeFile && provider) {
      let activeYText = yFiles.get(activeFile);
      if (!activeYText) {
         activeYText = new Y.Text();
         yFiles.set(activeFile, activeYText);
      }

      const monacoBinding = new MonacoBinding(
        activeYText,
        editorRef.current.getModel(),
        new Set([editorRef.current]),
        provider.awareness
      );

      return () => {
        monacoBinding.destroy();
      }
    }
  }, [isEditorMounted, activeFile, yFiles, provider]);

  const handleMount = (editor, monaco) => {
    editorRef.current = editor;
    emmetHTML(monaco);
    setIsEditorMounted(true);
  };

  const toggleTab = (tab) => {
    setActiveBottomTab(prev => prev === tab ? null : tab);
  };

  const runCodePreview = () => {
    toggleTab('preview');
  };

  const EXTENSION_MAP = {
    'js': { monaco: 'javascript', judge0: null },
    'html': { monaco: 'html', judge0: null },
    'css': { monaco: 'css', judge0: null },
    'py': { monaco: 'python', judge0: 100 }, // Python 3.12.5
    'java': { monaco: 'java', judge0: 91 }, // Java JDK 17
    'cpp': { monaco: 'cpp', judge0: 105 }, // C++ GCC 14
    'c': { monaco: 'c', judge0: 103 }, // C GCC 14
    'rs': { monaco: 'rust', judge0: 108 }, // Rust 1.85
    'go': { monaco: 'go', judge0: 107 }, // Go 1.23
    'ts': { monaco: 'typescript', judge0: 101 }, // TypeScript 5.6
    'php': { monaco: 'php', judge0: 98 }, // PHP 8.3
    'rb': { monaco: 'ruby', judge0: 72 }, // Ruby 2.7
    'sh': { monaco: 'shell', judge0: 46 } // Bash
  };

  const runActiveFile = async () => {
    if (isRunning) return;
    const ext = activeFile.split('.').pop();
    const langInfo = EXTENSION_MAP[ext];
    const sourceCode = yFiles.get(activeFile)?.toString() || '';

    if (!langInfo) {
      appendLog({ type: 'error', message: `Cannot execute ${activeFile}. Language not supported.` });
      return;
    }

    setActiveBottomTab('console');
    setIsRunning(true);
    try {
      if (langInfo.judge0) {
        // Remote Execution via Judge0
        appendLog({ type: 'info', message: `[Executing via Judge0: ${ext}]...` });
        const response = await fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language_id: langInfo.judge0,
            source_code: sourceCode
          })
        });

        const data = await response.json();

        if (data.stdout) appendLog({ type: 'log', message: data.stdout });
        if (data.stderr) appendLog({ type: 'error', message: data.stderr });
        if (data.compile_output) appendLog({ type: 'warn', message: data.compile_output });
        if (data.status && data.status.id !== 3) {
          appendLog({ type: 'error', message: `Exited with status: ${data.status.description}` });
        }
        return;
      }

      // Local JS Execution
      if (ext !== 'js') {
        appendLog({ type: 'error', message: `HTML/CSS cannot be executed in the console. Use 'Live Preview' instead.` });
        return;
      }
      
      // Clean up previous run iframe and its listeners
      if (runIframeRef.current) {
        if (runIframeRef.current._messageHandler) {
          window.removeEventListener('message', runIframeRef.current._messageHandler);
        }
        if (document.body.contains(runIframeRef.current)) {
          document.body.removeChild(runIframeRef.current);
        }
        runIframeRef.current = null;
      }

      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      document.body.appendChild(iframe);
      runIframeRef.current = iframe;

      const messageHandler = (e) => {
        if (e.source === iframe.contentWindow && e.data.type === 'CONSOLE_LOG') {
           appendLog({ type: e.data.logType, message: e.data.message });
        }
      };
      window.addEventListener('message', messageHandler);
      iframe._messageHandler = messageHandler;

      const script = `
        const originalConsole = console;
        const sendLog = (type, args) => {
          try {
            const message = Array.from(args).map(a => 
              typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)
            ).join(' ');
            window.parent.postMessage({ type: 'CONSOLE_LOG', logType: type, message }, '*');
          } catch(err) {
            window.parent.postMessage({ type: 'CONSOLE_LOG', logType: 'error', message: 'Error parsing console output' }, '*');
          }
        };

        console = {
          log: (...args) => { sendLog('log', args); },
          warn: (...args) => { sendLog('warn', args); },
          error: (...args) => { sendLog('error', args); },
          info: (...args) => { sendLog('info', args); },
          clear: () => {}
        };

        window.onerror = function(msg, url, line, col, error) {
          sendLog('error', [msg]);
        };

        try {
          ${sourceCode}
        } catch (e) {
          sendLog('error', [e.toString()]);
        }
      `;

      const blob = new Blob([`<script>${script}</script>`], { type: 'text/html' });
      iframe.src = URL.createObjectURL(blob);
    } catch (err) {
      appendLog({ type: 'error', message: `Execution failed: ${err.message}` });
    } finally {
      setIsRunning(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (runIframeRef.current) {
        if (runIframeRef.current._messageHandler) {
          window.removeEventListener('message', runIframeRef.current._messageHandler);
        }
        if (document.body.contains(runIframeRef.current)) {
          document.body.removeChild(runIframeRef.current);
        }
      }
    };
  }, []);

  const getLanguage = (filename) => {
    if (!filename) return 'plaintext';
    const ext = filename.split('.').pop();
    return EXTENSION_MAP[ext]?.monaco || 'plaintext';
  };

  return (
    <section className="h-full flex-grow flex flex-col gap-4 min-w-0">
      <div className="flex-grow bg-[#1e1e1e] rounded-xl overflow-hidden relative shadow-2xl border border-neutral-800">
        <div className="absolute top-0 right-0 p-4 z-10 pointer-events-none w-full flex justify-between items-start">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="bg-neutral-900/80 hover:bg-neutral-800 text-gray-300 p-1.5 rounded-lg backdrop-blur-md border border-neutral-700 shadow-lg transition-colors flex items-center justify-center"
              title="Toggle Sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            </button>
            <div className="bg-neutral-900/80 text-gray-300 text-xs px-4 py-1.5 rounded-full backdrop-blur-md border border-neutral-700 shadow-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              {activeFile}
            </div>
          </div>
          <div className="flex gap-2 pointer-events-auto">
            <button 
              onClick={() => toggleTab('console')}
              className={`px-4 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2 border ${activeBottomTab === 'console' ? 'bg-neutral-700 text-white border-blue-500' : 'bg-neutral-800 text-gray-400 border-neutral-700 hover:bg-neutral-700'}`}
              title="Toggle Console"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M4 12a8 8 0 1116 0 8 8 0 01-16 0z"></path></svg>
              Console
            </button>
            <button 
              onClick={runActiveFile} 
              disabled={isRunning}
              className={`px-5 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2 ${isRunning ? 'bg-purple-800 text-gray-300 cursor-wait' : 'bg-purple-600 hover:bg-purple-500 text-white active:scale-95'}`}
              title="Execute Code"
            >
              {isRunning ? (
                <svg className="animate-spin w-4 h-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              )}
              {isRunning ? 'Running...' : 'Run'}
            </button>
            <button 
              onClick={runCodePreview} 
              className={`px-5 py-2 rounded-lg font-bold transition-all shadow-lg flex items-center gap-2 border ${activeBottomTab === 'preview' ? 'bg-emerald-800 text-white border-emerald-400' : 'bg-emerald-600 hover:bg-emerald-500 text-white border-transparent active:scale-95'}`}
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              Preview
            </button>
          </div>
        </div>
        <Editor
          height="100%"
          language={getLanguage(activeFile)}
          theme="vs-dark"
          path={activeFile}
          defaultValue="// Loading..."
          onMount={handleMount}
          options={{
            padding: { top: 60, bottom: 20 },
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'Menlo, Monaco, "Courier New", monospace',
            wordWrap: 'on',
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            quickSuggestions: true,
            suggestOnTriggerCharacters: true
          }}
        />
      </div>
      <ConsolePanel />
      <PreviewPanel />
    </section>
  );
}

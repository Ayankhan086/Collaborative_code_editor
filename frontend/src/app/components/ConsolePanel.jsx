import React, { useEffect, useRef } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export default function ConsolePanel() {
  const { consoleLogs, isConsoleOpen, setIsConsoleOpen, activeBottomTab, setActiveBottomTab, clearConsole } = useWorkspace();
  const logsEndRef = useRef(null);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLogs, activeBottomTab]);

  if (activeBottomTab !== 'console') return null;

  const getLogStyle = (type) => {
    switch (type) {
      case 'error': return 'text-red-400 bg-red-500/10 border-l-2 border-red-500';
      case 'warn': return 'text-yellow-400 bg-yellow-500/10 border-l-2 border-yellow-500';
      case 'info': return 'text-blue-400 border-l-2 border-transparent';
      default: return 'text-gray-300 border-l-2 border-transparent';
    }
  };

  return (
    <div className="h-64 flex-shrink-0 bg-[#1e1e1e] rounded-xl overflow-hidden relative shadow-2xl border border-neutral-800 flex flex-col font-mono text-sm transition-all duration-300">
      <div className="flex justify-between items-center bg-neutral-900 border-b border-neutral-800 p-2">
        <div className="flex items-center gap-2 px-2 text-gray-400 text-xs font-bold uppercase tracking-wider">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M4 12a8 8 0 1116 0 8 8 0 01-16 0z"></path></svg>
          Console
        </div>
        <div className="flex items-center gap-2">
          <button onClick={clearConsole} className="text-gray-500 hover:text-gray-300 transition-colors p-1" title="Clear Console">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
          </button>
          <button onClick={() => setActiveBottomTab(null)} className="text-gray-500 hover:text-gray-300 transition-colors p-1" title="Close Console">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      </div>
      
      <div className="flex-grow overflow-auto p-2 bg-[#0d0d0d]">
        {consoleLogs.length === 0 ? (
          <div className="text-neutral-600 italic px-2 pt-2">No output...</div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {consoleLogs.map((log, index) => (
              <div key={index} className={`px-3 py-1.5 break-words whitespace-pre-wrap ${getLogStyle(log.type)}`}>
                {log.message}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        )}
      </div>
    </div>
  );
}

import React from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export default function Sidebar({ isSidebarOpen }) {
  const { files, activeFile, setActiveFile, addFile, deleteFile, users } = useWorkspace();

  if (!isSidebarOpen) return null;

  return (
    <aside className="h-full w-64 flex-shrink-0 bg-neutral-900 rounded-xl flex flex-col border border-neutral-800 overflow-hidden shadow-xl">
      <div className="p-4 flex justify-between items-center bg-neutral-900">
        <h2 className="font-bold text-gray-300 uppercase tracking-wider text-xs">Explorer</h2>
        <button onClick={addFile} title="New File" className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
        </button>
      </div>
      <ul className="flex-grow flex flex-col gap-0.5 overflow-auto px-2">
        {files.map(file => (
          <li 
            key={file} 
            onClick={() => setActiveFile(file)}
            className={`flex justify-between items-center px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 group ${activeFile === file ? 'bg-blue-500/10 text-blue-400 font-medium' : 'text-gray-400 hover:bg-neutral-800 hover:text-gray-200'}`}
          >
            <span className="flex items-center gap-2 truncate">
              {file.endsWith('.js') && <span className="text-yellow-400 font-mono text-xs">JS</span>}
              {file.endsWith('.css') && <span className="text-blue-400 font-mono text-xs">#</span>}
              {file.endsWith('.html') && <span className="text-orange-400 font-mono text-xs">&lt;&gt;</span>}
              <span className="truncate">{file}</span>
            </span>
            {file !== 'index.html' && (
              <button onClick={(e) => { e.stopPropagation(); deleteFile(file); }} className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                &times;
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="p-4 bg-neutral-900 border-t border-neutral-800">
        <h2 className="font-bold text-xs text-gray-500 mb-3 uppercase tracking-wider">Collaborators</h2>
        <ul className="flex flex-col gap-2 capitalize font-medium text-gray-300">
          {users.map((user, index) => (
            <li key={index} className="flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              {user.username}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as Y from 'yjs';
import { SocketIOProvider } from 'y-socket.io';

const WorkspaceContext = createContext(null);

export const useWorkspace = () => useContext(WorkspaceContext);

export const WorkspaceProvider = ({ children }) => {
  const [username, setUsername] = useState(() => {
    return new URLSearchParams(window.location.search).get('username') || '';
  });

  const [users, setUsers] = useState([]);
  const [activeFile, setActiveFile] = useState('index.html');
  const [files, setFiles] = useState([]);

  const [consoleLogs, setConsoleLogs] = useState([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState(null); // 'console' | 'preview' | null

  const appendLog = (log) => setConsoleLogs(prev => [...prev, log]);
  const clearConsole = () => setConsoleLogs([]);

  const yDoc = useMemo(() => new Y.Doc(), []);
  const yFiles = useMemo(() => yDoc.getMap('files'), [yDoc]);

  const provider = useMemo(() => {
    if (!username) return null;
    const socketUrl = window.location.hostname === 'localhost' 
      ? 'http://localhost:3000' 
      : window.location.origin;
    return new SocketIOProvider(socketUrl, 'monaco-demo', yDoc, {
      autoConnect: true,
    });
  }, [username, yDoc]);

  // Handle users and awareness
  useEffect(() => {
    if (!provider) return;
    provider.awareness.setLocalStateField('user', {username});
    
    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().values());
      const allUsers = states.map(state => state.user).filter(user => Boolean(user?.username));
      
      const uniqueUsers = [];
      const seen = new Set();
      for (const user of allUsers) {
        if (!seen.has(user.username)) {
          seen.add(user.username);
          uniqueUsers.push(user);
        }
      }
      setUsers(uniqueUsers);
    }
    updateUsers();
    provider.awareness.on('change', updateUsers);
    
    function handleBeforeUnload() {
      provider.awareness.setLocalStateField('user', null);
    }
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      provider.disconnect();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    }
  }, [provider, username]);

  // Handle file list synchronization
  useEffect(() => {
    const updateFilesList = () => {
      const keys = Array.from(yFiles.keys());
      setFiles(keys);
      if (!keys.includes(activeFile) && keys.length > 0) {
        setActiveFile(keys[0]);
      }
    };
    
    updateFilesList(); // initial check
    yFiles.observe(updateFilesList);
    
    return () => yFiles.unobserve(updateFilesList);
  }, [yFiles, activeFile]);

  // Handle Default File Initialization
  useEffect(() => {
    if (provider) {
      const handleSync = (isSynced) => {
        if (isSynced) {
          const keys = Array.from(yFiles.keys());
          if (keys.length === 0) {
            const defaultHtml = new Y.Text();
            defaultHtml.insert(0, '<h1>Hello World</h1>\n<p>Edit me!</p>');
            yFiles.set('index.html', defaultHtml);
          }
        }
      };

      if (provider.synced) {
        handleSync(true);
      }
      provider.on('sync', handleSync);
      provider.on('synced', handleSync); // fallback in case it emits 'synced'

      return () => {
        provider.off('sync', handleSync);
        provider.off('synced', handleSync);
      };
    }
  }, [provider, yFiles]);

  const addFile = () => {
    const filename = prompt('Enter file name (e.g., styles.css, script.js):');
    if (filename && !yFiles.has(filename)) {
      yFiles.set(filename, new Y.Text());
      setActiveFile(filename);
    }
  };

  const deleteFile = (filename) => {
    if (confirm(`Delete ${filename}?`)) {
      yFiles.delete(filename);
      const keys = Array.from(yFiles.keys());
      if (activeFile === filename && keys.length > 0) {
        setActiveFile(keys[0]);
      }
    }
  };

  const joinWorkspace = (newUsername) => {
    setUsername(newUsername);
    window.history.pushState({}, '', `?username=${newUsername}`);
  };

  return (
    <WorkspaceContext.Provider value={{
      username,
      users,
      activeFile,
      setActiveFile,
      files,
      consoleLogs,
      isConsoleOpen,
      setIsConsoleOpen,
      activeBottomTab,
      setActiveBottomTab,
      appendLog,
      clearConsole,
      yDoc,
      yFiles,
      provider,
      addFile,
      deleteFile,
      joinWorkspace
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
};

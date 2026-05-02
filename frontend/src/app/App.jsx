import './App.css';
import React, { useState } from 'react';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import JoinScreen from './components/JoinScreen';
import Sidebar from './components/Sidebar';
import CodeEditor from './components/CodeEditor';
import PreviewTab from './components/PreviewTab';

function AppContent() {
  const { username } = useWorkspace();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const isPreviewRoute = window.location.pathname === '/preview';

  if (!username) {
    return <JoinScreen />;
  }

  if (isPreviewRoute) {
    return <PreviewTab />;
  }

  return (
    <main className="h-screen w-full bg-neutral-950 flex gap-4 p-4 font-sans text-sm">
      <Sidebar isSidebarOpen={isSidebarOpen} />
      <CodeEditor isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
    </main>
  );
}

function App() {
  return (
    <WorkspaceProvider>
      <AppContent />
    </WorkspaceProvider>
  );
}

export default App;

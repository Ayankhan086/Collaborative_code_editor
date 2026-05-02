import React from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export default function JoinScreen() {
  const { joinWorkspace } = useWorkspace();

  const handleJoin = (e) => {
    e.preventDefault();
    const username = e.target.username.value.trim();
    if (username) {
      joinWorkspace(username);
    }
  };

  return (
    <main className="h-screen w-full bg-neutral-950 flex gap-4 p-4 items-center justify-center font-sans">
      <form onSubmit={handleJoin} className="flex flex-col gap-4 bg-neutral-900 p-8 rounded-xl shadow-2xl border border-neutral-800 w-96">
        <h1 className="text-2xl font-bold text-white text-center mb-2">Join Sandbox</h1>
        <input
          type="text"
          name="username"
          placeholder="Enter your username"
          className="p-3 rounded-lg text-white bg-neutral-800 border border-neutral-700 focus:outline-none focus:border-blue-500 transition-colors"
          required
        />
        <button className="p-3 rounded-lg text-white font-bold bg-blue-600 hover:bg-blue-500 transition-colors shadow-lg">
          Enter Workspace
        </button>
      </form>
    </main>
  );
}

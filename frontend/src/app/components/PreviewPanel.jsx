import React, { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export default function PreviewPanel() {
  const { yFiles, provider, username, activeBottomTab, setActiveBottomTab } = useWorkspace();
  const [srcDoc, setSrcDoc] = useState('');
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    const updatePreview = () => {
      let htmlText = yFiles.get('index.html')?.toString() || '';
      
      let cssText = '';
      let jsText = '';
      
      for (const key of yFiles.keys()) {
        if (key.endsWith('.css')) cssText += yFiles.get(key).toString() + '\n';
        if (key.endsWith('.js')) jsText += yFiles.get(key).toString() + '\n';
      }

      let combined = "";
      const isFullDoc = htmlText.toLowerCase().includes('<html') || htmlText.toLowerCase().includes('<!doctype');

      if (isFullDoc) {
        combined = htmlText;
        // Inject external CSS from other files into the head
        if (cssText) {
          if (combined.includes('</head>')) {
            combined = combined.replace('</head>', `<style>${cssText}</style></head>`);
          } else {
            combined = `<style>${cssText}</style>` + combined;
          }
        }
        // Inject external JS from other files into the body
        if (jsText) {
          if (combined.includes('</body>')) {
            combined = combined.replace('</body>', `<script>try { ${jsText} } catch (e) { console.error(e); }</script></body>`);
          } else {
            combined = combined + `<script>try { ${jsText} } catch (e) { console.error(e); }</script>`;
          }
        }
      } else {
        // Fallback for when index.html is empty or just a fragment
        const displayHtml = htmlText || '<div style="font-family: sans-serif; padding: 20px; color: #666;"><h2>Waiting for content...</h2><p>Start writing in <b>index.html</b>!</p></div>';
        combined = `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: white; color: black; }
                ${cssText}
              </style>
            </head>
            <body>
              ${displayHtml}
              <script>try { ${jsText} } catch (e) { console.error(e); }</script>
            </body>
          </html>
        `;
      }
      setSrcDoc(combined);
    };

    updatePreview();
    yFiles.observeDeep(updatePreview);
    const handleSync = (isSynced) => { if (isSynced) updatePreview(); };
    if (provider) provider.on('sync', handleSync);

    return () => {
      yFiles.unobserveDeep(updatePreview);
      if (provider) provider.off('sync', handleSync);
    };
  }, [yFiles, provider]);

  if (activeBottomTab !== 'preview') return null;

  return (
    <div className="h-80 flex-shrink-0 bg-white rounded-xl overflow-hidden relative shadow-2xl border border-neutral-800 flex flex-col transition-all duration-300">
      <div className="flex items-center gap-3 bg-neutral-900 border-b border-neutral-800 p-2 px-4">
        {/* Browser Controls */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
          </div>
          <div className="flex items-center gap-1 ml-2">
            <button className="p-1 hover:bg-neutral-800 rounded text-gray-600 cursor-not-allowed">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
            </button>
            <button className="p-1 hover:bg-neutral-800 rounded text-gray-600 cursor-not-allowed">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
            </button>
            <button 
              onClick={() => setIframeKey(k => k + 1)}
              className="p-1 hover:bg-neutral-800 rounded text-gray-400 transition-colors"
              title="Refresh Preview"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            </button>
          </div>
        </div>

        {/* URL Bar */}
        <div className="flex-grow flex items-center bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 gap-2 text-xs text-gray-400 select-none overflow-hidden">
          <svg className="w-3 h-3 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"></path></svg>
          <span className="truncate opacity-60">localhost:3000/preview</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button 
            onClick={() => window.open(`/preview?username=${username}`, '_blank')}
            className="p-1.5 hover:bg-neutral-800 rounded text-gray-500 hover:text-gray-300 transition-colors"
            title="Open in new tab"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
          </button>
          <button 
            onClick={() => setActiveBottomTab(null)}
            className="p-1.5 hover:bg-neutral-800 rounded text-gray-500 hover:text-gray-300 transition-colors"
            title="Close Preview"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      </div>
      <div className="flex-grow bg-white">
        <iframe 
          key={iframeKey}
          srcDoc={srcDoc} 
          className="w-full h-full border-none" 
          sandbox="allow-scripts allow-modals" 
          title="preview" 
        />
      </div>
    </div>
  );
}

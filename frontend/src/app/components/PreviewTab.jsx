import React, { useEffect, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';

export default function PreviewTab() {
  const { yFiles, provider } = useWorkspace();
  const [srcDoc, setSrcDoc] = useState('');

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
        if (cssText) {
          if (combined.includes('</head>')) {
            combined = combined.replace('</head>', `<style>${cssText}</style></head>`);
          } else {
            combined = `<style>${cssText}</style>` + combined;
          }
        }
        if (jsText) {
          if (combined.includes('</body>')) {
            combined = combined.replace('</body>', `<script>try { ${jsText} } catch (e) { console.error(e); }</script></body>`);
          } else {
            combined = combined + `<script>try { ${jsText} } catch (e) { console.error(e); }</script>`;
          }
        }
      } else {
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

    const handleSync = (isSynced) => {
      if (isSynced) updatePreview();
    };

    if (provider) {
      provider.on('sync', handleSync);
    }

    return () => {
      yFiles.unobserveDeep(updatePreview);
      if (provider) provider.off('sync', handleSync);
    };
  }, [yFiles, provider]);

  return (
    <iframe 
      srcDoc={srcDoc} 
      className="w-full h-screen border-none bg-white" 
      sandbox="allow-scripts allow-modals" 
      title="preview"
    />
  );
}

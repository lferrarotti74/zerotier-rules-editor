import { useState, useEffect, useCallback } from 'react'
import './App.css'
import Editor, { useMonaco } from '@monaco-editor/react';
import { KEYWORDS, CONSTANTS } from './constants';
import RuleBuilder from './components/RuleBuilder';
import RuleVisualizer from './components/RuleVisualizer';

// Runtime config (injected by the backend) wins over the value baked in at build time
const getDefaultPolicy = () =>
  window.__RUNTIME_CONFIG__?.defaultPolicy || __DEFAULT_POLICY__;

const getAppVersion = () =>
  window.__RUNTIME_CONFIG__?.version || __APP_VERSION__;

function App() {
  const [script, setScript] = useState(getDefaultPolicy);
  const [compileResult, setCompileResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' or 'visual'
  const [editorHeight, setEditorHeight] = useState('400px');
  const monaco = useMonaco();
  const [generateCodeTrigger, setGenerateCodeTrigger] = useState(null); // Function to trigger code generation from child
  
  const handleEditorDidMount = (editor) => {
    // Initial resize
    const updateHeight = () => {
      const contentHeight = Math.max(400, editor.getContentHeight());
      setEditorHeight(`${contentHeight}px`);
    };
    
    // Set initial height
    updateHeight();
    
    // Update on content change
    editor.onDidContentSizeChange(updateHeight);
  };
  
  useEffect(() => {
    if (monaco) {
      // Register ZeroTier language
      monaco.languages.register({ id: 'zerotier' });

      // Set tokens
      monaco.languages.setMonarchTokensProvider('zerotier', {
        tokenizer: {
          root: [
            [new RegExp(String.raw`\b(${KEYWORDS.join('|')})\b`), 'keyword'],
            [new RegExp(String.raw`\b(${Object.keys(CONSTANTS).join('|')})\b`), 'constant'],
            [/0x[0-9a-fA-F]+/, 'number'],
            [/\d+/, 'number'],
            [/#.*/, 'comment'],
          ]
        }
      });

      // Set completion provider
      monaco.languages.registerCompletionItemProvider('zerotier', {
        provideCompletionItems: () => {
          const suggestions = [
            ...KEYWORDS.map(k => ({
              label: k,
              kind: monaco.languages.CompletionItemKind.Keyword,
              insertText: k
            })),
            ...Object.keys(CONSTANTS).map(k => ({
              label: k,
              kind: monaco.languages.CompletionItemKind.Constant,
              insertText: k
            }))
          ];
          return { suggestions };
        }
      });
    }
  }, [monaco]);

  const handleCompile = async () => {
    setError(null);
    setCompileResult(null);

    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ script }),
      });

      const data = await response.json();

      if (data.success) {
        setCompileResult(data.result);
      } else {
        setError(data.error);
      }
    } catch {
      setError({ message: "Network error or server unavailable." });
    }
  };

  const handleReset = () => {
    setScript(getDefaultPolicy());
    setCompileResult(null);
    setError(null);
    setActiveTab('editor');
  };

  const handleBuilderScript = useCallback((newScript) => {
    setScript(newScript);
    setActiveTab('editor');
  }, []);

  const handleRegisterGenerate = useCallback((generate) => {
    setGenerateCodeTrigger(() => generate);
  }, []);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>ZeroTier Rules Editor</h1>
        <button onClick={handleReset} className="reset-button">
          Reset Session
        </button>
      </header>

      <div className="tab-nav">
        <button 
          className={`tab-button ${activeTab === 'editor' ? 'active' : ''}`}
          onClick={() => setActiveTab('editor')}
        >
          Code Editor
        </button>
        <button 
          className={`tab-button ${activeTab === 'visual' ? 'active' : ''}`}
          onClick={() => setActiveTab('visual')}
        >
          Visual Builder
        </button>
      </div>

      <main className="main-content">
        <div className="left-panel">
          <div className="editor-wrapper">
            <div style={{ display: activeTab === 'editor' ? 'block' : 'none', height: 'auto' }}>
              <Editor
                height={editorHeight}
                defaultLanguage="zerotier"
                value={script}
                onChange={(value) => setScript(value)}
                onMount={handleEditorDidMount}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  overviewRulerLanes: 0,
                  hideCursorInOverviewRuler: true,
                  scrollbar: {
                    vertical: 'hidden',
                    horizontal: 'auto'
                  },
                }}
              />
            </div>
            <div style={{ display: activeTab === 'visual' ? 'block' : 'none', height: '100%' }}>
              <RuleBuilder
                initialScript={script}
                defaultPolicy={getDefaultPolicy()}
                onScriptChange={handleBuilderScript}
                onRegisterGenerate={handleRegisterGenerate}
              />
            </div>
          </div>
            
          {activeTab === 'editor' && (
            <div className="editor-controls">
              <button className="compile-btn" onClick={handleCompile}>
                Compile & Validate
              </button>
            </div>
          )}

          {activeTab === 'visual' && (
            <div className="editor-controls">
              <button 
                className="generate-btn" 
                onClick={() => {
                  if (generateCodeTrigger) {
                    generateCodeTrigger();
                  }
                }}
              >
                Generate Code ➡️
              </button>
            </div>
          )}

          {error && (
            <div className="compile-result error">
              <h3>Error</h3>
              <div className="error-details">
                <p>{error.message}</p>
                {error.line && <p>Line: {error.line}, Column: {error.column}</p>}
              </div>
            </div>
          )}
        </div>

        <div className="right-panel">
          <div className="preview-section">
            {compileResult && (
              <>
                <div className="compile-result">
                  <h3>Compilation Result</h3>
                  <RuleVisualizer data={compileResult} />
                </div>
                
                <div className="json-output">
                  <details>
                    <summary style={{ cursor: 'pointer', marginBottom: '10px', fontWeight: 'bold', color: '#81c784' }}>Raw JSON Output</summary>
                    <pre style={{ 
                      backgroundColor: '#1e1e1e', 
                      color: '#d4d4d4', 
                      padding: '10px', 
                      borderRadius: '5px', 
                      overflowX: 'auto',
                      border: '1px solid #333',
                      fontSize: '0.85em',
                      fontFamily: 'monospace',
                      textAlign: 'left',
                      margin: 0
                    }}>
                      {JSON.stringify(compileResult, null, 2)}
                    </pre>
                  </details>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <footer className="app-footer">
        v{getAppVersion()}
      </footer>
    </div>
  )
}

export default App

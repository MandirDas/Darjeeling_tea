import { useEffect, useState } from 'react';
import CompareTab from './components/CompareTab.jsx';
import DiscoverTab from './components/DiscoverTab.jsx';
import RecommendTab from './components/RecommendTab.jsx';
import ScanTab from './components/ScanTab.jsx';
import { loadBookmarks, persistBookmarks } from './utils/bookmarks.js';
import { getTeaKey } from './utils/format.js';

export default function App() {
  const [activeTab, setActiveTab] = useState('scan');
  const [teas, setTeas] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [bootError, setBootError] = useState('');
  const [savedKeys, setSavedKeys] = useState(() => loadBookmarks());

  function handleToggleBookmark(tea) {
    const key = getTeaKey(tea);
    if (!key) return;
    setSavedKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      persistBookmarks(next);
      return next;
    });
  }

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [healthRes, teasRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/teas'),
        ]);
        if (healthRes.ok) {
          const health = await healthRes.json();
          if (active) setDemoMode(Boolean(health.demoMode));
        }
        if (teasRes.ok) {
          const data = await teasRes.json();
          if (active) setTeas(data.teas || []);
        } else if (active) {
          setBootError('Could not load local tea catalog from server.');
        }
      } catch {
        if (active) setBootError('Server is unreachable. Start the dev server with npm run dev.');
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <h1 className="app-title">Darjeeling Tea AI</h1>
            <p className="app-tagline">Grounded tea pocket guide</p>
          </div>
          {demoMode && <span className="demo-pill">DEMO MODE</span>}
        </div>

        <nav className="tab-bar tab-bar-4" aria-label="Main navigation">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'scan' ? 'active' : ''}`}
            onClick={() => setActiveTab('scan')}
          >
            Scan
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'discover' ? 'active' : ''}`}
            onClick={() => setActiveTab('discover')}
          >
            Discover
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'recommend' ? 'active' : ''}`}
            onClick={() => setActiveTab('recommend')}
          >
            Recommend
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`}
            onClick={() => setActiveTab('compare')}
          >
            Compare
          </button>
        </nav>
      </header>

      <main className="main-content">
        {bootError && (
          <div className="status-banner error" role="alert">
            {bootError}
          </div>
        )}

        {activeTab === 'scan' && (
          <ScanTab
            teas={teas}
            demoMode={demoMode}
            savedKeys={savedKeys}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'discover' && (
          <DiscoverTab
            teas={teas}
            savedKeys={savedKeys}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {activeTab === 'recommend' && (
          <RecommendTab savedKeys={savedKeys} onToggleBookmark={handleToggleBookmark} />
        )}
        {activeTab === 'compare' && <CompareTab teas={teas} />}
      </main>
    </div>
  );
}

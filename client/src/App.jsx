import { useEffect, useState } from 'react';
import chiyaLogo from './assets/brand/chiya-logo.png';
import ChiyaSommelier from './components/ChiyaSommelier.jsx';
import CompareTab from './components/CompareTab.jsx';
import DiscoverTab from './components/DiscoverTab.jsx';
import RecommendTab from './components/RecommendTab.jsx';
import SavedTab from './components/SavedTab.jsx';
import ScanTab from './components/ScanTab.jsx';
import ShareCardModal from './components/ShareCardModal.jsx';
import TeaResultCard from './components/TeaResultCard.jsx';
import { getPassport, getProgress } from './lib/passport.js';
import { stopSpeech } from './lib/speech.js';
import { loadBookmarks, persistBookmarks, toggleBookmarkKey } from './utils/bookmarks.js';
import { getTeaKey, isUnverified } from './utils/format.js';

function NavIcon({ id }) {
  const common = {
    width: 20,
    height: 20,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
  };
  if (id === 'scan') {
    return (
      <svg {...common}>
        <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (id === 'discover') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5 14 14l-5.5 1.5L10 10z" />
      </svg>
    );
  }
  if (id === 'recommend') {
    return (
      <svg {...common}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M12 7l.9 2.1L15 10l-2.1.9L12 13l-.9-2.1L9 10l2.1-.9z" />
      </svg>
    );
  }
  if (id === 'compare') {
    return (
      <svg {...common}>
        <rect x="3" y="4" width="7" height="16" rx="2" />
        <rect x="14" y="4" width="7" height="16" rx="2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

const NAV_TABS = [
  { id: 'scan', label: 'Scan' },
  { id: 'discover', label: 'Discover' },
  { id: 'recommend', label: 'Chiya AI' },
  { id: 'compare', label: 'Compare' },
  { id: 'saved', label: 'Saved' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('scan');
  const [teas, setTeas] = useState([]);
  const [places, setPlaces] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [bootError, setBootError] = useState('');
  const [savedKeys, setSavedKeys] = useState(() => loadBookmarks());
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [chatDrawerOpts, setChatDrawerOpts] = useState({ initialQuery: '', startWithQuiz: false });
  const [drawerTeaItem, setDrawerTeaItem] = useState(null);
  const [passportVersion, setPassportVersion] = useState(0);
  const [passportShareModal, setPassportShareModal] = useState(null);
  const [discoverNav, setDiscoverNav] = useState({
    view: 'gardens',
    estate: '',
    anchor: '',
    nonce: 0,
  });

  function handleOpenEstateInDiscover(estateName) {
    setDrawerTeaItem(null);
    setChatDrawerOpen(false);
    setDiscoverNav({
      view: 'gardens',
      estate: estateName || '',
      anchor: '',
      nonce: Date.now(),
    });
    setActiveTab('discover');
  }

  function handleNavigateTheme(target) {
    setChatDrawerOpen(false);
    setDrawerTeaItem(null);

    if (target === 'heritage') {
      setDiscoverNav({ view: 'stories', estate: '', anchor: 'discover-stories', nonce: Date.now() });
      setActiveTab('discover');
      return;
    }
    if (target === 'communities') {
      const targetAnchor = places.length > 0 ? 'discover-places' : 'discover-buy-local';
      setDiscoverNav({ view: 'gardens', estate: '', anchor: targetAnchor, nonce: Date.now() });
      setActiveTab('discover');
      return;
    }
    if (target === 'tourism') {
      setDiscoverNav({ view: 'gardens', estate: '', anchor: 'gi-explainer', nonce: Date.now() });
      setActiveTab('discover');
      return;
    }
    if (target === 'visitor') {
      const showcase =
        teas.find((t) => !isUnverified(t.grams_per_cup)) || teas[0] || null;
      if (showcase) {
        setDrawerTeaItem({ tea: showcase, sourceLabel: 'Visitor Experience' });
      } else {
        setActiveTab('recommend');
      }
    }
  }

  function openHomepageChatbot(opts = {}) {
    setChatDrawerOpts({
      initialQuery: opts.initialQuery || '',
      startWithQuiz: Boolean(opts.startWithQuiz),
    });
    setChatDrawerOpen(true);
  }

  function handleToggleBookmark(tea) {
    setSavedKeys((prev) => {
      const next = toggleBookmarkKey(prev, tea);
      persistBookmarks(next);
      return next;
    });
  }

  useEffect(() => {
    stopSpeech();
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [healthRes, teasRes, placesRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/teas'),
          fetch('/api/places').catch(() => null),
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
        if (placesRes?.ok) {
          const placeData = await placesRes.json();
          if (active) setPlaces(placeData.places || []);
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
        <svg className="header-topo-bg" viewBox="0 0 600 110" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 82 Q90 36 210 68 T430 42 T620 68" fill="none" stroke="rgba(250,245,233,0.12)" strokeWidth="1.2" />
          <path d="M-20 96 Q120 48 250 82 T490 52 T620 84" fill="none" stroke="rgba(217,142,4,0.18)" strokeWidth="1" />
          <path d="M180 112 Q310 58 430 88 T620 56" fill="none" stroke="rgba(250,245,233,0.08)" strokeWidth="1" />
        </svg>
        <div className="header-inner">
          <div className="brand-lockup">
            <img src={chiyaLogo} alt="Chiya logo" className="brand-logo-img" />
            <div>
              <h1 className="app-title">Chiya</h1>
              <p className="app-tagline">Darjeeling Tea Atlas · Ghum &apos;26</p>
            </div>
          </div>
          <div className="header-badges">
            {demoMode && <span className="demo-pill">DEMO</span>}
            {teas.length > 0 && <span className="catalog-pill">{teas.length} lots</span>}
          </div>
        </div>
      </header>

      <main className="main-content">
        {bootError && (
          <div className="status-banner error" role="alert">
            {bootError}
          </div>
        )}

        {drawerTeaItem?.tea ? (
          <div className="tab-stack">
            <button
              type="button"
              className="btn btn-secondary back-btn"
              onClick={() => setDrawerTeaItem(null)}
            >
              &larr; Back to {activeTab === 'scan' ? 'Home' : 'Atlas'}
            </button>
            <TeaResultCard
              tea={drawerTeaItem.tea}
              teas={teas}
              places={places}
              sourceLabel={drawerTeaItem.sourceLabel}
              isSaved={savedKeys.includes(getTeaKey(drawerTeaItem.tea))}
              onToggleBookmark={handleToggleBookmark}
              onSelectTea={(nextTea) =>
                setDrawerTeaItem({ tea: nextTea, sourceLabel: 'Chiya Chatbot' })
              }
            />
          </div>
        ) : (
          <>
            {activeTab === 'scan' && (
              <ScanTab
                teas={teas}
                places={places}
                demoMode={demoMode}
                savedKeys={savedKeys}
                onToggleBookmark={handleToggleBookmark}
                onOpenChatbot={openHomepageChatbot}
                onNavigateTheme={handleNavigateTheme}
                onPassportUpdate={() => setPassportVersion((v) => v + 1)}
                onShareNewStamp={(stampRec) =>
                  setPassportShareModal({
                    mode: 'new_stamp',
                    passport: getPassport(),
                    progress: getProgress(teas),
                    newStampRecord: stampRec,
                  })
                }
              />
            )}
            {activeTab === 'discover' && (
              <DiscoverTab
                teas={teas}
                places={places}
                savedKeys={savedKeys}
                onToggleBookmark={handleToggleBookmark}
                initialSubView={discoverNav.view}
                initialEstate={discoverNav.estate}
                targetAnchor={discoverNav.anchor}
                subViewNonce={discoverNav.nonce}
              />
            )}
            {activeTab === 'recommend' && (
              <RecommendTab
                teas={teas}
                savedKeys={savedKeys}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {activeTab === 'compare' && (
              <CompareTab
                teas={teas}
                savedKeys={savedKeys}
                onToggleBookmark={handleToggleBookmark}
              />
            )}
            {activeTab === 'saved' && (
              <SavedTab
                teas={teas}
                places={places}
                savedKeys={savedKeys}
                passportVersion={passportVersion}
                onPassportUpdate={() => setPassportVersion((v) => v + 1)}
                onToggleBookmark={handleToggleBookmark}
                onExploreEstates={() => setActiveTab('discover')}
                onOpenEstate={handleOpenEstateInDiscover}
                onSharePassport={(pp, prog) =>
                  setPassportShareModal({
                    mode: 'passport',
                    passport: pp,
                    progress: prog,
                  })
                }
              />
            )}
          </>
        )}
      </main>

      {/* Homepage Bottom-Sheet Chatbot Drawer */}
      {chatDrawerOpen && (
        <div
          className="chiya-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setChatDrawerOpen(false);
          }}
        >
          <div className="chiya-drawer-sheet">
            <ChiyaSommelier
              teas={teas}
              savedKeys={savedKeys}
              onToggleBookmark={handleToggleBookmark}
              mode="drawer"
              initialQuery={chatDrawerOpts.initialQuery}
              startWithQuiz={chatDrawerOpts.startWithQuiz}
              onClose={() => setChatDrawerOpen(false)}
              onSelectTea={(nextTea, sourceLabel = 'Chiya Chatbot') => {
                setChatDrawerOpen(false);
                setDrawerTeaItem({ tea: nextTea, sourceLabel });
              }}
            />
          </div>
        </div>
      )}

      {passportShareModal && (
        <ShareCardModal
          mode={passportShareModal.mode}
          teas={teas}
          passport={passportShareModal.passport}
          progress={passportShareModal.progress}
          newStampRecord={passportShareModal.newStampRecord}
          onClose={() => setPassportShareModal(null)}
        />
      )}

      <nav className="bottom-nav" aria-label="Main navigation">
        {NAV_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`bottom-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              setDrawerTeaItem(null);
              setChatDrawerOpen(false);
              setActiveTab(tab.id);
            }}
          >
            <span className="bottom-nav-pill">
              <NavIcon id={tab.id} />
              {tab.id === 'saved' && savedKeys.length > 0 && (
                <span className="nav-count">{savedKeys.length}</span>
              )}
            </span>
            <span className="bottom-nav-label">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

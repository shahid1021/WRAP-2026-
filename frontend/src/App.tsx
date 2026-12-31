import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  LayoutDashboard,
  Volume2,
  VolumeX,
  Database,
  Upload,
  Download,
  Sparkles,
  LogOut,
  UserPlus,
} from 'lucide-react';
import type { WrappedData } from './types';
import { DEMO_WRAPPED_DATA } from './data/demoData';
import { decodeWrappedFromHash } from './utils/urlPayload';
import {
  SceneIntro,
  SceneScreenTime,
  SceneTopApp,
  SceneTopApps,
  SceneMonths,
  SceneRoutine,
  SceneDevEra,
} from './components/ScenesPart1';
import {
  SceneBalance,
  SceneHeatmap,
  SceneStruggles,
  ScenePersonality,
  SceneRoast,
  SceneSummaryCard,
  SceneEnding,
} from './components/ScenesPart2';
import { DashboardModal } from './components/DashboardModal';
import { ImportModal, SCANNER_RELEASE_URL } from './components/ImportModal';

type AppMode = 'local' | 'online_landing' | 'demo' | 'imported';

const TOTAL_SCENES = 14;
const AUTO_PLAY_MS = 8500;

export default function App() {
  const [data, setData] = useState<WrappedData | null>(null);
  const [mode, setMode] = useState<AppMode>('online_landing');
  const [loading, setLoading] = useState(true);
  const [scene, setScene] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCustomImport, setIsCustomImport] = useState(false);
  const [defaultSnapshot, setDefaultSnapshot] = useState<WrappedData | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const wheelLock = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const detectAndLoad = useCallback(async () => {
    setLoading(true);

    // 0. Zero-upload Auto-Launch from WindowsWrapped-Scanner.exe (#wrapped=<gzip-b64>)
    if (window.location.hash.startsWith('#wrapped=')) {
      const decoded = await decodeWrappedFromHash(window.location.hash);
      if (decoded.ok && decoded.data) {
        setData(decoded.data);
        setIsCustomImport(true);
        setMode('imported');
        setScene(0);
        // Clean hash from address bar without reload
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        // Still attempt loading default snapshot in background for "Back to Shahid's"
        fetch('/wrapped_2026.json')
          .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
          .then((snap) => { if (snap) setDefaultSnapshot(snap); })
          .catch(() => {});
        setLoading(false);
        return;
      }
    }

    // 1. Mode B (Local): live FastAPI backend
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1600);
      const res = await fetch('/api/wrapped', { signal: controller.signal });
      clearTimeout(timeout);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json: WrappedData = await res.json();
        setData(json);
        setDefaultSnapshot(json);
        setIsCustomImport(false);
        setMode('local');
        setLoading(false);
        return;
      }
    } catch {
      // Not running local FastAPI backend — fall through to static snapshot
    }

    // 2. Mode A (Vercel / Static): load Shahid's real sanitized snapshot directly
    try {
      const res = await fetch('/wrapped_2026.json');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json: WrappedData = await res.json();
        setData(json);
        setDefaultSnapshot(json);
        setIsCustomImport(false);
        setMode('imported');
        setLoading(false);
        return;
      }
    } catch {
      // No static snapshot present — fall back to online landing
    }

    setData(DEMO_WRAPPED_DATA);
    setMode('online_landing');
    setLoading(false);
  }, []);

  useEffect(() => {
    detectAndLoad();
  }, [detectAndLoad]);

  const handleRefresh = useCallback(async () => {
    if (mode !== 'local') {
      setImportOpen(true);
      return;
    }
    setRefreshing(true);
    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: WrappedData = await res.json();
      setData(json);
    } catch (e) {
      console.error('Refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [mode]);

  const handleImported = useCallback((imported: WrappedData) => {
    setData(imported);
    setIsCustomImport(true);
    setMode('imported');
    setImportOpen(false);
    setScene(1); // Launch directly into Total Screen Time reveal!
  }, []);

  const handleExploreDemo = useCallback(() => {
    setData(DEMO_WRAPPED_DATA);
    setIsCustomImport(false);
    setMode('demo');
    setScene(1);
  }, []);

  const handleExitDemoOrImported = useCallback(() => {
    if (defaultSnapshot) {
      setData(defaultSnapshot);
      setIsCustomImport(false);
      setMode('imported');
      setAutoPlay(false);
      setScene(0);
      return;
    }
    setData(DEMO_WRAPPED_DATA);
    setIsCustomImport(false);
    setMode('online_landing');
    setAutoPlay(false);
    setScene(0);
  }, [defaultSnapshot]);

  const next = useCallback(() => setScene((s) => Math.min(TOTAL_SCENES - 1, s + 1)), []);
  const prev = useCallback(() => setScene((s) => Math.max(0, s - 1)), []);

  // Auto-play timer
  useEffect(() => {
    if (!autoPlay || dashboardOpen || scene >= TOTAL_SCENES - 1) return;
    const t = setTimeout(() => setScene((s) => s + 1), AUTO_PLAY_MS);
    return () => clearTimeout(t);
  }, [autoPlay, scene, dashboardOpen]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dashboardOpen) {
        if (e.key === 'Escape') setDashboardOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        prev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((p) => !p);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, dashboardOpen]);

  // Wheel storytelling navigation
  const onWheel = (e: React.WheelEvent) => {
    if (dashboardOpen || wheelLock.current) return;
    if (Math.abs(e.deltaY) < 35) return;
    wheelLock.current = true;
    if (e.deltaY > 0) next();
    else prev();
    setTimeout(() => {
      wheelLock.current = false;
    }, 550);
  };

  // Touch swipe navigation
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || dashboardOpen) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 55) {
      if (dx < 0) next();
      else prev();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Optional gentle ambient Web Audio pad (only created on explicit user click)
  const toggleSound = () => {
    if (!soundOn) {
      try {
        if (!audioCtxRef.current) {
          const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const gain = ctx.createGain();
          gain.gain.value = 0.035;
          gain.connect(ctx.destination);
          // Warm low ambient chord (C3 + G3 + D4)
          [130.81, 196.0, 293.66].forEach((freq) => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;
            osc.connect(gain);
            osc.start();
          });
          audioCtxRef.current = ctx;
          gainRef.current = gain;
        } else {
          audioCtxRef.current.resume();
        }
        setSoundOn(true);
      } catch {
        setSoundOn(false);
      }
    } else {
      audioCtxRef.current?.suspend();
      setSoundOn(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="w-screen h-screen bg-[#08090D] flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-[#00E5FF] animate-spin mb-4" />
        <p className="font-display text-sm tracking-widest uppercase text-white/60">
          Launching Windows Wrapped 2026...
        </p>
      </div>
    );
  }

  const cov = data.meta.data_coverage;

  const onlineActions =
    mode === 'online_landing' ? (
      <>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white text-[#08090D] font-display font-bold text-sm md:text-base shadow-2xl shadow-[#0078FF]/25 hover:bg-[#00E5FF] transition-colors"
          >
            <Upload size={18} />
            Import My Data
          </button>
          <a
            href={SCANNER_RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0078FF] hover:bg-[#0078FF]/90 text-white font-display font-semibold text-sm md:text-base transition-colors"
          >
            <Download size={17} />
            Download Scanner
          </a>
        </div>
        <button
          onClick={handleExploreDemo}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white/90 transition"
        >
          <Sparkles size={13} className="text-[#C6FF00]" />
          Explore Demo
        </button>
      </>
    ) : undefined;

  const renderScene = () => {
    switch (scene) {
      case 0:
        return (
          <SceneIntro
            key="s0"
            data={data}
            onStart={() => (mode === 'online_landing' ? setImportOpen(true) : next())}
            onlineActions={onlineActions}
          />
        );
      case 1:
        return <SceneScreenTime key="s1" data={data} />;
      case 2:
        return <SceneTopApp key="s2" data={data} />;
      case 3:
        return <SceneTopApps key="s3" data={data} />;
      case 4:
        return <SceneMonths key="s4" data={data} />;
      case 5:
        return <SceneRoutine key="s5" data={data} />;
      case 6:
        return <SceneDevEra key="s6" data={data} />;
      case 7:
        return <SceneBalance key="s7" data={data} />;
      case 8:
        return <SceneHeatmap key="s8" data={data} />;
      case 9:
        return <SceneStruggles key="s9" data={data} />;
      case 10:
        return <ScenePersonality key="s10" data={data} />;
      case 11:
        return <SceneRoast key="s11" data={data} />;
      case 12:
        return <SceneSummaryCard key="s12" data={data} />;
      default:
        return (
          <SceneEnding
            key="s13"
            data={data}
            onReplay={() => setScene(0)}
            onOpenDashboard={() => setDashboardOpen(true)}
            onRefresh={handleRefresh}
            onJumpSummary={() => setScene(12)}
            onCreateOwn={() => setImportOpen(true)}
            refreshing={refreshing}
          />
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative w-screen h-screen overflow-hidden bg-[#08090D] select-none"
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Top segmented progress bar */}
        {mode !== 'online_landing' && (
          <div className="fixed top-0 left-0 right-0 z-30 px-4 pt-3.5 flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SCENES }).map((_, i) => (
              <button
                key={i}
                aria-label={`Go to scene ${i + 1}`}
                onClick={() => setScene(i)}
                className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden group transition-all hover:h-1.5"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: i <= scene ? '100%' : '0%',
                    background: i === scene ? '#00E5FF' : 'rgba(255,255,255,0.75)',
                  }}
                />
              </button>
            ))}
          </div>
        )}

        {/* Top control bar */}
        <header className="fixed top-6 left-0 right-0 z-30 px-5 flex items-center justify-between pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            {mode === 'demo' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6FF00]/15 border border-[#C6FF00]/40 text-[11px] font-bold tracking-wider uppercase text-[#C6FF00]">
                Demo Mode
              </span>
            )}
            {mode !== 'online_landing' && (
              <button
                onClick={() => setDashboardOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-[11px] font-medium text-white/80 hover:text-white hover:border-[#00E5FF]/50 transition"
              >
                <Database size={12} className="text-[#00E5FF]" />
                <span>Coverage: {cov.coverage_percent}%</span>
                <span className="hidden sm:inline text-white/45">
                  ({cov.covered_days}/{cov.days_elapsed_2026}d)
                </span>
              </button>
            )}
            {(mode === 'demo' || isCustomImport) && (
              <button
                onClick={handleExitDemoOrImported}
                title="Back to default Wrapped"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-[11px] text-white/75 hover:text-white transition"
              >
                <LogOut size={12} />
                <span className="hidden sm:inline">
                  {defaultSnapshot ? `Back to ${defaultSnapshot.meta.user_display_name}'s` : mode === 'demo' ? 'Exit Demo' : 'Import New'}
                </span>
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {mode !== 'online_landing' && (
              <button
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-[11px] font-medium text-white transition"
              >
                <UserPlus size={12} className="text-[#00E5FF]" />
                <span className="hidden sm:inline">Create Your Own</span>
              </button>
            )}
            {mode !== 'online_landing' && (
              <>
                <button
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-label={autoPlay ? 'Pause autoplay' : 'Start autoplay'}
                  className="p-2 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-white/80 hover:text-white transition"
                >
                  {autoPlay ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                  onClick={() => setDashboardOpen(true)}
                  aria-label="Open dashboard"
                  className="p-2 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-white/80 hover:text-white transition"
                >
                  <LayoutDashboard size={14} />
                </button>
              </>
            )}
            <button
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute ambient audio' : 'Enable ambient audio'}
              className="p-2 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-white/80 hover:text-white transition"
            >
              {soundOn ? <Volume2 size={14} className="text-[#00E5FF]" /> : <VolumeX size={14} />}
            </button>
            <button
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="p-2 rounded-full bg-[#08090D]/55 backdrop-blur-md border border-white/12 text-white/80 hover:text-white transition"
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </header>

        {/* Active scene */}
        <AnimatePresence mode="wait">{renderScene()}</AnimatePresence>

        {/* Bottom navigation bar */}
        {mode !== 'online_landing' && (
          <footer className="fixed bottom-5 left-0 right-0 z-30 px-6 flex items-center justify-between pointer-events-none">
            <div className="text-[11px] font-medium text-white/45 tracking-wider uppercase tabular-nums">
              {String(scene + 1).padStart(2, '0')} / {TOTAL_SCENES}
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={prev}
                disabled={scene === 0}
                aria-label="Previous scene"
                className="p-2.5 rounded-full bg-[#08090D]/60 backdrop-blur-md border border-white/15 text-white disabled:opacity-25 hover:bg-white/15 transition"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={next}
                disabled={scene === TOTAL_SCENES - 1}
                aria-label="Next scene"
                className="p-2.5 rounded-full bg-white text-[#08090D] disabled:opacity-25 hover:bg-[#00E5FF] transition"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </footer>
        )}

        {/* Dashboard & Transparency Modal */}
        <DashboardModal
          open={dashboardOpen}
          onClose={() => setDashboardOpen(false)}
          data={data}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          isLocalMode={mode === 'local'}
        />

        {/* Drag-and-Drop JSON Import Modal */}
        <ImportModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={handleImported}
          onExploreDemo={handleExploreDemo}
        />
      </div>
    </MotionConfig>
  );
}

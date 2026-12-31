import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Flame,
  Power,
  Zap,
  ShieldAlert,
  Check,
  UserPlus,
} from 'lucide-react';
import type { WrappedData } from '../types';
import { SceneShell, ProvenanceBadge } from './SceneShell';
import { AppBadge } from './AppBadge';

/* SCENE 08 — PRODUCTIVITY VS ENTERTAINMENT */
export const SceneBalance: React.FC<{ data: WrappedData }> = ({ data }) => {
  const pve = data.productivity_vs_entertainment;
  const rows = [
    { label: 'Browsing', ...pve.browsing, color: '#0078FF' },
    { label: 'Entertainment & Gaming', ...pve.entertainment_gaming, color: '#FF4D6D' },
    { label: 'Productivity & Dev', ...pve.productivity_dev, color: '#C6FF00' },
    { label: 'Communication', ...pve.communication, color: '#00E5FF' },
    { label: 'Utilities & Other', ...pve.other_utilities, color: '#8B5CF6' },
  ].filter((r) => r.seconds > 0);

  return (
    <SceneShell
      gradient="radial-gradient(circle at 30% 70%, #1c1038 0%, #08090D 60%, #0a1e18 100%)"
      accentA="#C6FF00"
      accentB="#8B5CF6"
    >
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="text-xs uppercase tracking-[0.28em] text-[#C6FF00] font-semibold">
              Category Balance
            </span>
            <ProvenanceBadge type="Recorded" />
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
            Productivity vs Entertainment
          </h2>
          <p className="text-white/55 text-sm mt-2">
            Measured across {data.primary.foreground_focus.total.display_hm} of UserAssist foreground focus.
          </p>
        </div>

        {/* Stacked proportional bar */}
        <div className="h-7 rounded-full overflow-hidden flex bg-white/10 p-1 gap-1 mb-8">
          {rows.map((r) => (
            <motion.div
              key={r.label}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(r.percentage, 1)}%` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{ background: r.color }}
              title={`${r.label}: ${r.percentage}%`}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {rows.map((r) => (
            <div key={r.label} className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.color }} />
                <span className="text-xs text-white/65 font-medium">{r.label}</span>
              </div>
              <div className="font-display text-2xl font-bold tabular-nums">{r.percentage}%</div>
              <div className="text-xs text-white/50 mt-0.5 tabular-nums">{r.duration.display_hm}</div>
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

/* SCENE 09 — 2026 ACTIVITY HEATMAP */
export const SceneHeatmap: React.FC<{ data: WrappedData }> = ({ data }) => {
  const days = data.heatmap;
  const maxH = Math.max(...days.map((d) => d.hours ?? 0), 1);

  const cellColor = (status: string, hours: number | null) => {
    if (status === 'future') return 'rgba(255,255,255,0.03)';
    if (status === 'missing' || hours === null) return 'rgba(255,255,255,0.08)';
    const ratio = Math.min(1, hours / Math.max(12, maxH * 0.85));
    if (ratio < 0.25) return '#0b4a6f';
    if (ratio < 0.5) return '#0078FF';
    if (ratio < 0.75) return '#00E5FF';
    return '#C6FF00';
  };

  return (
    <SceneShell
      gradient="radial-gradient(circle at 50% 20%, #0b2430 0%, #08090D 62%, #080c12 100%)"
      accentA="#00E5FF"
      accentB="#0078FF"
    >
      <div className="w-full max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs uppercase tracking-[0.28em] text-[#00E5FF] font-semibold">
                365-Day Calendar
              </span>
              <ProvenanceBadge
                type="Reconstructed"
                note="Exact daily for Dec 21–29; weekly distributed Mar 16–Dec 20; hatched/gray = missing"
              />
            </div>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
              Your 2026 Activity Heatmap
            </h2>
          </div>
          <div className="text-xs text-white/55">
            {data.meta.data_coverage.covered_days} covered days · Missing days shown separately
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 md:p-7 overflow-x-auto">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[680px]">
            {days.map((d) => (
              <div
                key={d.date}
                title={
                  d.status === 'missing'
                    ? `${d.date}: Missing data`
                    : d.status === 'future'
                    ? `${d.date}: Future`
                    : `${d.date}: ${d.hours}h (${d.status})`
                }
                className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 ${
                  d.status === 'missing' ? 'border border-dashed border-white/15' : ''
                }`}
                style={{ backgroundColor: cellColor(d.status, d.hours) }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-white/10 text-[11px] text-white/55">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-[2px] border border-dashed border-white/25 bg-white/10" />
              <span>Missing Data (Jan–Mar / Excluded Anomaly Weeks)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>Low</span>
              <span className="w-3 h-3 rounded-[2px] bg-[#0b4a6f]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#0078FF]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#00E5FF]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#C6FF00]" />
              <span>High</span>
            </div>
          </div>
        </div>
      </div>
    </SceneShell>
  );
};

/* SCENE 10 — WINDOWS STRUGGLES */
export const SceneStruggles: React.FC<{ data: WrappedData }> = ({ data }) => {
  const ws = data.windows_struggles;
  const stats = [
    { icon: ShieldAlert, label: 'App Crashes', value: ws.app_crashes, sub: 'Since Oct 1, 2026', color: '#FF4D6D' },
    { icon: AlertTriangle, label: 'App Hangs', value: ws.app_hangs, sub: 'Since Oct 1, 2026', color: '#F59E0B' },
    { icon: Power, label: 'Profile Logons', value: ws.profile_logons_since_jun, sub: 'Since Jun 5 OS install', color: '#00E5FF' },
    { icon: Zap, label: 'Battery Cycles Added', value: `+${ws.battery_cycles_added}`, sub: `${ws.battery_cycle_start} → ${ws.battery_cycle_end}`, color: '#C6FF00' },
  ];

  return (
    <SceneShell
      gradient="radial-gradient(circle at 75% 80%, #3b0d1f 0%, #08090D 60%, #10152B 100%)"
      accentA="#FF4D6D"
      accentB="#0078FF"
    >
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs uppercase tracking-[0.28em] text-[#FF4D6D] font-semibold">
            Windows Struggles
          </span>
          <ProvenanceBadge type="Recorded" />
        </div>
        <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight mb-2">
          Survived to tell the tale.
        </h2>
        <p className="text-white/60 text-sm md:text-base mb-8">
          Longest recorded uptime: <strong className="text-white">{ws.longest_uptime.display_hm}</strong> ·{' '}
          Sleep/Wake events (System log): {ws.sleep_events} / {ws.wake_events}.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="glass-panel rounded-2xl p-4 md:p-5">
                <Icon size={18} style={{ color: s.color }} />
                <div className="font-display text-3xl md:text-4xl font-bold mt-3 tabular-nums">
                  {s.value}
                </div>
                <div className="text-xs text-white/75 font-medium mt-1">{s.label}</div>
                <div className="text-[11px] text-white/45 mt-0.5">{s.sub}</div>
              </div>
            );
          })}
        </div>

        {ws.top_crashing_apps.length > 0 && (
          <div className="glass-panel rounded-2xl p-5">
            <div className="text-xs uppercase tracking-wider text-white/50 mb-3">
              Most Frequent Crashers (Application Event ID 1000)
            </div>
            <div className="flex flex-wrap gap-2">
              {ws.top_crashing_apps.slice(0, 6).map((c) => (
                <span
                  key={c.app}
                  className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs tabular-nums"
                >
                  {c.app} <span className="text-[#FF4D6D] font-semibold">×{c.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </SceneShell>
  );
};

/* SCENE 11 — DIGITAL PERSONALITY */
export const ScenePersonality: React.FC<{ data: WrappedData }> = ({ data }) => {
  const p = data.personality;
  return (
    <SceneShell
      gradient="radial-gradient(circle at 50% 45%, #2b1457 0%, #08090D 62%, #071929 100%)"
      accentA="#8B5CF6"
      accentB="#00E5FF"
    >
      <div className="flex flex-col items-center text-center max-w-3xl">
        <div className="inline-flex items-center gap-2 mb-5">
          <Sparkles size={16} className="text-[#C6FF00]" />
          <span className="text-xs uppercase tracking-[0.28em] text-white/65 font-semibold">
            Your Digital Personality
          </span>
          <ProvenanceBadge type="Estimated" />
        </div>

        <motion.h2
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight bg-gradient-to-r from-[#00E5FF] via-white to-[#C6FF00] bg-clip-text text-transparent"
        >
          {p.title}
        </motion.h2>

        <p className="text-lg md:text-xl text-white/80 mt-6 max-w-2xl leading-relaxed">
          {p.description}
        </p>

        <div className="glass-panel rounded-2xl px-5 py-4 mt-8 max-w-xl text-xs text-white/60">
          <strong className="text-white/85">Transparent Rule: </strong>
          {p.rule}
        </div>
      </div>
    </SceneShell>
  );
};

/* SCENE 12 — THE ROAST */
export const SceneRoast: React.FC<{ data: WrappedData }> = ({ data }) => {
  return (
    <SceneShell
      gradient="radial-gradient(circle at 20% 80%, #3b1708 0%, #08090D 60%, #1a091f 100%)"
      accentA="#FF5500"
      accentB="#FF4D6D"
    >
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-2 mb-3">
          <Flame size={16} className="text-[#FF7849]" />
          <span className="text-xs uppercase tracking-[0.28em] text-[#FF7849] font-semibold">
            The Roast (Fact-Checked)
          </span>
        </div>
        <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight mb-7">
          Nothing personal, {data.meta.user_display_name}.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.roasts.map((r, i) => (
            <motion.div
              key={r.headline}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-panel rounded-2xl p-5 border border-white/10"
            >
              <div className="font-display text-lg md:text-xl font-bold text-white leading-snug">
                &ldquo;{r.headline}&rdquo;
              </div>
              <div className="text-xs text-white/55 mt-2.5 leading-relaxed">{r.evidence}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

/* SCENE 13 — FINAL SUMMARY CARD (PNG EXPORT) */
export const SceneSummaryCard: React.FC<{ data: WrappedData }> = ({ data }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const cov = data.meta.data_coverage;

  const handleExport = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2.5, cacheBust: true });
      const link = document.createElement('a');
      link.download = `Shahid-Windows-Wrapped-2026.png`;
      link.href = dataUrl;
      link.click();
      setExported(true);
      setTimeout(() => setExported(false), 3000);
    } catch (err) {
      console.error('Export failed', err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <SceneShell
      gradient="radial-gradient(circle at 50% 50%, #0e1e4a 0%, #08090D 68%, #050608 100%)"
      accentA="#0078FF"
      accentB="#8B5CF6"
    >
      <div className="flex flex-col items-center">
        {/* Exportable Summary Card */}
        <div
          ref={cardRef}
          className="w-full max-w-[460px] rounded-[2rem] p-7 border border-white/20 shadow-2xl relative overflow-hidden"
          style={{
            background:
              'linear-gradient(155deg, #0d1533 0%, #090c17 48%, #1d0e38 100%)',
          }}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-[#00E5FF] font-semibold">
                Windows Wrapped 2026
              </div>
              <div className="font-display text-2xl font-bold mt-0.5">
                {data.meta.user_display_name}&apos;s Year
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#00E5FF]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#8B5CF6]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#0078FF]" />
              <span className="w-3 h-3 rounded-[2px] bg-[#C6FF00]" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-5">
            <div className="text-[11px] uppercase tracking-wider text-white/55">Total Screen-On Time</div>
            <div className="font-display text-4xl font-bold tracking-tight text-white tabular-nums mt-1">
              {data.primary.screen_time.total.display_hm}
            </div>
            <div className="text-xs text-[#C6FF00] mt-1">
              {data.primary.screen_time.total.days} days awake · {data.primary.screen_time.avg_daily.display_hm}/day avg
            </div>
          </div>

          <div className="mb-5">
            <div className="text-[10px] uppercase tracking-wider text-white/50 mb-2">
              Top 5 Foreground Apps (Focus Snapshot)
            </div>
            <div className="space-y-1.5">
              {data.primary.top_10_apps.slice(0, 5).map((a) => (
                <div key={a.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-white/40 text-xs w-4 tabular-nums">{a.rank}</span>
                    <AppBadge name={a.name} category={a.category} size="sm" />
                    <span className="truncate font-medium">{a.name}</span>
                  </div>
                  <span className="text-xs text-white/75 tabular-nums ml-2 shrink-0">
                    {a.duration.display_hm}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs mb-5">
            <div className="rounded-xl bg-white/[0.05] p-3">
              <div className="text-white/45">Busiest Month</div>
              <div className="font-display font-bold text-sm mt-0.5">
                {data.primary.most_active_month?.name || 'N/A'}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.05] p-3">
              <div className="text-white/45">Peak Hour</div>
              <div className="font-display font-bold text-sm mt-0.5">
                {data.primary.peak_hour || 'N/A'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10 text-[10px] text-white/55">
            <span className="font-medium text-[#00E5FF]">{data.personality.title}</span>
            <span>
              {cov.earliest_screen_on?.slice(0, 10)} → {cov.latest_screen_on?.slice(0, 10)}
            </span>
          </div>
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="mt-6 inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white text-[#08090D] font-display font-bold text-sm hover:bg-[#00E5FF] transition disabled:opacity-60"
        >
          {exported ? <Check size={17} /> : <Download size={17} />}
          {exported ? 'Saved PNG!' : exporting ? 'Rendering...' : 'Export High-Res PNG'}
        </button>
      </div>
    </SceneShell>
  );
};

/* SCENE 14 — ENDING */
export const SceneEnding: React.FC<{
  data: WrappedData;
  onReplay: () => void;
  onOpenDashboard: () => void;
  onRefresh: () => void;
  onJumpSummary: () => void;
  onCreateOwn?: () => void;
  refreshing: boolean;
}> = ({ data, onReplay, onOpenDashboard, onRefresh, onJumpSummary, onCreateOwn, refreshing }) => {
  return (
    <SceneShell
      gradient="radial-gradient(circle at 50% 45%, #111c44 0%, #08090D 62%, #050608 100%)"
      accentA="#0078FF"
      accentB="#00E5FF"
    >
      <div className="flex flex-col items-center text-center max-w-2xl">
        <p className="text-xs uppercase tracking-[0.32em] text-[#00E5FF] font-semibold mb-4">
          Windows Wrapped 2026
        </p>
        <h2 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight">
          That&apos;s a wrap, {data.meta.user_display_name}.
        </h2>
        <p className="font-display text-2xl md:text-3xl text-white/65 mt-3">
          See you in 2027.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-10">
          <button
            onClick={onReplay}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#08090D] font-display font-bold text-sm hover:bg-[#00E5FF] transition"
          >
            <RotateCcw size={16} /> Replay
          </button>
          <button
            onClick={onOpenDashboard}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-medium text-sm transition"
          >
            <LayoutDashboard size={16} /> View Dashboard
          </button>
          <button
            onClick={onJumpSummary}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-medium text-sm transition"
          >
            <Download size={16} /> Export Card
          </button>
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0078FF] hover:bg-[#0078FF]/90 font-medium text-sm transition disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh Data'}
          </button>
          {onCreateOwn && (
            <button
              onClick={onCreateOwn}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C6FF00] text-[#08090D] hover:bg-[#C6FF00]/90 font-display font-bold text-sm transition"
            >
              <UserPlus size={16} /> Create Your Own Wrapped
            </button>
          )}
        </div>

        <p className="text-xs text-white/40 mt-10 max-w-md">
          Want complete per-app history for 2027? Run the optional local tracker in{' '}
          <code className="text-white/65">tracker/screen_tracker.py</code> whenever you choose.
        </p>
      </div>
    </SceneShell>
  );
};

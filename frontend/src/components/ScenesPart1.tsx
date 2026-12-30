import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
  Cpu,
  Code2,
  Moon,
  Sun,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import type { WrappedData } from '../types';
import { SceneShell, ProvenanceBadge } from './SceneShell';
import { AnimatedCounter } from './AnimatedCounter';
import { AppBadge } from './AppBadge';

/* SCENE 01 — INTRO */
export const SceneIntro: React.FC<{
  data: WrappedData;
  onStart: () => void;
  onlineActions?: React.ReactNode;
}> = ({ data, onStart, onlineActions }) => {
  const cov = data.meta.data_coverage;
  return (
    <SceneShell
      gradient="radial-gradient(circle at 20% 25%, #0f1b4d 0%, #08090D 58%, #050608 100%)"
      accentA="#0078FF"
      accentB="#8B5CF6"
    >
      <div className="flex flex-col items-center text-center">
        {/* Iconic 4-pane Windows 11 inspired geometric mark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7, rotate: -12 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-2 gap-2 mb-10"
        >
          <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#00E5FF] to-[#0078FF] shadow-lg shadow-[#0078FF]/40" />
          <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#8B5CF6] to-[#0078FF] shadow-lg shadow-[#8B5CF6]/30" />
          <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#0078FF] to-[#1D4ED8]" />
          <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#C6FF00] to-[#00E5FF] shadow-lg shadow-[#00E5FF]/30" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-xs md:text-sm uppercase tracking-[0.35em] text-[#00E5FF] font-semibold mb-4"
        >
          Windows Wrapped · 2026
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-[1.02]"
        >
          {onlineActions ? 'Your Year, Rewound.' : `Hey ${data.meta.user_display_name}.`}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          className="font-display text-2xl sm:text-3xl md:text-4xl font-medium text-white/75 mt-3"
        >
          Your PC remembers.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="text-base md:text-lg text-white/50 mt-4 max-w-md"
        >
          {onlineActions
            ? 'Scan your Windows 11 laptop privately, import the JSON report in your browser, or explore a fictional demo.'
            : `Let's rewind 2026 — powered strictly by real records from your ${data.meta.hardware.model || 'Windows 11 laptop'}.`}
        </motion.p>

        {onlineActions ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05 }}
            className="mt-9 flex flex-col items-center gap-3"
          >
            {onlineActions}
          </motion.div>
        ) : (
          <motion.button
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.15 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={onStart}
            className="mt-10 inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-[#08090D] font-display font-bold text-base md:text-lg shadow-2xl shadow-[#0078FF]/25 hover:bg-[#00E5FF] transition-colors"
          >
            Begin Rewind
            <ArrowRight size={20} />
          </motion.button>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.35 }}
          className="mt-8 text-xs text-white/40 flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
        >
          {onlineActions ? (
            <>
              <span>100% browser-local processing</span>
              <span>·</span>
              <span>Zero uploads</span>
            </>
          ) : (
            <>
              <span>Coverage: {cov.covered_days} of {cov.days_elapsed_2026} days ({cov.coverage_percent}%)</span>
              <span>·</span>
              <span>Use Arrow Keys or Space</span>
            </>
          )}
        </motion.div>
      </div>
    </SceneShell>
  );
};

/* SCENE 02 — TOTAL SCREEN TIME */
export const SceneScreenTime: React.FC<{ data: WrappedData }> = ({ data }) => {
  const st = data.primary.screen_time;
  const cov = data.meta.data_coverage;
  const funLine =
    st.total.days >= 60
      ? `That's ${st.total.days} full days awake — your EliteBook worked longer shifts than most startups.`
      : `That's ${st.total.days} full days of awake screen time across ${cov.covered_days} covered days.`;

  return (
    <SceneShell
      gradient="radial-gradient(circle at 80% 20%, #06283d 0%, #08090D 58%, #0a0614 100%)"
      accentA="#00E5FF"
      accentB="#0078FF"
    >
      <div className="flex flex-col items-center text-center max-w-4xl">
        <div className="flex items-center gap-2 mb-5">
          <Clock size={16} className="text-[#00E5FF]" />
          <span className="text-xs uppercase tracking-[0.28em] text-white/60 font-semibold">
            Total Recorded Screen-On Time
          </span>
          <ProvenanceBadge type="Recorded" note={st.note} />
        </div>

        <div className="flex flex-wrap items-baseline justify-center gap-x-4 gap-y-2 leading-none">
          <span className="font-display text-7xl sm:text-8xl md:text-[108px] font-bold tracking-tighter bg-gradient-to-b from-white via-white to-[#00E5FF] bg-clip-text text-transparent">
            <AnimatedCounter value={st.total.hours_total} duration={1600} />
          </span>
          <span className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-white/60">
            hrs
          </span>
          <span className="font-display text-6xl sm:text-7xl md:text-[88px] font-bold tracking-tighter text-[#00E5FF]">
            <AnimatedCounter value={st.total.minutes_rem} duration={1600} />
          </span>
          <span className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-white/60">
            min
          </span>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="text-lg md:text-2xl font-display font-medium text-white/85 mt-6 max-w-2xl"
        >
          {funLine}
        </motion.p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full mt-10">
          {[
            { label: 'In Days', val: `${st.total.days}d ${st.total.hours_in_day}h`, sub: 'Excludes sleep & off' },
            { label: 'Avg / Day', val: st.avg_daily.display_hm, sub: `${cov.covered_days} covered days` },
            { label: 'Plugged In (AC)', val: st.ac.display_hm, sub: 'Desk mode' },
            { label: 'On Battery (DC)', val: st.dc.display_hm, sub: 'Unplugged' },
          ].map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 + idx * 0.08 }}
              className="glass-panel rounded-2xl p-4 md:p-5 text-left"
            >
              <div className="text-[11px] uppercase tracking-wider text-white/50">{item.label}</div>
              <div className="font-display text-xl md:text-2xl font-bold mt-1 tabular-nums">{item.val}</div>
              <div className="text-xs text-white/45 mt-1">{item.sub}</div>
            </motion.div>
          ))}
        </div>

        <p className="text-xs text-white/40 mt-6 max-w-xl">
          Source: Windows Battery Report XML ({cov.earliest_screen_on?.slice(0, 10)} →{' '}
          {cov.latest_screen_on?.slice(0, 10)}). Excludes sleep, standby, shutdowns, and{' '}
          {st.anomalies_excluded_count ?? 0} corrupted rollup weeks.
        </p>
      </div>
    </SceneShell>
  );
};

/* SCENE 03 — MOST USED APP */
export const SceneTopApp: React.FC<{ data: WrappedData }> = ({ data }) => {
  const app = data.primary.top_app;
  if (!app) {
    return (
      <SceneShell gradient="#08090D" accentA="#0078FF" accentB="#8B5CF6">
        <p className="text-white/60">No foreground application focus data recovered.</p>
      </SceneShell>
    );
  }

  return (
    <SceneShell
      gradient="radial-gradient(circle at 50% 40%, #2a0d0f 0%, #08090D 62%, #07050a 100%)"
      accentA="#FF5500"
      accentB="#8B5CF6"
    >
      <div className="flex flex-col items-center text-center max-w-3xl">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-xs uppercase tracking-[0.28em] text-white/60 font-semibold">
            Your #1 Foreground Application
          </span>
          <ProvenanceBadge
            type="Recorded"
            note="Windows Explorer UserAssist foreground focus snapshot (rolling counter)"
          />
        </div>

        <motion.div
          initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="mb-7 relative"
        >
          <div className="absolute -inset-4 rounded-[2rem] bg-[#FF5500]/25 blur-2xl" />
          <div className="relative">
            <AppBadge name={app.name} category={app.category} size="lg" />
          </div>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight"
        >
          {app.name}
        </motion.h2>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-6"
        >
          <div className="text-center">
            <div className="font-display text-4xl md:text-5xl font-bold text-[#FF7849] tabular-nums">
              {app.duration.display_hm}
            </div>
            <div className="text-xs uppercase tracking-wider text-white/50 mt-1">Measured Focus</div>
          </div>
          <div className="h-10 w-px bg-white/15 hidden sm:block" />
          <div className="text-center">
            <div className="font-display text-4xl md:text-5xl font-bold text-white tabular-nums">
              <AnimatedCounter value={app.percentage} decimals={1} suffix="%" />
            </div>
            <div className="text-xs uppercase tracking-wider text-white/50 mt-1">Share of Focus Snapshot</div>
          </div>
          <div className="h-10 w-px bg-white/15 hidden sm:block" />
          <div className="text-center">
            <div className="font-display text-4xl md:text-5xl font-bold text-[#00E5FF] tabular-nums">
              {app.focus_count}
            </div>
            <div className="text-xs uppercase tracking-wider text-white/50 mt-1">Focus Switches</div>
          </div>
        </motion.div>

        <p className="text-xs text-white/45 mt-8 max-w-lg">
          Ranked strictly by Windows UserAssist foreground focus time ({data.primary.foreground_focus.total.display_hm}{' '}
          total rolling snapshot across {data.primary.foreground_focus.app_count} apps) — never by launch count.
          Not extrapolated to the full year.
        </p>
      </div>
    </SceneShell>
  );
};

/* SCENE 04 — TOP APPLICATIONS LEADERBOARD */
export const SceneTopApps: React.FC<{ data: WrappedData }> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);
  const list = expanded ? data.primary.all_apps : data.primary.top_10_apps;
  const maxPct = Math.max(...data.primary.top_10_apps.map((a) => a.percentage), 1);

  return (
    <SceneShell
      gradient="radial-gradient(circle at 15% 80%, #101d42 0%, #08090D 60%, #0d0a1a 100%)"
      accentA="#0078FF"
      accentB="#00E5FF"
    >
      <div className="w-full max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs uppercase tracking-[0.28em] text-[#00E5FF] font-semibold">
                App Leaderboard
              </span>
              <ProvenanceBadge type="Recorded" />
            </div>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
              Your Top Applications
            </h2>
          </div>
          <div className="text-right text-xs text-white/55">
            <div>Total Snapshot: {data.primary.foreground_focus.total.display_hm}</div>
            <div>Rolling UserAssist Focus Time</div>
          </div>
        </div>

        <div className={`space-y-2.5 ${expanded ? 'max-h-[52vh] overflow-y-auto pr-2' : ''}`}>
          <AnimatePresence initial={false}>
            {list.map((app, i) => (
              <motion.div
                key={app.name}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.045, 0.45) }}
                className="flex items-center gap-3 md:gap-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.06] px-3.5 py-2.5 transition"
              >
                <span className="w-6 text-center font-display font-bold text-sm text-white/45 tabular-nums">
                  {app.rank}
                </span>
                <AppBadge name={app.name} category={app.category} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-sm md:text-base truncate">{app.name}</span>
                    <span className="text-xs md:text-sm font-display font-semibold tabular-nums text-white shrink-0">
                      {app.duration.display_hm}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(2, (app.percentage / maxPct) * 100)}%` }}
                        transition={{ duration: 0.7, delay: Math.min(i * 0.045, 0.4) }}
                        className="h-full rounded-full bg-gradient-to-r from-[#0078FF] via-[#00E5FF] to-[#8B5CF6]"
                      />
                    </div>
                    <span className="text-[11px] text-white/50 w-12 text-right tabular-nums">
                      {app.percentage}%
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {data.primary.all_apps.length > 10 && (
          <div className="mt-4 flex justify-center">
            <button
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/18 text-xs font-medium transition"
            >
              {expanded ? (
                <>
                  Show Top 10 <ChevronUp size={14} />
                </>
              ) : (
                <>
                  View All {data.primary.all_apps.length} Applications <ChevronDown size={14} />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </SceneShell>
  );
};

/* SCENE 05 — YOUR YEAR IN MONTHS */
export const SceneMonths: React.FC<{ data: WrappedData }> = ({ data }) => {
  const busiest = data.primary.most_active_month;
  return (
    <SceneShell
      gradient="radial-gradient(circle at 80% 75%, #1f1147 0%, #08090D 60%, #060914 100%)"
      accentA="#8B5CF6"
      accentB="#0078FF"
    >
      <div className="w-full max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs uppercase tracking-[0.28em] text-[#c4b5fd] font-semibold">
                Monthly Screen-On Time
              </span>
              <ProvenanceBadge
                type="Reconstructed"
                note="Derived from Windows Battery Report weekly summaries (exact daily for Dec 21–29)"
              />
            </div>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
              {busiest ? `${busiest.name} hit hardest.` : 'Your Year in Months'}
            </h2>
            {busiest && (
              <p className="text-white/60 text-sm md:text-base mt-2">
                {busiest.name} led with <strong className="text-white">{busiest.display_hm}</strong> across{' '}
                {busiest.covered_days} covered days. Jan–Feb have no battery-report history.
              </p>
            )}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-4 md:p-6 h-[320px] md:h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthly} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
              <XAxis
                dataKey="short"
                stroke="rgba(255,255,255,0.45)"
                tick={{ fill: 'rgba(255,255,255,0.65)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                stroke="rgba(255,255,255,0.35)"
                tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="h"
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                contentStyle={{
                  background: '#0d1226',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '14px',
                  color: '#fff',
                  fontSize: '13px',
                }}
                formatter={(val: number, _n: string, props: { payload?: { display_hm?: string; status?: string } }) => [
                  props.payload?.status === 'missing' ? 'No Data' : `${props.payload?.display_hm} (${val}h)`,
                  'Active Time',
                ]}
              />
              <Bar dataKey="hours" radius={[10, 10, 4, 4]}>
                {data.monthly.map((m) => (
                  <Cell
                    key={m.month}
                    fill={
                      m.status === 'missing'
                        ? 'rgba(255,255,255,0.06)'
                        : busiest && m.month === busiest.month
                        ? '#C6FF00'
                        : '#8B5CF6'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </SceneShell>
  );
};

/* SCENE 06 — DIGITAL ROUTINE (24-HOUR) */
export const SceneRoutine: React.FC<{ data: WrappedData }> = ({ data }) => {
  const rs = data.routine_summary;
  const isNight = rs.label === 'Night Owl';
  return (
    <SceneShell
      gradient="radial-gradient(circle at 25% 25%, #0a2a33 0%, #08090D 60%, #0f1224 100%)"
      accentA="#00E5FF"
      accentB="#C6FF00"
    >
      <div className="w-full max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              {isNight ? <Moon size={15} className="text-[#C6FF00]" /> : <Sun size={15} className="text-[#00E5FF]" />}
              <span className="text-xs uppercase tracking-[0.28em] text-[#00E5FF] font-semibold">
                Your 24-Hour Routine
              </span>
              <ProvenanceBadge type={rs.classification as 'Recorded' | 'Unavailable'} />
            </div>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
              You&apos;re a <span className="text-[#C6FF00]">{rs.label}</span>
            </h2>
            <p className="text-white/60 text-sm md:text-base mt-2 max-w-xl">{rs.reason}</p>
          </div>
          <div className="flex gap-3">
            <div className="glass-panel rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-white/50">Day (6a–6p)</div>
              <div className="font-display text-xl font-bold text-[#00E5FF] tabular-nums">{rs.daytime_pct}%</div>
            </div>
            <div className="glass-panel rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-white/50">Night (6p–6a)</div>
              <div className="font-display text-xl font-bold text-[#8B5CF6] tabular-nums">{rs.nighttime_pct}%</div>
            </div>
            <div className="glass-panel rounded-2xl px-4 py-3 text-center">
              <div className="text-xs text-white/50">Peak Hour</div>
              <div className="font-display text-xl font-bold text-[#C6FF00] tabular-nums">{rs.peak_hour_label}</div>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-4 md:p-6 h-[290px] md:h-[330px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.hourly_routine} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="routineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#0078FF" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="short"
                interval={1}
                tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="m"
              />
              <Tooltip
                contentStyle={{
                  background: '#0d1226',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '14px',
                  color: '#fff',
                  fontSize: '13px',
                }}
                formatter={(val: number) => [`${val} min`, 'Recent Active Time']}
              />
              <Area
                type="monotone"
                dataKey="active_minutes"
                stroke="#00E5FF"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#routineFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-white/40 mt-4 text-center">
          Based on timestamped Active entries in Windows Battery Report RecentUsage.
        </p>
      </div>
    </SceneShell>
  );
};

/* SCENE 07 — DEVELOPER ERA */
export const SceneDevEra: React.FC<{ data: WrappedData }> = ({ data }) => {
  const dev = data.developer_era;
  return (
    <SceneShell
      gradient="radial-gradient(circle at 75% 25%, #0b2447 0%, #08090D 62%, #05110f 100%)"
      accentA="#0078FF"
      accentB="#C6FF00"
    >
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center gap-10">
        <div className="flex-1 text-center md:text-left">
          <div className="inline-flex items-center gap-2 mb-4">
            <Code2 size={16} className="text-[#C6FF00]" />
            <span className="text-xs uppercase tracking-[0.28em] text-[#C6FF00] font-semibold">
              Developer Era
            </span>
            <ProvenanceBadge type="Recorded" />
          </div>
          <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight">
            {dev.total.display_hm}
          </h2>
          <p className="text-lg text-white/75 mt-2">
            measured in development-tool foreground focus ({dev.percentage}% of snapshot).
          </p>
          <p className="text-xs text-white/45 mt-4 leading-relaxed max-w-md">{dev.disclaimer}</p>
        </div>

        <div className="flex-1 w-full space-y-3">
          {dev.apps.length > 0 ? (
            dev.apps.slice(0, 6).map((a, idx) => (
              <motion.div
                key={a.name}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="glass-panel rounded-2xl p-3.5 flex items-center gap-3"
              >
                <AppBadge name={a.name} category={a.category} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{a.name}</div>
                  <div className="text-[11px] text-white/50">{a.focus_count} focus switches</div>
                </div>
                <div className="text-right font-display font-bold text-sm tabular-nums text-[#00E5FF]">
                  {a.duration.display_hm}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="glass-panel rounded-2xl p-6 text-sm text-white/60 flex items-center gap-3">
              <Cpu size={18} className="text-[#00E5FF]" />
              <span>No developer-tool foreground focus recorded in the current UserAssist snapshot.</span>
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};

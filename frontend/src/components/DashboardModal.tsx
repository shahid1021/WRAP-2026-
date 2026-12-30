import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCw, Database, HardDrive, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { WrappedData } from '../types';
import { ProvenanceBadge } from './SceneShell';

interface DashboardModalProps {
  open: boolean;
  onClose: () => void;
  data: WrappedData;
  onRefresh: () => void;
  refreshing: boolean;
  isLocalMode?: boolean;
}

export const DashboardModal: React.FC<DashboardModalProps> = ({
  open,
  onClose,
  data,
  onRefresh,
  refreshing,
  isLocalMode = true,
}) => {
  const cov = data.meta.data_coverage;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#08090D]/85 backdrop-blur-xl flex items-center justify-center p-4 md:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[88vh] overflow-y-auto glass-panel rounded-3xl p-6 md:p-8 text-white"
          >
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                  Dashboard & Data Transparency
                </h2>
                <p className="text-white/60 text-sm mt-1">
                  {data.meta.user_full_name} · {data.meta.hardware.model || 'Windows 11 PC'} ·{' '}
                  {data.meta.timezone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0078FF] hover:bg-[#0078FF]/90 text-sm font-medium transition disabled:opacity-60"
                >
                  <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                  {refreshing ? 'Refreshing...' : isLocalMode ? 'Refresh Data' : 'Import New JSON'}
                </button>
                <button
                  onClick={onClose}
                  aria-label="Close dashboard"
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* KPI overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                <div className="text-xs text-white/55 uppercase tracking-wider">Screen-On Time</div>
                <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                  {data.primary.screen_time.total.display_hm}
                </div>
                <div className="text-xs text-[#00E5FF] mt-1">
                  {data.primary.screen_time.total.days} days awake
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                <div className="text-xs text-white/55 uppercase tracking-wider">Data Coverage</div>
                <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                  {cov.coverage_percent}%
                </div>
                <div className="text-xs text-white/60 mt-1">
                  {cov.covered_days} / {cov.days_elapsed_2026} days in 2026
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                <div className="text-xs text-white/55 uppercase tracking-wider">App Focus Snapshot</div>
                <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                  {data.primary.foreground_focus.total.display_hm}
                </div>
                <div className="text-xs text-white/60 mt-1">
                  {data.primary.foreground_focus.app_count} foreground apps
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                <div className="text-xs text-white/55 uppercase tracking-wider">Battery Health</div>
                <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                  {data.meta.battery_health?.health_percent ?? '—'}%
                </div>
                <div className="text-xs text-white/60 mt-1">
                  {data.meta.battery_health?.cycle_count ?? '—'} cycles total
                </div>
              </div>
            </div>

            {/* Anomaly notice */}
            {(data.primary.screen_time.anomalies_excluded_count ?? 0) > 0 && (
              <div className="mt-5 rounded-2xl border border-[#C6FF00]/30 bg-[#C6FF00]/10 p-4 flex items-start gap-3">
                <AlertTriangle size={18} className="text-[#C6FF00] shrink-0 mt-0.5" />
                <div className="text-sm text-white/85">
                  <strong className="text-[#C6FF00]">Data integrity guard active:</strong> Excluded{' '}
                  {data.primary.screen_time.anomalies_excluded_count} physically impossible Windows
                  battery-report rollup weeks (where reported active hours exceeded elapsed wall-clock
                  hours). Zero fake values were substituted.
                </div>
              </div>
            )}

            {/* Data sources table */}
            <div className="mt-7">
              <div className="flex items-center gap-2 mb-3">
                <Database size={16} className="text-[#00E5FF]" />
                <h3 className="font-display text-lg font-semibold">Data Sources Investigated</h3>
              </div>
              <div className="space-y-2.5">
                {data.data_sources.map((src) => (
                  <div
                    key={src.id}
                    className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-medium text-sm text-white">{src.name}</span>
                        <ProvenanceBadge type={src.classification} />
                      </div>
                      <p className="text-xs text-white/65">{src.measures}</p>
                      <p className="text-xs text-white/45">{src.limitations}</p>
                    </div>
                    <div className="text-left md:text-right text-xs text-white/55 shrink-0">
                      <div>{src.foreground_or_system}</div>
                      {src.earliest && (
                        <div className="mt-1 text-white/75">
                          {src.earliest.slice(0, 10)} → {(src.latest || '').slice(0, 10)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Storage */}
            <div className="mt-7">
              <div className="flex items-center gap-2 mb-3">
                <HardDrive size={16} className="text-[#8B5CF6]" />
                <h3 className="font-display text-lg font-semibold">Storage & Downloads</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {data.system_storage.drives.map((dr) => (
                  <div key={dr.drive} className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                    <div className="flex justify-between text-sm font-medium">
                      <span>Drive {dr.drive}</span>
                      <span className="tabular-nums text-white/70">{dr.used_percent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, dr.used_percent)}%`,
                          background: dr.used_percent > 88 ? '#FF4D6D' : '#0078FF',
                        }}
                      />
                    </div>
                    <div className="text-xs text-white/55 mt-2 tabular-nums">
                      {dr.used_gb} GB used / {dr.total_gb} GB ({dr.free_gb} GB free)
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-2xl bg-white/[0.03] border border-white/10 p-4 text-xs text-white/70 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-white">Downloads folder:</strong>{' '}
                  {data.system_storage.downloads.total_files.toLocaleString()} files (
                  {data.system_storage.downloads.total_gb} GB)
                </span>
                <span className="text-white/50">
                  Metadata only · never reads file contents
                </span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-white/50">
              <ShieldCheck size={14} className="text-[#00E5FF]" />
              <span>
                100% local & private. Backend bound to 127.0.0.1 only. No usage data leaves your laptop.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

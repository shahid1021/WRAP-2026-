import type { WrappedData, HeatmapDay } from '../types';

function buildDemoHeatmap(): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  const start = new Date(Date.UTC(2026, 0, 1));
  const end = new Date(Date.UTC(2026, 11, 31));
  let idx = 0;
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    // Deterministic realistic pattern (no Math.random so demo is consistent)
    const dow = d.getUTCDay();
    const month = d.getUTCMonth();
    if (month === 0 || (month === 1 && d.getUTCDate() < 15)) {
      days.push({ date: iso, active_sec: null, hours: null, status: 'missing' });
    } else if (d.getUTCMonth() === 11 && d.getUTCDate() > 29) {
      days.push({ date: iso, active_sec: null, hours: null, status: 'future' });
    } else {
      const wave = ((idx * 17 + month * 7) % 11) * 0.55;
      const base = dow === 0 || dow === 6 ? 4.2 : 6.4;
      const season = month === 9 ? 2.1 : month === 6 ? 1.4 : 0;
      const hrs = Number(Math.min(15.2, base + wave + season).toFixed(2));
      const sec = Math.round(hrs * 3600);
      days.push({
        date: iso,
        active_sec: sec,
        hours: hrs,
        ac_sec: Math.round(sec * 0.78),
        dc_sec: Math.round(sec * 0.22),
        status: month === 11 && d.getUTCDate() >= 21 ? 'recorded' : 'reconstructed',
      });
    }
    idx++;
  }
  return days;
}

const dur = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  const days = Math.floor(s / 86400);
  const rem = s % 86400;
  const hours_total = Math.floor(s / 3600);
  const minutes_rem = Math.floor((s % 3600) / 60);
  const hours_in_day = Math.floor(rem / 3600);
  return {
    seconds: s,
    hours_total,
    minutes_rem,
    decimal_hours: Number((s / 3600).toFixed(2)),
    days,
    hours_in_day,
    display_hm: `${hours_total}h ${minutes_rem}m`,
    display_dhm: days > 0 ? `${days}d ${hours_in_day}h ${minutes_rem}m` : `${hours_total}h ${minutes_rem}m`,
  };
};

const DEMO_APPS = [
  { name: 'Visual Studio Code', category: 'Development', sec: 10980, pct: 31.2, runs: 84, fcnt: 412 },
  { name: 'Brave Browser', category: 'Browsing', sec: 8460, pct: 24.0, runs: 112, fcnt: 530 },
  { name: 'YouTube (Brave App)', category: 'Entertainment', sec: 4860, pct: 13.8, runs: 41, fcnt: 128 },
  { name: 'Windows Terminal', category: 'Development', sec: 3360, pct: 9.5, runs: 63, fcnt: 204 },
  { name: 'ChatGPT Desktop', category: 'Productivity', sec: 2640, pct: 7.5, runs: 39, fcnt: 165 },
  { name: 'Spotify', category: 'Entertainment', sec: 1920, pct: 5.5, runs: 28, fcnt: 74 },
  { name: 'WhatsApp Desktop', category: 'Communication', sec: 1260, pct: 3.6, runs: 44, fcnt: 190 },
  { name: 'Figma', category: 'Creative', sec: 900, pct: 2.6, runs: 14, fcnt: 48 },
  { name: 'File Explorer', category: 'Utilities', sec: 510, pct: 1.4, runs: 22, fcnt: 142 },
  { name: 'Windows Security', category: 'Utilities', sec: 300, pct: 0.9, runs: 5, fcnt: 19 },
].map((a, i) => ({
  rank: i + 1,
  name: a.name,
  category: a.category,
  focus_ms: a.sec * 1000,
  focus_sec: a.sec,
  duration: dur(a.sec),
  percentage: a.pct,
  run_count: a.runs,
  focus_count: a.fcnt,
  last_executed: '2026-12-29T22:15:00+05:30',
  raw_ids: [`demo.${a.name.toLowerCase().replace(/\s+/g, '')}`],
}));

export const DEMO_WRAPPED_DATA: WrappedData = {
  meta: {
    user_display_name: 'Alex',
    user_full_name: 'Alex Demo (Fictional Sample Data)',
    year: 2026,
    timezone: 'UTC+05:30',
    generated_at: '2026-12-30T12:00:00+05:30',
    cutoff_date: '2026-12-29',
    data_coverage: {
      earliest_screen_on: '2026-02-15T09:00:00',
      latest_screen_on: '2026-12-29T23:59:59',
      covered_days: 318,
      exact_daily_days: 9,
      reconstructed_weekly_days: 309,
      days_elapsed_2026: 364,
      coverage_percent: 87.4,
      app_focus_window_note: 'DEMO MODE — fictional foreground focus sample data',
      app_focus_earliest: '2026-12-01T00:00:00',
      app_focus_latest: '2026-12-29T23:59:59',
    },
    hardware: {
      caption: 'Microsoft Windows 11 Pro',
      version: '10.0.26300',
      build: '26300',
      manufacturer: 'DemoPC',
      model: 'Sample Laptop Pro 14 (Demo)',
      ram_gb: 16,
      cpu: 'Demo Core Ultra 7',
    },
    battery_health: {
      id: 'DEMO-BAT-01',
      manufacturer: 'DemoCell',
      design_capacity_mwh: 56000,
      full_charge_capacity_mwh: 49280,
      cycle_count: 194,
      health_percent: 88.0,
    },
  },
  primary: {
    screen_time: {
      total: dur(6_789_600), // 1,886h 0m
      ac: dur(5_292_000),
      dc: dur(1_497_600),
      avg_daily: dur(21_350),
      avg_weekly: dur(149_450),
      classification: 'Estimated',
      anomalies_excluded_count: 0,
      note: 'DEMO MODE: Realistic fictional sample data for previewing Windows Wrapped 2026.',
    },
    foreground_focus: {
      total: dur(35_190),
      app_count: DEMO_APPS.length,
      classification: 'Estimated',
      is_full_year: false,
      note: 'DEMO MODE: Fictional app foreground usage breakdown.',
    },
    top_app: DEMO_APPS[0],
    top_10_apps: DEMO_APPS,
    all_apps: DEMO_APPS,
    most_active_month: {
      month: 10,
      name: 'October',
      short: 'Oct',
      active_sec: 835_200,
      ac_sec: 651_600,
      dc_sec: 183_600,
      hours: 232,
      display_hm: '232h 0m',
      covered_days: 31,
      has_reconstructed: true,
      status: 'reconstructed',
    },
    most_active_day: {
      date: '2026-10-18',
      duration: dur(51_120),
      classification: 'Estimated',
    },
    most_active_weekday: { weekday: 'Thursday', short: 'Thu', avg_hours: 6.9 },
    peak_hour: '10:00 PM',
    longest_uptime: dur(259_200),
  },
  monthly: [
    { month: 1, name: 'January', short: 'Jan', active_sec: 0, ac_sec: 0, dc_sec: 0, hours: 0, display_hm: '0h 0m', covered_days: 0, has_reconstructed: false, status: 'missing' },
    { month: 2, name: 'February', short: 'Feb', active_sec: 277_200, ac_sec: 216_000, dc_sec: 61_200, hours: 77, display_hm: '77h 0m', covered_days: 14, has_reconstructed: true, status: 'reconstructed' },
    { month: 3, name: 'March', short: 'Mar', active_sec: 590_400, ac_sec: 460_800, dc_sec: 129_600, hours: 164, display_hm: '164h 0m', covered_days: 31, has_reconstructed: true, status: 'reconstructed' },
    { month: 4, name: 'April', short: 'Apr', active_sec: 619_200, ac_sec: 482_400, dc_sec: 136_800, hours: 172, display_hm: '172h 0m', covered_days: 30, has_reconstructed: true, status: 'reconstructed' },
    { month: 5, name: 'May', short: 'May', active_sec: 568_800, ac_sec: 442_800, dc_sec: 126_000, hours: 158, display_hm: '158h 0m', covered_days: 31, has_reconstructed: true, status: 'reconstructed' },
    { month: 6, name: 'June', short: 'Jun', active_sec: 644_400, ac_sec: 500_400, dc_sec: 144_000, hours: 179, display_hm: '179h 0m', covered_days: 30, has_reconstructed: true, status: 'reconstructed' },
    { month: 7, name: 'July', short: 'Jul', active_sec: 723_600, ac_sec: 565_200, dc_sec: 158_400, hours: 201, display_hm: '201h 0m', covered_days: 31, has_reconstructed: true, status: 'reconstructed' },
    { month: 8, name: 'August', short: 'Aug', active_sec: 676_800, ac_sec: 529_200, dc_sec: 147_600, hours: 188, display_hm: '188h 0m', covered_days: 31, has_reconstructed: true, status: 'reconstructed' },
    { month: 9, name: 'September', short: 'Sep', active_sec: 691_200, ac_sec: 540_000, dc_sec: 151_200, hours: 192, display_hm: '192h 0m', covered_days: 30, has_reconstructed: true, status: 'reconstructed' },
    { month: 10, name: 'October', short: 'Oct', active_sec: 835_200, ac_sec: 651_600, dc_sec: 183_600, hours: 232, display_hm: '232h 0m', covered_days: 31, has_reconstructed: true, status: 'reconstructed' },
    { month: 11, name: 'November', short: 'Nov', active_sec: 604_800, ac_sec: 471_600, dc_sec: 133_200, hours: 168, display_hm: '168h 0m', covered_days: 30, has_reconstructed: true, status: 'reconstructed' },
    { month: 12, name: 'December', short: 'Dec', active_sec: 558_000, ac_sec: 432_000, dc_sec: 126_000, hours: 155, display_hm: '155h 0m', covered_days: 29, has_reconstructed: false, status: 'recorded' },
  ],
  weekdays: [
    { weekday: 'Monday', short: 'Mon', total_sec: 950_000, avg_sec: 20_600, avg_hours: 5.7, days_sampled: 46 },
    { weekday: 'Tuesday', short: 'Tue', total_sec: 1_010_000, avg_sec: 21_950, avg_hours: 6.1, days_sampled: 46 },
    { weekday: 'Wednesday', short: 'Wed', total_sec: 1_040_000, avg_sec: 22_600, avg_hours: 6.3, days_sampled: 46 },
    { weekday: 'Thursday', short: 'Thu', total_sec: 1_120_000, avg_sec: 24_800, avg_hours: 6.9, days_sampled: 45 },
    { weekday: 'Friday', short: 'Fri', total_sec: 980_000, avg_sec: 21_770, avg_hours: 6.0, days_sampled: 45 },
    { weekday: 'Saturday', short: 'Sat', total_sec: 860_000, avg_sec: 19_100, avg_hours: 5.3, days_sampled: 45 },
    { weekday: 'Sunday', short: 'Sun', total_sec: 829_600, avg_sec: 18_430, avg_hours: 5.1, days_sampled: 45 },
  ],
  hourly_routine: [
    18, 12, 6, 3, 2, 4, 9, 15, 24, 34, 41, 46,
    43, 38, 49, 53, 47, 42, 51, 60, 68, 76, 84, 52,
  ].map((mins, h) => ({
    hour: h,
    label: `${String(h).padStart(2, '0')}:00`,
    short: h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`,
    active_sec: mins * 60,
    active_minutes: mins,
  })),
  routine_summary: {
    label: 'Night Owl',
    classification: 'Estimated',
    reason: '51.4% of demo activity occurred between 6:00 PM and 5:00 AM (peak 10:00 PM).',
    daytime_pct: 48.6,
    nighttime_pct: 51.4,
    peak_hour: 22,
    peak_hour_label: '10:00 PM',
  },
  heatmap: buildDemoHeatmap(),
  developer_era: {
    apps: DEMO_APPS.filter((a) => a.category === 'Development'),
    total: dur(14_340),
    percentage: 40.7,
    classification: 'Estimated',
    disclaimer: 'DEMO MODE: Fictional foreground window focus time for development tools.',
  },
  categories: [
    { category: 'Development', seconds: 14_340, duration: dur(14_340), percentage: 40.7, app_count: 2 },
    { category: 'Browsing', seconds: 8_460, duration: dur(8_460), percentage: 24.0, app_count: 1 },
    { category: 'Entertainment', seconds: 6_780, duration: dur(6_780), percentage: 19.3, app_count: 2 },
    { category: 'Productivity', seconds: 2_640, duration: dur(2_640), percentage: 7.5, app_count: 1 },
    { category: 'Communication', seconds: 1_260, duration: dur(1_260), percentage: 3.6, app_count: 1 },
    { category: 'Creative', seconds: 900, duration: dur(900), percentage: 2.6, app_count: 1 },
    { category: 'Utilities', seconds: 810, duration: dur(810), percentage: 2.3, app_count: 2 },
  ],
  productivity_vs_entertainment: {
    productivity_dev: { seconds: 16_980, duration: dur(16_980), percentage: 48.2 },
    entertainment_gaming: { seconds: 6_780, duration: dur(6_780), percentage: 19.3 },
    browsing: { seconds: 8_460, duration: dur(8_460), percentage: 24.0 },
    communication: { seconds: 1_260, duration: dur(1_260), percentage: 3.6 },
    other_utilities: { seconds: 1_710, duration: dur(1_710), percentage: 4.9 },
    classification: 'Estimated',
  },
  windows_struggles: {
    startups: 142,
    shutdowns: 138,
    unexpected_restarts: 3,
    sleep_events: 89,
    wake_events: 86,
    app_crashes: 19,
    app_hangs: 7,
    windows_updates: 14,
    profile_logons_since_jun: 215,
    winlogon_sessions_recent: 28,
    longest_uptime: dur(259_200),
    current_uptime: dur(32_400),
    top_crashing_apps: [
      { app: 'DemoApp.exe', count: 6 },
      { app: 'SamplePlugin.dll', count: 4 },
    ],
    wer_report_count: 38,
    crash_dumps_local: 2,
    battery_cycles_added: 64,
    battery_cycle_start: 130,
    battery_cycle_end: 194,
    classification: 'Estimated',
  },
  system_storage: {
    drives: [
      { drive: 'C:', total_gb: 512, used_gb: 348.2, free_gb: 163.8, used_percent: 68.0 },
    ],
    downloads: {
      total_files: 614,
      files_2026: 492,
      total_gb: 8.4,
      top_extensions: [
        { ext: '.pdf', count: 142 },
        { ext: '.zip', count: 88 },
        { ext: '.png', count: 121 },
      ],
    },
  },
  personality: {
    title: 'The Midnight Developer',
    description: 'Late nights, open editors, and a laptop that knows your peak hours are after dark.',
    rule: 'DEMO MODE: Triggered because Development tools account for 40.7% of foreground focus time and your peak routine is Night Owl.',
    classification: 'Estimated',
  },
  roasts: [
    { headline: 'Your laptop deserves paid leave.', evidence: 'DEMO: 1,886h of awake time — 78 full days powered on.' },
    { headline: 'Your sleep schedule has left the chat.', evidence: 'DEMO: Peak activity hit at 10:00 PM with 51.4% night usage.' },
    { headline: 'VS Code is basically paying rent on your RAM.', evidence: 'DEMO: Ranked #1 with 31.2% of demo foreground focus.' },
    { headline: 'Windows updates tried to stop you 14 times.', evidence: 'DEMO: 19 sample crashes and 3 unexpected restarts.' },
  ],
  data_sources: [
    {
      id: 'demo',
      name: 'DEMO MODE — Fictional Sample Dataset',
      status: 'demo',
      classification: 'Estimated',
      earliest: '2026-02-15',
      latest: '2026-12-29',
      measures: 'Preview experience only — NOT real personal usage',
      limitations: 'Download WindowsWrapped-Scanner.exe and import your own windows-wrapped-2026.json to see real data.',
      foreground_or_system: 'Fictional Preview',
    },
  ],
};

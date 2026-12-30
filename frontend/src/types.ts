export interface DurationStat {
  seconds: number;
  hours_total: number;
  minutes_rem: number;
  decimal_hours: number;
  days: number;
  hours_in_day: number;
  display_hm: string;
  display_dhm: string;
}

export interface AppEntry {
  rank: number;
  name: string;
  category: string;
  focus_ms: number;
  focus_sec: number;
  duration: DurationStat;
  percentage: number;
  run_count: number;
  focus_count: number;
  last_executed: string | null;
  raw_ids: string[];
}

export interface MonthlyEntry {
  month: number;
  name: string;
  short: string;
  active_sec: number;
  ac_sec: number;
  dc_sec: number;
  hours: number;
  display_hm: string;
  covered_days: number;
  has_reconstructed: boolean;
  status: 'recorded' | 'reconstructed' | 'missing';
}

export interface HeatmapDay {
  date: string;
  active_sec: number | null;
  hours: number | null;
  ac_sec?: number;
  dc_sec?: number;
  status: 'recorded' | 'reconstructed' | 'missing' | 'future';
}

export interface HourlyEntry {
  hour: number;
  label: string;
  short: string;
  active_sec: number;
  active_minutes: number;
}

export interface CategoryEntry {
  category: string;
  seconds: number;
  duration: DurationStat;
  percentage: number;
  app_count: number;
}

export interface DataSourceInfo {
  id: string;
  name: string;
  status: string;
  classification: 'Recorded' | 'Reconstructed' | 'Estimated' | 'Unavailable';
  earliest: string | null;
  latest: string | null;
  measures: string;
  limitations: string;
  foreground_or_system: string;
}

export interface WrappedData {
  meta: {
    user_display_name: string;
    user_full_name: string;
    year: number;
    timezone: string;
    generated_at: string;
    cutoff_date: string;
    data_coverage: {
      earliest_screen_on: string | null;
      latest_screen_on: string | null;
      covered_days: number;
      exact_daily_days: number;
      reconstructed_weekly_days: number;
      days_elapsed_2026: number;
      coverage_percent: number;
      app_focus_window_note: string;
      app_focus_earliest: string | null;
      app_focus_latest: string | null;
    };
    hardware: {
      caption?: string;
      version?: string;
      build?: string;
      install_date?: string;
      manufacturer?: string;
      model?: string;
      ram_gb?: number;
      cpu?: string;
    };
    battery_health: {
      id?: string;
      manufacturer?: string;
      design_capacity_mwh?: number;
      full_charge_capacity_mwh?: number;
      cycle_count?: number;
      health_percent?: number | null;
    } | null;
  };
  primary: {
    screen_time: {
      total: DurationStat;
      ac: DurationStat;
      dc: DurationStat;
      avg_daily: DurationStat;
      avg_weekly: DurationStat;
      classification: string;
      anomalies_excluded_count?: number;
      note: string;
    };
    foreground_focus: {
      total: DurationStat;
      app_count: number;
      classification: string;
      is_full_year: boolean;
      note: string;
    };
    top_app: AppEntry | null;
    top_10_apps: AppEntry[];
    all_apps: AppEntry[];
    most_active_month: MonthlyEntry | null;
    most_active_day: {
      date: string;
      duration: DurationStat;
      classification: string;
    } | null;
    most_active_weekday: {
      weekday: string;
      short: string;
      avg_hours: number;
    } | null;
    peak_hour: string | null;
    longest_uptime: DurationStat;
  };
  monthly: MonthlyEntry[];
  weekdays: Array<{
    weekday: string;
    short: string;
    total_sec: number;
    avg_sec: number;
    avg_hours: number;
    days_sampled: number;
  }>;
  hourly_routine: HourlyEntry[];
  routine_summary: {
    label: string;
    classification: string;
    reason: string;
    daytime_pct: number;
    nighttime_pct: number;
    peak_hour: number | null;
    peak_hour_label: string;
  };
  heatmap: HeatmapDay[];
  developer_era: {
    apps: AppEntry[];
    total: DurationStat;
    percentage: number;
    classification: string;
    disclaimer: string;
  };
  categories: CategoryEntry[];
  productivity_vs_entertainment: {
    productivity_dev: { seconds: number; duration: DurationStat; percentage: number };
    entertainment_gaming: { seconds: number; duration: DurationStat; percentage: number };
    browsing: { seconds: number; duration: DurationStat; percentage: number };
    communication: { seconds: number; duration: DurationStat; percentage: number };
    other_utilities: { seconds: number; duration: DurationStat; percentage: number };
    classification: string;
  };
  windows_struggles: {
    startups: number;
    shutdowns: number;
    unexpected_restarts: number;
    sleep_events: number;
    wake_events: number;
    app_crashes: number;
    app_hangs: number;
    windows_updates: number;
    profile_logons_since_jun: number;
    winlogon_sessions_recent: number;
    longest_uptime: DurationStat;
    current_uptime: DurationStat;
    top_crashing_apps: Array<{ app: string; count: number }>;
    wer_report_count: number;
    crash_dumps_local: number;
    battery_cycles_added: number;
    battery_cycle_start: number;
    battery_cycle_end: number;
    classification: string;
  };
  system_storage: {
    drives: Array<{
      drive: string;
      total_gb: number;
      used_gb: number;
      free_gb: number;
      used_percent: number;
    }>;
    downloads: {
      total_files: number;
      files_2026: number;
      total_gb: number;
      top_extensions: Array<{ ext: string; count: number }>;
    };
  };
  personality: {
    title: string;
    description: string;
    rule: string;
    classification: string;
  };
  roasts: Array<{ headline: string; evidence: string }>;
  data_sources: DataSourceInfo[];
}

import type { WrappedData } from '../types';

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ValidationResult {
  ok: boolean;
  data?: WrappedData;
  error?: string;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNonNeg(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

export function validateWrappedJsonText(rawText: string, byteSize?: number): ValidationResult {
  if (typeof byteSize === 'number' && byteSize > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File is too large (max 10 MB).' };
  }
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File content exceeds 10 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please select the unmodified windows-wrapped-2026.json report.' };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: 'Report root must be a JSON object.' };
  }

  // Optional schema version check (accepts legacy local wrapped_2026.json without schema_version or "1.0")
  if ('schema_version' in parsed && parsed.schema_version !== undefined && parsed.schema_version !== '1.0') {
    return { ok: false, error: `Unsupported schema_version "${String(parsed.schema_version)}". Expected "1.0".` };
  }

  // Validate required top-level sections
  for (const section of ['meta', 'primary', 'monthly', 'heatmap', 'hourly_routine', 'data_sources']) {
    if (!(section in parsed)) {
      return { ok: false, error: `Missing required section "${section}".` };
    }
  }

  const meta = parsed.meta;
  const primary = parsed.primary;
  if (!isObject(meta) || !isObject(primary)) {
    return { ok: false, error: 'Invalid "meta" or "primary" section format.' };
  }

  // Validate year & coverage
  if (typeof meta.year !== 'number' || meta.year < 2024 || meta.year > 2030) {
    return { ok: false, error: 'Invalid or out-of-range "meta.year".' };
  }
  if (!isObject(meta.data_coverage) || !isFiniteNonNeg(meta.data_coverage.coverage_percent) || meta.data_coverage.coverage_percent > 100) {
    return { ok: false, error: 'Invalid "meta.data_coverage.coverage_percent" (must be 0–100).' };
  }

  // Validate screen time numeric bounds
  if (!isObject(primary.screen_time) || !isObject(primary.screen_time.total)) {
    return { ok: false, error: 'Missing "primary.screen_time.total".' };
  }
  const totalSec = primary.screen_time.total.seconds;
  if (!isFiniteNonNeg(totalSec) || totalSec > 366 * 86400) {
    return { ok: false, error: 'Screen-on duration is invalid or exceeds physical maximum for a single year.' };
  }

  // Validate arrays
  if (!Array.isArray(parsed.monthly) || parsed.monthly.length !== 12) {
    return { ok: false, error: '"monthly" must contain 12 calendar months.' };
  }
  if (!Array.isArray(parsed.hourly_routine) || parsed.hourly_routine.length !== 24) {
    return { ok: false, error: '"hourly_routine" must contain 24 hourly buckets.' };
  }
  if (!Array.isArray(parsed.heatmap) || parsed.heatmap.length < 300 || parsed.heatmap.length > 366) {
    return { ok: false, error: '"heatmap" must contain daily entries for the year.' };
  }
  if (!Array.isArray(primary.top_10_apps) || !Array.isArray(primary.all_apps)) {
    return { ok: false, error: 'Application rankings must be arrays.' };
  }
  if (!Array.isArray(parsed.data_sources)) {
    return { ok: false, error: '"data_sources" must be an array.' };
  }

  return { ok: true, data: parsed as unknown as WrappedData };
}

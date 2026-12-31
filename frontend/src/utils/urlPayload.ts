import type { WrappedData } from '../types';
import { validateWrappedJsonText } from './validateWrappedJson';

const HASH_PREFIX = '#wrapped=';

function base64UrlToBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const normalized = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decodes a gzip+base64url Wrapped payload from the URL `#wrapped=...` fragment.
 * RFC 3986 guarantee: URL hash fragments are NEVER sent to Vercel or any server.
 */
export async function decodeWrappedFromHash(hash: string): Promise<{ ok: boolean; data?: WrappedData; error?: string }> {
  if (!hash || !hash.startsWith(HASH_PREFIX)) {
    return { ok: false };
  }
  const encoded = hash.slice(HASH_PREFIX.length).trim();
  if (!encoded) {
    return { ok: false, error: 'Empty Wrapped link fragment.' };
  }

  try {
    const compressed = base64UrlToBytes(encoded);
    if (typeof DecompressionStream === 'undefined') {
      return { ok: false, error: 'Your browser does not support automatic decompression. Please use manual JSON import.' };
    }
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(stream).text();
    const res = validateWrappedJsonText(text, text.length);
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error || 'Invalid auto-launched report.' };
    }
    return { ok: true, data: res.data };
  } catch {
    return { ok: false, error: 'Could not decode auto-launched Wrapped data.' };
  }
}

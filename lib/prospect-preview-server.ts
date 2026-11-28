import { createDecipheriv } from 'node:crypto';
import type { DecodedPreviewPayload } from '@/lib/osint-preview';

export function readProspectPreview(token: unknown): DecodedPreviewPayload | null {
  const configuredKey = process.env.PROSPECT_PREVIEW_KEY;
  if (!configuredKey || !/^[a-f0-9]{64}$/i.test(configuredKey)) return null;
  if (typeof token !== 'string' || !/^[\w-]{40,1000}$/.test(token)) return null;

  try {
    const bytes = Buffer.from(token, 'base64url');
    const key = Buffer.from(configuredKey, 'hex');
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const json = Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
    const input = JSON.parse(json.toString('utf8')) as Record<string, unknown>;
    if (typeof input.exp !== 'number' || input.exp <= Math.floor(Date.now() / 1000)) return null;
    if (typeof input.n !== 'string' || !input.n) return null;
    return {
      v: 2,
      k: 'preview',
      n: input.n,
      c: typeof input.c === 'string' && input.c ? input.c : 'Eastern NC',
      co: typeof input.co === 'string' && input.co ? input.co : 'Carteret',
      tr: typeof input.tr === 'string' ? input.tr : 'general_building',
      ws: 'unverified',
      f: typeof input.f === 'string' ? input.f : 'yss_agency',
      s: 0,
    };
  } catch {
    return null;
  }
}

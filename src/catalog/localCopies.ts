import type { CatalogEntry } from '../core/types';
import { getImportBytes, type ImportedPieceMeta } from '../storage/imports';
import { loadPieceState, savePieceState } from '../storage/prefs';

// Import IDs are immutable. Cache just the digest so returning to the library
// does not read every matching file from IndexedDB again.
const digests = new Map<string, string>();

async function digest(id: string): Promise<string | undefined> {
  if (digests.has(id)) return digests.get(id);
  const bytes = await getImportBytes(id);
  if (!bytes) return;
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  digests.set(id, hex);
  return hex;
}

/** Identify exact copies only. Titles alone can match distinct arrangements. */
export async function matchLocalCopies(imports: ImportedPieceMeta[], catalog: CatalogEntry[]) {
  const matches = new Map<string, string>();
  if (!globalThis.crypto?.subtle) return matches;
  const candidates = catalog.filter((entry) => entry.sha256);
  for (const meta of imports) {
    const sameTitle = candidates.filter((entry) => entry.title === meta.title);
    if (!sameTitle.length) continue;
    // If storage or hashing is unavailable, keep the local card accessible.
    const hash = await digest(meta.id).catch(() => undefined);
    const match = sameTitle.find((entry) => entry.sha256 === hash);
    if (!match) continue;
    matches.set(meta.id, match.id);
    // Bring existing settings across only on first use. Keep the local copy intact.
    const state = loadPieceState(meta.id);
    if (state && !loadPieceState(match.id)) savePieceState(match.id, state);
  }
  return matches;
}

/**
 * Commit-reveal helpers.
 *
 * The commitment is computed entirely in the browser so the plaintext bid
 * amount never leaves the contractor's machine during the commit phase.
 * Only the resulting SHA-256 digest is submitted on-chain.
 */

export function buildPreimage(amountLakhs: string, secret: string): string {
  return `${amountLakhs.trim()}:${secret.trim()}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function computeCommitment(amountLakhs: string, secret: string): Promise<string> {
  return sha256Hex(buildPreimage(amountLakhs, secret));
}

export function truncateHash(hash: string, lead = 6, tail = 4): string {
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`;
}

export function truncateHash(hash: string, lead = 6, tail = 4): string {
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}…${hash.slice(-tail)}`;
}

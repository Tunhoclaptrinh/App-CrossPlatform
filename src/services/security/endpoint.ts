/**
 * SRS FR-PRV-03: HTTPS is required for public endpoints; plain HTTP is allowed
 * only on a private network (RFC 1918, loopback, *.local, emulator host) after
 * the user confirms.
 */
export type EndpointKind = 'https' | 'lan-http' | 'public-http' | 'invalid';

function isPrivateHost(host: string): boolean {
  const name = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (name === 'localhost' || name.endsWith('.local') || name === '::1') return true;
  const parts = name.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export function classifyEndpoint(url: string): EndpointKind {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return 'invalid';
  }
  if (!parsed.hostname) return 'invalid';
  if (parsed.protocol === 'https:') return 'https';
  if (parsed.protocol !== 'http:') return 'invalid';
  return isPrivateHost(parsed.hostname) ? 'lan-http' : 'public-http';
}

/**
 * SRS FR-PRV-03: HTTPS is required for public endpoints; plain HTTP is allowed
 * only on a private network (RFC 1918, loopback, *.local, emulator host) after
 * the user confirms.
 *
 * Android allows cleartext app-wide (a network security config cannot express
 * IP ranges), so this check is what keeps public HTTP from leaving the device.
 */
export type EndpointKind = 'https' | 'lan-http' | 'public-http' | 'invalid';

function isPrivateHost(host: string): boolean {
  const name = host.toLowerCase();
  if (name === 'localhost' || name.endsWith('.local') || name === '::1') return true;
  const parts = name.split('.');
  // Leading zeros are refused: some resolvers read "010" as octal 8.
  if (parts.length !== 4 || !parts.every(part => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255)) return false;
  const [a, b] = parts.map(Number);
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/**
 * Reads scheme and host the way the native HTTP client does. React Native's own
 * `URL` is not spec compliant (`http://evil.com#@10.0.0.1` reports 10.0.0.1).
 */
function parseOrigin(url: string): { scheme: string; host: string } | null {
  const match = /^(https?):\/\/([^/?#\\]*)/i.exec(url.trim());
  if (!match) return null;
  const authority = match[2].slice(match[2].lastIndexOf('@') + 1);
  const parts = /^(?:\[([0-9a-f:.]+)\]|([a-z0-9._-]+))(?::\d{1,5})?$/i.exec(authority);
  return parts ? { scheme: match[1].toLowerCase(), host: parts[1] ?? parts[2] } : null;
}

export function classifyEndpoint(url: string): EndpointKind {
  const origin = parseOrigin(url);
  if (!origin) return 'invalid';
  if (origin.scheme === 'https') return 'https';
  return isPrivateHost(origin.host) ? 'lan-http' : 'public-http';
}

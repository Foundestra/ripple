import crypto from 'node:crypto';

// Hash both sides so comparison time does not depend on secret length.
export function timingSafeEqualString(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

export function isPublicPath(method, pathname) {
  if (method === 'GET' && (pathname === '/healthz' || pathname === '/health')) return true;
  if (method === 'POST' && pathname === '/webhook/github') return true;
  return false;
}

function parseAuthorization(header) {
  if (!header || typeof header !== 'string') return null;
  const space = header.indexOf(' ');
  if (space < 1) return null;
  const scheme = header.slice(0, space);
  const value = header.slice(space + 1).trim();
  if (!value) return null;
  if (/^Bearer$/i.test(scheme)) return { kind: 'bearer', token: value };
  if (/^Basic$/i.test(scheme)) {
    let decoded;
    try {
      decoded = Buffer.from(value, 'base64').toString('utf8');
    } catch {
      return null;
    }
    const colon = decoded.indexOf(':');
    if (colon < 0) return null;
    return { kind: 'basic', user: decoded.slice(0, colon), token: decoded.slice(colon + 1) };
  }
  return null;
}

export function requestAuthorized(req, auth) {
  if (auth.allowUnauthenticated) return true;
  if (!auth.token) return false;
  const creds = parseAuthorization(req.headers.authorization);
  if (!creds) return false;
  if (creds.kind === 'bearer') return timingSafeEqualString(creds.token, auth.token);
  const userOk = timingSafeEqualString(creds.user, auth.user);
  const tokenOk = timingSafeEqualString(creds.token, auth.token);
  return userOk && tokenOk;
}

export function unauthorized() {
  return {
    status: 401,
    headers: {
      'Content-Type': 'application/json',
      'WWW-Authenticate': 'Basic realm="Ripple", charset="UTF-8"',
    },
    body: JSON.stringify({ error: 'authentication required' }),
  };
}

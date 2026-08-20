import crypto from 'node:crypto';

export function createAuth(configuredKey) {
  if (!configuredKey) return () => true;
  const expectedHash = crypto.createHash('sha256').update(configuredKey).digest();
  return (req) => {
    const header = req.get('authorization') || '';
    const provided = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!provided) return false;
    const providedHash = crypto.createHash('sha256').update(provided).digest();
    return crypto.timingSafeEqual(expectedHash, providedHash);
  };
}
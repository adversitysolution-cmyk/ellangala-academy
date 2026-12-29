// Builds the Location for a permanent redirect so it is one hop:
// - on the www host, point straight at the canonical origin (a relative
//   Location kept the www host and cost a second redirect);
// - keep the request's query string (tracking parameters such as utm_*)
//   unless the target already carries its own.
export const CANONICAL_ORIGIN = 'https://ellangala.com';
const WWW_HOST = 'www.ellangala.com';

export function redirectTarget(req, target, { keepQuery = true } = {}) {
  let location = target;
  if (keepQuery && !target.includes('?')) {
    const search = req._parsedUrl?.search || (req.originalUrl?.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '');
    if (search && search !== '?') location += search;
  }
  const host = String(req.hostname || '').toLowerCase();
  if (host === WWW_HOST && location.startsWith('/')) location = CANONICAL_ORIGIN + location;
  return location;
}

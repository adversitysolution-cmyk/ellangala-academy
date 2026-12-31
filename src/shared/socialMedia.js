// Social media posts attached to an event (Instagram, YouTube).
//
// Shared by the admin form (preview + validation as you type), the server
// (validation before saving) and the event page (rendering). Admins paste a
// share link; pasted embed code is accepted too, but only the post's link is
// extracted from it: no third-party HTML or script is ever stored or run.

export const SOCIAL_MEDIA_MAX_ITEMS = 10;
export const SOCIAL_CAPTION_MAX = 200;

const IG_ID = /^[A-Za-z0-9_-]{5,40}$/;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;

// Pull the post URL out of pasted embed code (Instagram blockquote, iframe,
// or any <a href>), or return the trimmed input when it is already a URL.
export function extractSocialUrl(input) {
  const text = String(input || '').trim();
  if (!text.includes('<')) return text;
  const attr = (name) => text.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1];
  const candidates = [attr('data-instgrm-permalink'), attr('src'), ...[...text.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])];
  return (candidates.find((u) => u && /(instagram\.com|youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(u)) || '').replace(/&amp;/g, '&').trim();
}

// Returns { platform, kind, id, url } with a clean canonical URL, or
// { error } explaining what is wrong.
export function parseSocialLink(input) {
  const raw = extractSocialUrl(input);
  if (!raw) return { error: 'Paste an Instagram or YouTube link.' };
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { error: 'That is not a valid link.' };
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (host === 'instagram.com') {
    // /reel/ID, /reels/ID, /p/ID, /tv/ID, and /<username>/reel/ID
    const i = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p.toLowerCase()));
    const id = i >= 0 ? parts[i + 1] : null;
    if (!id || !IG_ID.test(id)) return { error: 'Use the link of an Instagram post or reel (it contains /reel/ or /p/).' };
    const type = parts[i].toLowerCase() === 'p' ? 'p' : parts[i].toLowerCase() === 'tv' ? 'tv' : 'reel';
    return { platform: 'instagram', kind: type === 'p' ? 'post' : 'reel', id, url: `https://www.instagram.com/${type}/${id}/` };
  }

  if (['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'music.youtube.com'].includes(host)) {
    let id = null;
    let kind = 'video';
    if (host === 'youtu.be') id = parts[0];
    else if (parts[0] === 'watch') id = u.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
      id = parts[1];
      if (parts[0] === 'shorts') kind = 'short';
    }
    if (!id || !YT_ID.test(id)) return { error: 'Use the link of a YouTube video or Short.' };
    return {
      platform: 'youtube', kind, id,
      url: kind === 'short' ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`
    };
  }

  return { error: 'Only Instagram and YouTube links are supported.' };
}

function plainCaption(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, SOCIAL_CAPTION_MAX);
}

// Server-side: validate and clean the list sent by the admin form.
// Returns { items } or { error }.
export function normalizeSocialMedia(list) {
  if (list == null || list === '') return { items: [] };
  if (!Array.isArray(list)) return { error: 'Social media links must be a list.' };
  if (list.length > SOCIAL_MEDIA_MAX_ITEMS) return { error: `Add at most ${SOCIAL_MEDIA_MAX_ITEMS} social media links.` };
  const items = [];
  const seen = new Set();
  for (const [index, entry] of list.entries()) {
    const parsed = parseSocialLink(entry?.url ?? entry);
    if (parsed.error) return { error: `Social media link ${index + 1}: ${parsed.error}` };
    const key = `${parsed.platform}:${parsed.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ ...parsed, caption: plainCaption(entry?.caption) });
  }
  return { items };
}

// Event page: player URL loaded only after the visitor taps (no third-party
// requests before that), and the poster shown until then.
export function socialEmbedUrl(item) {
  if (item.platform === 'instagram') return `${item.url}embed/`;
  return `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&rel=0&modestbranding=1`;
}

export function socialPoster(item, fallbackImage) {
  return item.platform === 'youtube' ? `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` : fallbackImage;
}

// Portrait for reels and Shorts, widescreen for YouTube videos.
export function socialAspect(item) {
  return item.platform === 'instagram' || item.kind === 'short' ? '9 / 16' : '16 / 9';
}

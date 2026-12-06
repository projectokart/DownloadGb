const path = require('path');

const DIRECT_FILE_EXTENSIONS = new Set([
  '.mp4', '.webm', '.mkv', '.mov', '.avi', '.flv', '.m4v',
  '.mp3', '.wav', '.aac', '.flac', '.ogg', '.m4a',
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.json', '.xml',
  '.zip', '.rar', '.7z', '.tar', '.gz', '.apk', '.exe', '.msi', '.dmg', '.iso'
]);

/**
 * Detects the platform/type of a given URL.
 * @param {string} rawUrl
 * @returns {{ type: string, platform: string, url: string }}
 */
function detectUrlType(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL provided.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const pathname = parsed.pathname.toLowerCase();
  const ext = path.extname(pathname);

  if (host === 'youtube.com' || host === 'youtu.be' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    return { type: 'media', platform: 'youtube', url: parsed.href };
  }

  if (host === 'instagram.com' || host === 'instagr.am') {
    return { type: 'media', platform: 'instagram', url: parsed.href };
  }

  if (host === 'twitter.com' || host === 'x.com' || host === 'mobile.twitter.com' || host === 'fxtwitter.com' || host === 'vxtwitter.com') {
    return { type: 'media', platform: 'twitter', url: parsed.href };
  }

  if (host === 'snapchat.com' || host === 't.snapchat.com' || host === 'story.snapchat.com') {
    return { type: 'media', platform: 'snapchat', url: parsed.href };
  }

  if (host === 't.me' || host === 'telegram.me' || host === 'telegram.dog') {
    return { type: 'telegram', platform: 'telegram', url: parsed.href };
  }

  if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com' ||
      host === 'facebook.com' || host === 'fb.watch' || host === 'reddit.com' || host === 'v.redd.it' ||
      host === 'vimeo.com' || host === 'dailymotion.com' || host === 'twitch.tv') {
    return { type: 'media', platform: host.split('.')[0], url: parsed.href };
  }

  if (ext && DIRECT_FILE_EXTENSIONS.has(ext)) {
    return { type: 'direct', platform: 'direct', url: parsed.href };
  }

  return { type: 'webpage', platform: 'webpage', url: parsed.href };
}

module.exports = { detectUrlType, DIRECT_FILE_EXTENSIONS };

const cheerio = require('cheerio');
const path = require('path');

const FILE_EXT_CATEGORIES = {
  video: new Set(['.mp4', '.webm', '.mkv', '.mov', '.avi', '.flv', '.m4v', '.m3u8']),
  audio: new Set(['.mp3', '.wav', '.aac', '.flac', '.ogg', '.m4a']),
  image: new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif']),
  document: new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.json', '.xml']),
  archive: new Set(['.zip', '.rar', '.7z', '.tar', '.gz', '.apk', '.exe', '.msi', '.dmg', '.iso'])
};

function categorizeExt(ext) {
  for (const [cat, set] of Object.entries(FILE_EXT_CATEGORIES)) {
    if (set.has(ext)) return cat;
  }
  return null;
}

/**
 * Scrapes any webpage for downloadable assets: videos, audio, images, documents, archives.
 * @param {string} targetUrl
 */
async function scrapeWebpageAssets(targetUrl) {
  const res = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    },
    redirect: 'follow'
  });

  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  // If the server actually returned a direct file (not HTML), return it as a direct file
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
    const filename = path.basename(new URL(res.url || targetUrl).pathname) || 'downloaded-file';
    return {
      type: 'direct',
      platform: 'direct',
      title: filename,
      items: [
        {
          url: res.url || targetUrl,
          category: contentType.split('/')[0] || 'file',
          name: filename,
          ext: path.extname(filename).replace('.', '') || ''
        }
      ]
    };
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const baseUrl = res.url || targetUrl;
  const pageTitle = $('title').text().trim() || new URL(baseUrl).hostname;

  const items = [];
  const seen = new Set();

  const resolveAndAdd = (rawSrc, fallbackCategory, label) => {
    if (!rawSrc || rawSrc.startsWith('data:') || rawSrc.startsWith('javascript:') || rawSrc.startsWith('#')) {
      return;
    }
    let absUrl;
    try {
      absUrl = new URL(rawSrc, baseUrl).href;
    } catch {
      return;
    }
    if (seen.has(absUrl)) return;
    seen.add(absUrl);

    const pathname = new URL(absUrl).pathname;
    const ext = path.extname(pathname).toLowerCase();
    const detectedCat = categorizeExt(ext) || fallbackCategory;
    const name = label || path.basename(pathname) || 'file';

    items.push({
      url: absUrl,
      category: detectedCat,
      name: name.slice(0, 100),
      ext: ext.replace('.', '')
    });
  };

  // Videos
  $('video, video source').each((_, el) => {
    resolveAndAdd($(el).attr('src'), 'video');
  });

  // Audio
  $('audio, audio source').each((_, el) => {
    resolveAndAdd($(el).attr('src'), 'audio');
  });

  // Images
  $('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    resolveAndAdd(src, 'image', $(el).attr('alt'));
  });

  // Links to downloadable files
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href) return;
    try {
      const abs = new URL(href, baseUrl);
      const ext = path.extname(abs.pathname).toLowerCase();
      const cat = categorizeExt(ext);
      if (cat) {
        resolveAndAdd(abs.href, cat, $(el).text().trim());
      }
    } catch {
      // ignore invalid URLs
    }
  });

  return {
    type: 'webpage',
    platform: 'webpage',
    title: pageTitle,
    items
  };
}

module.exports = { scrapeWebpageAssets };

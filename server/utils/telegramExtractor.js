const cheerio = require('cheerio');

/**
 * Extracts downloadable media (videos, images, files) from a public Telegram post URL (t.me/...).
 * Uses `?embed=1` which returns clean HTML with direct media URLs.
 * @param {string} url
 */
async function extractTelegramMedia(url) {
  const embedUrl = url.includes('?') ? `${url}&embed=1` : `${url}?embed=1`;

  const res = await fetch(embedUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
    }
  });

  if (!res.ok) {
    throw new Error(`Telegram responded with status ${res.status}`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const items = [];
  const seen = new Set();

  const addItem = (itemUrl, category, name) => {
    if (!itemUrl || seen.has(itemUrl)) return;
    seen.add(itemUrl);
    items.push({
      url: itemUrl,
      category,
      name: name || itemUrl.split('/').pop().split('?')[0] || 'telegram-file',
      ext: (itemUrl.split('.').pop() || '').split('?')[0].toLowerCase()
    });
  };

  $('video source, video').each((_, el) => {
    const src = $(el).attr('src');
    if (src) addItem(src, 'video', 'Telegram Video');
  });

  $('.tgme_widget_message_photo_wrap').each((_, el) => {
    const style = $(el).attr('style') || '';
    const match = style.match(/background-image:\s*url\(['"]?(.*?)['"]?\)/i);
    if (match && match[1]) addItem(match[1], 'image', 'Telegram Photo');
  });

  $('a.tgme_widget_message_document_wrap').each((_, el) => {
    const href = $(el).attr('href');
    const title = $(el).find('.tgme_widget_message_document_title').text().trim();
    if (href) addItem(href, 'document', title || 'Telegram Document');
  });

  const title = $('.tgme_widget_message_author_name').text().trim() || 'Telegram Post';

  return {
    type: 'telegram',
    platform: 'telegram',
    title,
    items
  };
}

module.exports = { extractTelegramMedia };

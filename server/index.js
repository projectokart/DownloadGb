const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const { Readable } = require('stream');

const { detectUrlType } = require('./utils/detector');
const { extractMediaInfo } = require('./utils/mediaExtractor');
const { extractTelegramMedia } = require('./utils/telegramExtractor');
const { scrapeWebpageAssets } = require('./utils/webScraper');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

/**
 * Analyze any URL, detect its type/platform, and return downloadable formats or assets.
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Please provide a valid URL.' });
    }

    const detected = detectUrlType(url);

    if (detected.type === 'media') {
      try {
        const result = await extractMediaInfo(detected.url, detected.platform);
        if (detected.platform === 'instagram' && (!result.formats || result.formats.length === 0)) {
          const igMatch = detected.url.match(/instagram\.com\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
          const embedUrl = igMatch ? `https://www.instagram.com/p/${igMatch[1]}/embed/` : detected.url;
          const igRes = await fetch(embedUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
            }
          });
          const html = await igRes.text();
          const formats = [];
          const seen = new Set();
          for (const m of html.matchAll(/"video_url"\s*:\s*"([^"]+)"/g)) {
            const u = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
            if (!seen.has(u)) {
              seen.add(u);
              formats.push({ url: u, ext: 'mp4', quality: `Video ${formats.length + 1}`, label: `MP4 Video ${formats.length + 1}`, hasVideo: true, hasAudio: true });
            }
          }
          for (const m of html.matchAll(/class="EmbeddedMediaImage"[^>]*src="([^"]+)"/g)) {
            const u = m[1].replace(/&amp;/g, '&');
            if (!seen.has(u)) {
              seen.add(u);
              formats.push({ url: u, ext: 'jpg', quality: `Image ${formats.length + 1}`, label: `JPG Image ${formats.length + 1}`, hasVideo: false, hasAudio: false });
            }
          }
          if (formats.length === 0) {
            const pageRes = await fetch(detected.url, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
              }
            });
            const pageHtml = await pageRes.text();
            for (const m of pageHtml.matchAll(/property="og:video(?::secure_url)?"[^>]*content="([^"]+)"/g)) {
              const u = m[1].replace(/&amp;/g, '&');
              if (!seen.has(u)) {
                seen.add(u);
                formats.push({ url: u, ext: 'mp4', quality: 'HD', label: 'MP4 Video', hasVideo: true, hasAudio: true });
              }
            }
            for (const m of pageHtml.matchAll(/property="og:image"[^>]*content="([^"]+)"/g)) {
              const u = m[1].replace(/&amp;/g, '&');
              if (!seen.has(u)) {
                seen.add(u);
                formats.push({ url: u, ext: 'jpg', quality: 'HD Image', label: 'JPG Image', hasVideo: false, hasAudio: false });
              }
            }
          }
          if (formats.length > 0) {
            result.formats = formats;
            if (!result.thumbnail) {
              const firstImg = formats.find((f) => f.ext === 'jpg');
              if (firstImg) result.thumbnail = firstImg.url;
            }
          }
        }
        return res.json(result);
      } catch (mediaErr) {
        if (detected.platform === 'youtube') {
          const ytMatch = detected.url.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
          const videoId = ytMatch ? ytMatch[1] : null;
          if (videoId) {
            const pipedInstances = [
              'https://pipedapi.kavin.rocks',
              'https://pipedapi.adminforge.de',
              'https://api.piped.private.coffee'
            ];
            for (const base of pipedInstances) {
              try {
                const pRes = await fetch(`${base}/streams/${videoId}`, { signal: AbortSignal.timeout(8000) });
                if (!pRes.ok) continue;
                const pData = await pRes.json();
                const formats = [];
                (pData.videoStreams || []).forEach((s) => {
                  if (s.url && !s.videoOnly) {
                    formats.push({
                      url: s.url,
                      ext: (s.format || 'mp4').toLowerCase(),
                      resolution: s.quality || 'HD',
                      kind: 'video+audio',
                      sizeBytes: s.contentLength || null
                    });
                  }
                });
                (pData.audioStreams || []).slice(0, 2).forEach((s) => {
                  if (s.url) {
                    formats.push({
                      url: s.url,
                      ext: (s.format || 'm4a').toLowerCase(),
                      resolution: 'Audio',
                      kind: 'audio-only',
                      sizeBytes: s.contentLength || null
                    });
                  }
                });
                if (formats.length > 0) {
                  return res.json({
                    type: 'media',
                    platform: 'youtube',
                    title: pData.title || 'YouTube Video',
                    thumbnail: pData.thumbnailUrl || '',
                    duration: pData.duration || null,
                    uploader: pData.uploader || null,
                    formats
                  });
                }
              } catch {}
            }
          }
        }
        if (detected.platform === 'snapchat' || detected.url.includes('snapchat.com')) {
          const snapRes = await fetch(detected.url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-GB,en;q=0.9'
            }
          });
          const html = await snapRes.text();
          const cuMatch = html.match(/"contentUrl"\s*:\s*"([^"]+)"/);
          const ogVideoMatch = html.match(/property="og:video[^"]*"[^>]*content="([^"]+)"/);
          const videoUrl = (cuMatch ? cuMatch[1] : (ogVideoMatch ? ogVideoMatch[1] : '')).replace(/&amp;/g, '&');
          if (!videoUrl) throw mediaErr;

          const ogImgMatch = html.match(/property="og:image"[^>]*content="([^"]+)"/);
          const titleMatch = html.match(/<title>([^<]+)<\/title>/);
          const rawTitle = titleMatch ? titleMatch[1].replace(/&#x27;/g, "'").replace(/&amp;/g, '&') : 'Snapchat Spotlight Video';
          return res.json({
            type: 'media',
            platform: 'snapchat',
            title: rawTitle,
            thumbnail: ogImgMatch ? ogImgMatch[1].replace(/&amp;/g, '&') : '',
            formats: [
              {
                url: videoUrl,
                ext: 'mp4',
                quality: 'HD',
                label: 'MP4 (HD)',
                hasVideo: true,
                hasAudio: true
              }
            ]
          });
        }
        throw mediaErr;
      }
    }

    if (detected.type === 'telegram') {
      const result = await extractTelegramMedia(detected.url);
      return res.json(result);
    }

    if (detected.type === 'direct') {
      const filename = path.basename(new URL(detected.url).pathname) || 'file';
      return res.json({
        type: 'direct',
        platform: 'direct',
        title: filename,
        items: [
          {
            url: detected.url,
            category: 'file',
            name: filename,
            ext: path.extname(filename).replace('.', '')
          }
        ]
      });
    }

    // Generic webpage scraper
    const result = await scrapeWebpageAssets(detected.url);
    return res.json(result);
  } catch (err) {
    console.error('[Analyze Error]', err.message);
    return res.status(500).json({ error: 'No downloadable file available.' });
  }
});

/**
 * Proxy download endpoint to bypass CORS and force browser file download.
 */
app.get('/api/download', async (req, res) => {
  try {
    const { url, filename } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).send('Missing url parameter');
    }

    const parsed = new URL(url);
    const upstream = await fetch(parsed.href, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      },
      redirect: 'follow'
    });

    if (!upstream.ok) {
      return res.status(upstream.status).send(`Upstream error: ${upstream.statusText}`);
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const contentLength = upstream.headers.get('content-length');
    const safeName = (filename || path.basename(parsed.pathname) || 'download')
      .replace(/[^\w.\-() ]+/g, '_')
      .slice(0, 120);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);

    const isSnapchatVideo = parsed.hostname.includes('sc-cdn.net') && contentType.includes('video');
    if (isSnapchatVideo) {
      const buf = Buffer.from(await upstream.arrayBuffer());
      const tmpIn = path.join(os.tmpdir(), `snap_in_${Date.now()}.mp4`);
      const tmpOut = path.join(os.tmpdir(), `snap_out_${Date.now()}.mp4`);
      fs.writeFileSync(tmpIn, buf);
      const scriptPath = path.join(__dirname, '..', 'remove_snapchat_watermark_v2.py');
      const pyBin = process.platform === 'win32' ? 'python' : 'python3';

      const cleaned = await new Promise((resolve) => {
        execFile(pyBin, [scriptPath, tmpIn, tmpOut, '--fast'], { timeout: 120000 }, (err) => {
          if (!err && fs.existsSync(tmpOut)) {
            resolve(fs.readFileSync(tmpOut));
          } else {
            resolve(null);
          }
          try { fs.unlinkSync(tmpIn); } catch (_) {}
          try { fs.unlinkSync(tmpOut); } catch (_) {}
        });
      });

      const finalBuf = cleaned || buf;
      res.setHeader('Content-Length', finalBuf.length);
      return res.send(finalBuf);
    }

    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    if (upstream.body) {
      Readable.fromWeb(upstream.body).pipe(res);
    } else {
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    }
  } catch (err) {
    console.error('[Download Error]', err.message);
    if (!res.headersSent) {
      res.status(500).send('Download failed: ' + err.message);
    }
  }
});

app.listen(PORT, () => {
  console.log(`Universal Downloader running at http://localhost:${PORT}`);
});

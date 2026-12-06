const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function getUnlockedChromeProfile() {
  try {
    const localAppData = process.env.LOCALAPPDATA;
    if (!localAppData) return null;
    const chromeUserData = path.join(localAppData, 'Google', 'Chrome', 'User Data');
    const cookiesSrc = path.join(chromeUserData, 'Default', 'Network', 'Cookies');
    const localStateSrc = path.join(chromeUserData, 'Local State');
    if (!fs.existsSync(cookiesSrc) || !fs.existsSync(localStateSrc)) return null;

    const tmpProfile = path.join(os.tmpdir(), 'downloadgb_chrome_profile');
    const tmpNetwork = path.join(tmpProfile, 'Default', 'Network');
    fs.mkdirSync(tmpNetwork, { recursive: true });
    fs.copyFileSync(localStateSrc, path.join(tmpProfile, 'Local State'));
    fs.copyFileSync(cookiesSrc, path.join(tmpNetwork, 'Cookies'));
    return tmpProfile;
  } catch {
    return null;
  }
}

/**
 * Runs `python -m yt_dlp -J --no-playlist <url>` and returns structured media info & formats.
 * @param {string} url
 * @param {string} platform
 */
function extractMediaInfo(url, platform) {
  const cookiesFile = process.env.COOKIES_FILE || path.join(__dirname, '..', '..', 'cookies.txt');
  const proxyUrl = process.env.YTDLP_PROXY || process.env.PROXY_URL || '';

  const runYtDlp = (useSession) =>
    new Promise((resolve, reject) => {
      const args = ['-m', 'yt_dlp', '-J', '--no-playlist', '--no-warnings'];
      if (platform === 'youtube') {
        args.push('--extractor-args', 'youtube:player_client=tv,web_embedded,android');
      }
      if (useSession) {
        if (proxyUrl) args.push('--proxy', proxyUrl);
        if (fs.existsSync(cookiesFile)) {
          args.push('--cookies', cookiesFile);
        } else {
          const unlockedProfile = getUnlockedChromeProfile();
          args.push('--cookies-from-browser', unlockedProfile ? `chrome:${unlockedProfile}` : 'chrome');
        }
      }
      args.push(url);
      execFile('python', args, { maxBuffer: 25 * 1024 * 1024, timeout: 45000 }, (err, stdout, stderr) => {
        if (err) {
          return reject(new Error(stderr?.trim() || err.message || 'Failed to extract media info'));
        }
        resolve(stdout);
      });
    });

  return runYtDlp(true)
    .catch(() => runYtDlp(false))
    .then((stdout) => {
      const data = JSON.parse(stdout);
      const rawFormats = Array.isArray(data.formats) ? data.formats : [];

        // Filter and format useful downloadable formats
        const formats = rawFormats
          .filter((f) => f.url && (f.vcodec !== 'none' || f.acodec !== 'none'))
          .map((f) => {
            const hasVideo = f.vcodec && f.vcodec !== 'none';
            const hasAudio = f.acodec && f.acodec !== 'none';
            let kind = 'video+audio';
            if (hasVideo && !hasAudio) kind = 'video-only';
            if (!hasVideo && hasAudio) kind = 'audio-only';

            const resolution = f.height ? `${f.height}p` : (f.resolution || (kind === 'audio-only' ? 'Audio' : 'Unknown'));
            const sizeBytes = f.filesize || f.filesize_approx || null;

            return {
              formatId: f.format_id,
              ext: f.ext || 'mp4',
              resolution,
              height: f.height || 0,
              fps: f.fps || null,
              kind,
              note: f.format_note || '',
              sizeBytes,
              url: f.url,
              vcodec: f.vcodec,
              acodec: f.acodec
            };
          })
          // Sort: video+audio first, then highest resolution
          .sort((a, b) => {
            const kindOrder = { 'video+audio': 0, 'video-only': 1, 'audio-only': 2 };
            if (kindOrder[a.kind] !== kindOrder[b.kind]) {
              return kindOrder[a.kind] - kindOrder[b.kind];
            }
            return (b.height || 0) - (a.height || 0);
          });

        return {
          type: 'media',
          platform,
          title: data.title || 'Untitled Media',
          thumbnail: data.thumbnail || null,
          duration: data.duration || null,
          uploader: data.uploader || data.channel || null,
          formats
        };
    });
}

module.exports = { extractMediaInfo };

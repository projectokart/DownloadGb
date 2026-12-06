/**
 * Section-by-section modular frontend utilities (Material Design 3 Table View).
 */
window.DownloadUtilities = (function () {
  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildDownloadHref(url, filename) {
    const params = new URLSearchParams({ url, filename: filename || 'download' });
    return `/api/download?${params.toString()}`;
  }

  function renderHeader(data) {
    const thumbHtml = data.thumbnail
      ? `<img class="result-thumb" src="${escapeHtml(data.thumbnail)}" alt="Thumbnail" />`
      : '';
    return `
      <div class="result-header">
        ${thumbHtml}
        <div class="result-meta">
          <span class="m3-chip">${escapeHtml(data.platform || data.type)}</span>
          <h2 class="result-title">${escapeHtml(data.title || 'Downloadable Content')}</h2>
        </div>
      </div>
    `;
  }

  function renderMediaFormats(data) {
    const formats = data.formats || [];
    if (!formats.length) {
      return `<div class="m3-card">${renderHeader(data)}<p class="status-msg" style="padding:20px;">No downloadable formats found.</p></div>`;
    }

    const rows = formats.map((f) => {
      const sizeStr = formatBytes(f.sizeBytes);
      const kindLabel = f.kind === 'audio-only' ? 'Audio' : (f.kind === 'video-only' ? 'Video Only' : 'Video + Audio');
      const safeTitle = (data.title || 'video').replace(/[^\w\- ]+/g, '').trim() || 'video';
      const filename = `${safeTitle}_${f.resolution}.${f.ext}`;
      const href = buildDownloadHref(f.url, filename);

      return `
        <tr>
          <td><span class="m3-chip">${escapeHtml(f.resolution)}</span></td>
          <td class="cell-name">${escapeHtml(f.ext.toUpperCase())} &middot; ${escapeHtml(kindLabel)}</td>
          <td class="cell-muted">${escapeHtml(sizeStr)}</td>
          <td class="cell-action">
            <a class="m3-tonal-btn" href="${escapeHtml(href)}" download="${escapeHtml(filename)}">
              <span class="material-symbols-outlined">download</span>
              <span>Download</span>
            </a>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="m3-card">
        ${renderHeader(data)}
        <div class="table-wrapper">
          <table class="m3-table">
            <thead>
              <tr>
                <th>Quality</th>
                <th>Format</th>
                <th>Size</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAssetList(data) {
    const items = data.items || [];
    if (!items.length) {
      return `<div class="m3-card">${renderHeader(data)}<p class="status-msg" style="padding:20px;">No downloadable files found on this page.</p></div>`;
    }

    const rows = items.map((item) => {
      const extLabel = item.ext ? `.${item.ext}` : item.category;
      const filename = item.name || `file${item.ext ? '.' + item.ext : ''}`;
      const href = buildDownloadHref(item.url, filename);

      return `
        <tr>
          <td><span class="m3-chip">${escapeHtml(item.category)}</span></td>
          <td class="cell-name" title="${escapeHtml(item.url)}">${escapeHtml(item.name)}</td>
          <td class="cell-muted">${escapeHtml(extLabel)}</td>
          <td class="cell-action">
            <a class="m3-tonal-btn" href="${escapeHtml(href)}" download="${escapeHtml(filename)}">
              <span class="material-symbols-outlined">download</span>
              <span>Download</span>
            </a>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="m3-card">
        ${renderHeader(data)}
        <div class="table-wrapper">
          <table class="m3-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>File Name</th>
                <th>Extension</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  return {
    youtube: renderMediaFormats,
    instagram: renderMediaFormats,
    twitter: renderMediaFormats,
    snapchat: renderMediaFormats,
    media: renderMediaFormats,
    telegram: renderAssetList,
    webpage: renderAssetList,
    direct: renderAssetList
  };
})();

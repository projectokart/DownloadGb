(function () {
  const form = document.getElementById('download-form');
  const urlInput = document.getElementById('url-input');
  const downloadBtn = document.getElementById('download-btn');
  const statusMsg = document.getElementById('status-msg');
  const resultsSection = document.getElementById('results-section');
  const searchSection = document.querySelector('.search-section');

  function setStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.classList.toggle('error', isError);
    statusMsg.classList.remove('hidden');
  }

  function clearStatus() {
    statusMsg.classList.add('hidden');
    statusMsg.textContent = '';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawUrl = urlInput.value.trim();
    if (!rawUrl) return;

    downloadBtn.disabled = true;
    downloadBtn.innerHTML = '<span class="material-symbols-outlined">hourglass_top</span>';
    resultsSection.classList.add('hidden');
    resultsSection.innerHTML = '';
    setStatus('Detecting URL and extracting downloadable files...');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze URL');
      }

      clearStatus();
      searchSection.classList.add('compact');

      // Route to the matching section utility
      const utility =
        window.DownloadUtilities[data.platform] ||
        window.DownloadUtilities[data.type] ||
        window.DownloadUtilities.webpage;

      resultsSection.innerHTML = utility(data);
      resultsSection.classList.remove('hidden');
    } catch (err) {
      setStatus(err.message || 'Something went wrong.', true);
    } finally {
      downloadBtn.disabled = false;
      downloadBtn.innerHTML = '<span class="material-symbols-outlined">download</span>';
    }
  });
})();

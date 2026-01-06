// Content script for handling text selection and displaying translations

let currentTooltip = null;
let currentSelection = null;

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSelection') {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text) {
      currentSelection = {
        text: text,
        range: selection.getRangeAt(0),
      };
      sendResponse({ text: text });
    } else {
      sendResponse({ text: '' });
    }
    return true; // Indicate we will respond asynchronously
  } else if (request.action === 'showTranslation') {
    showTranslationTooltip(request);
    sendResponse({ success: true }); // Always send response
    return true;
  }

  // Don't return true for unhandled messages
  return false;
});

// Show translation popup (fixed position, bottom-right corner)
function showTranslationTooltip(data) {
  // Save current selection for reference
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    currentSelection = {
      text: selection.toString().trim(),
      range: selection.getRangeAt(0),
    };
  }

  // If popup already exists, update its content instead of recreating
  if (currentTooltip) {
    updateTooltipContent(currentTooltip, data);
    return;
  }

  // Create new popup
  const tooltip = document.createElement('div');
  tooltip.id = 'translation-tooltip';
  tooltip.className = 'translation-tooltip';

  // Set initial content
  updateTooltipContent(tooltip, data);

  document.body.appendChild(tooltip);
  currentTooltip = tooltip;

  // Animate in with a smooth bounce effect
  setTimeout(() => {
    tooltip.classList.add('visible');
  }, 10);
}

// Update popup content (loading -> translation -> error)
function updateTooltipContent(tooltip, data) {
  if (data.loading) {
    tooltip.innerHTML = `
      <div class="translation-loading">
        <div class="translation-spinner"></div>
        <div>Translating...</div>
      </div>
    `;
  } else if (data.error) {
    tooltip.innerHTML = `
      <div class="translation-error">
        <div class="translation-error-icon">⚠️</div>
        <div class="translation-error-message">${escapeHtml(data.error)}</div>
        <button class="translation-close">Close</button>
      </div>
    `;
    // Re-attach event listeners after updating HTML
    setupTooltipEventListeners(tooltip, data);
  } else {
    const sourceLang = getLanguageName(data.sourceLanguage);
    const targetLang = getLanguageName(data.targetLanguage);

    tooltip.innerHTML = `
      <div class="translation-header">
        <span class="translation-lang-info">${sourceLang} → ${targetLang}</span>
        <button class="translation-close" title="Close">×</button>
      </div>
      <div class="translation-content">
        <div class="translation-result">${escapeHtml(data.translation)}</div>
      </div>
      <div class="translation-footer">
        <button class="translation-copy" title="Copy translation">
          <span class="copy-icon">📋</span> Copy
        </button>
        <div class="translation-original-text">${escapeHtml(
          data.originalText.substring(0, 100)
        )}${data.originalText.length > 100 ? '...' : ''}</div>
      </div>
    `;
    // Re-attach event listeners after updating HTML
    setupTooltipEventListeners(tooltip, data);
  }
}

// Setup event listeners for popup
function setupTooltipEventListeners(tooltip, data) {
  // Close button
  const closeBtn = tooltip.querySelector('.translation-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeTooltip();
    });
  }

  // Copy button
  const copyBtn = tooltip.querySelector('.translation-copy');
  if (copyBtn && data.translation) {
    copyBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(data.translation);
        copyBtn.innerHTML = '<span class="copy-icon">✓</span> Copied!';
        setTimeout(() => {
          copyBtn.innerHTML = '<span class="copy-icon">📋</span> Copy';
        }, 2000);
      } catch (err) {
        console.error('Failed to copy:', err);
      }
    });
  }

  // Prevent clicks inside popup from propagating
  tooltip.addEventListener('click', (e) => {
    e.stopPropagation();
  });
}

// Remove popup
function removeTooltip() {
  if (currentTooltip) {
    currentTooltip.classList.remove('visible');
    setTimeout(() => {
      if (currentTooltip && currentTooltip.parentNode) {
        currentTooltip.parentNode.removeChild(currentTooltip);
      }
      currentTooltip = null;
      currentSelection = null;
    }, 300); // Match animation duration
  }
}

// Close popup on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && currentTooltip) {
    removeTooltip();
  }
});

// Fixed-position popup behavior:
// The translation popup appears in the bottom-right corner and STAYS there.
// It only closes when:
// 1. User clicks the × close button
// 2. User presses Escape key
// 3. A new translation is requested (replaces the current popup)
// This ensures the popup is stable and doesn't disappear unexpectedly.

// Utility function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Get language name from code
function getLanguageName(code) {
  const languages = {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    it: 'Italian',
    pt: 'Portuguese',
    ru: 'Russian',
    ja: 'Japanese',
    ko: 'Korean',
    zh: 'Chinese',
    'zh-CN': 'Chinese (Simplified)',
    'zh-TW': 'Chinese (Traditional)',
    ar: 'Arabic',
    hi: 'Hindi',
    nl: 'Dutch',
    pl: 'Polish',
    tr: 'Turkish',
    sv: 'Swedish',
    da: 'Danish',
    no: 'Norwegian',
    fi: 'Finnish',
    cs: 'Czech',
    el: 'Greek',
    he: 'Hebrew',
    th: 'Thai',
    vi: 'Vietnamese',
    id: 'Indonesian',
    ms: 'Malay',
    uk: 'Ukrainian',
    ro: 'Romanian',
    hu: 'Hungarian',
    bg: 'Bulgarian',
    hr: 'Croatian',
    sk: 'Slovak',
    sl: 'Slovenian',
    lt: 'Lithuanian',
    lv: 'Latvian',
    et: 'Estonian',
  };

  return languages[code] || code.toUpperCase();
}

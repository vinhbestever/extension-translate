// Content script for handling text selection and displaying translations

let currentTooltip = null;
let currentSelection = null;
let currentSpeakerButton = null;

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
          <div class="translation-result-with-audio">
            <div class="translation-result">${escapeHtml(
              data.translation
            )}</div>
            <button class="translation-speaker-btn" data-text="${escapeHtml(
              data.translation
            )}" data-lang="${
      data.targetLanguage
    }" title="Listen to translation">
              <svg class="speaker-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M11 5L6 9H2V15H6L11 19V5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path class="sound-wave" d="M15.54 8.46C16.4774 9.39764 17.0039 10.6692 17.0039 11.995C17.0039 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path class="sound-wave" d="M18.07 5.93C19.9447 7.80528 20.9979 10.3462 20.9979 13C20.9979 15.6538 19.9447 18.1947 18.07 20.07" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
      </div>
      <div class="translation-footer">
        <button class="translation-copy" title="Copy translation">
          <span class="copy-icon"></span> Copy
        </button>
          <div class="translation-original-with-audio">
            <div class="translation-original-text">${escapeHtml(
              data.originalText.substring(0, 100)
            )}${data.originalText.length > 100 ? '...' : ''}</div>
            <button class="translation-speaker-btn translation-speaker-btn-small" data-text="${escapeHtml(
              data.originalText
            )}" data-lang="${
      data.sourceLanguage
    }" title="Listen to original text">
              <svg class="speaker-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M11 5L6 9H2V15H6L11 19V5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path class="sound-wave" d="M15.54 8.46C16.4774 9.39764 17.0039 10.6692 17.0039 11.995C17.0039 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path class="sound-wave" d="M18.07 5.93C19.9447 7.80528 20.9979 10.3462 20.9979 13C20.9979 15.6538 19.9447 18.1947 18.07 20.07" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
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
          copyBtn.innerHTML = '<span class="copy-icon"></span> Copy';
        }, 2000);
      } catch (err) {
        console.error('Failed to copy:', err);
      }
    });
  }

  // Speaker buttons for text-to-speech
  const speakerButtons = tooltip.querySelectorAll('.translation-speaker-btn');
  speakerButtons.forEach((button) => {
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      const text = button.getAttribute('data-text');
      const lang = button.getAttribute('data-lang');
      if (text && lang) {
        speakText(text, lang, button);
      }
    });
  });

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

// Text-to-speech functionality using Web Speech API
function speakText(text, languageCode, button) {
  // Check if browser supports speech synthesis
  if (!window.speechSynthesis) {
    console.error('Speech synthesis not supported in this browser');
    return;
  }

  // If already speaking, stop it
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();

    // If clicking the same button that's currently speaking, just stop
    if (currentSpeakerButton === button) {
      button.classList.remove('speaking');
      currentSpeakerButton = null;
      return;
    }
  }

  // Remove speaking class from previous button
  if (currentSpeakerButton) {
    currentSpeakerButton.classList.remove('speaking');
  }

  // Create utterance
  const utterance = new SpeechSynthesisUtterance(text);

  // Set language - map common codes to proper locale codes
  const localeMap = {
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    it: 'it-IT',
    pt: 'pt-PT',
    ru: 'ru-RU',
    ja: 'ja-JP',
    ko: 'ko-KR',
    zh: 'zh-CN',
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
    ar: 'ar-SA',
    hi: 'hi-IN',
    nl: 'nl-NL',
    pl: 'pl-PL',
    tr: 'tr-TR',
    sv: 'sv-SE',
    da: 'da-DK',
    no: 'no-NO',
    fi: 'fi-FI',
    cs: 'cs-CZ',
    el: 'el-GR',
    he: 'he-IL',
    th: 'th-TH',
    vi: 'vi-VN',
    id: 'id-ID',
    ms: 'ms-MY',
    uk: 'uk-UA',
    ro: 'ro-RO',
    hu: 'hu-HU',
    bg: 'bg-BG',
    hr: 'hr-HR',
    sk: 'sk-SK',
    sl: 'sl-SI',
    lt: 'lt-LT',
    lv: 'lv-LV',
    et: 'et-EE',
  };

  utterance.lang = localeMap[languageCode] || languageCode || 'en-US';

  // Try to find a voice for this language
  const voices = window.speechSynthesis.getVoices();
  const matchingVoice = voices.find(
    (voice) =>
      voice.lang.startsWith(languageCode) || voice.lang === utterance.lang
  );

  if (matchingVoice) {
    utterance.voice = matchingVoice;
  }

  // Set speech parameters
  utterance.rate = 0.9; // Slightly slower for clarity
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  // Add speaking class to button
  button.classList.add('speaking');
  currentSpeakerButton = button;

  // Handle speech events
  utterance.onend = () => {
    button.classList.remove('speaking');
    if (currentSpeakerButton === button) {
      currentSpeakerButton = null;
    }
  };

  utterance.onerror = (event) => {
    console.error('Speech synthesis error:', event);
    button.classList.remove('speaking');
    if (currentSpeakerButton === button) {
      currentSpeakerButton = null;
    }
  };

  // Speak the text
  window.speechSynthesis.speak(utterance);
}

// Load voices when they become available
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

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

// ============================================
// YouTube Subtitle Hover Translation Feature
// ============================================

let subtitleTranslationMode = 'word'; // 'word' or 'sentence'
let enableSubtitleHover = true;
let subtitleObserver = null;
let currentSubtitleTooltip = null;
let subtitleHoverTimeout = null;
let subtitleHideTimeout = null;
let translationCache = new Map(); // Cache translations to reduce API calls
let isProcessingSubtitle = false;
let currentHoveredWord = null;
let isTooltipActive = false; // Flag to prevent hiding when tooltip is being used
let wasVideoPlaying = false; // Track if video was playing before pause

// Load subtitle settings
chrome.storage.sync.get({
  enableSubtitleHover: true,
  subtitleTranslationMode: 'word'
}, (settings) => {
  enableSubtitleHover = settings.enableSubtitleHover;
  subtitleTranslationMode = settings.subtitleTranslationMode;
});

// Listen for settings changes
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync') {
    if (changes.enableSubtitleHover) {
      enableSubtitleHover = changes.enableSubtitleHover.newValue;
      if (!enableSubtitleHover) {
        cleanupSubtitleFeature();
      } else if (isYouTubePage()) {
        initYouTubeSubtitleWatcher();
      }
    }
    if (changes.subtitleTranslationMode) {
      subtitleTranslationMode = changes.subtitleTranslationMode.newValue;
    }
  }
});

// Check if current page is YouTube
function isYouTubePage() {
  return window.location.hostname === 'www.youtube.com' || 
         window.location.hostname === 'youtube.com' ||
         window.location.hostname === 'm.youtube.com';
}

// Initialize YouTube subtitle watcher
function initYouTubeSubtitleWatcher() {
  if (!enableSubtitleHover || !isYouTubePage()) {
    return;
  }

  // Clean up existing observer if any
  if (subtitleObserver) {
    subtitleObserver.disconnect();
  }

  // Wait for YouTube player to load
  const checkForSubtitles = () => {
    const captionContainer = document.querySelector('.ytp-caption-window-container');
    
    if (captionContainer) {
      // Create MutationObserver to watch for subtitle changes
      subtitleObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' || mutation.type === 'characterData') {
            processSubtitleElements();
          }
        });
      });

      // Start observing the caption container
      subtitleObserver.observe(captionContainer, {
        childList: true,
        subtree: true,
        characterData: true,
        characterDataOldValue: false
      });

      // Process initial subtitle elements
      processSubtitleElements();
    } else {
      // Retry after a short delay if captions not found yet
      setTimeout(checkForSubtitles, 500);
    }
  };

  checkForSubtitles();
}

// Process subtitle elements
function processSubtitleElements() {
  if (isProcessingSubtitle) return;
  isProcessingSubtitle = true;

  // Use requestAnimationFrame to avoid blocking
  requestAnimationFrame(() => {
    const captionSegments = document.querySelectorAll('.ytp-caption-segment');
    
    captionSegments.forEach(segment => {
      // Skip if already processed
      if (segment.hasAttribute('data-subtitle-processed')) {
        return;
      }

      // Mark as processed
      segment.setAttribute('data-subtitle-processed', 'true');
      
      // Wrap words in the subtitle
      wrapSubtitleWords(segment);
    });

    isProcessingSubtitle = false;
  });
}

// Initialize on page load if on YouTube
if (isYouTubePage()) {
  // Wait for page to be fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initYouTubeSubtitleWatcher);
  } else {
    initYouTubeSubtitleWatcher();
  }

  // Also reinitialize when navigating within YouTube (SPA navigation)
  let lastUrl = location.href;
  new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      setTimeout(initYouTubeSubtitleWatcher, 1000);
    }
  }).observe(document.body, { childList: true, subtree: true });
}

// Cleanup subtitle feature
function cleanupSubtitleFeature() {
  if (subtitleObserver) {
    subtitleObserver.disconnect();
    subtitleObserver = null;
  }
  
  // Clear all timeouts
  if (subtitleHoverTimeout) {
    clearTimeout(subtitleHoverTimeout);
    subtitleHoverTimeout = null;
  }
  if (subtitleHideTimeout) {
    clearTimeout(subtitleHideTimeout);
    subtitleHideTimeout = null;
  }
  
  isTooltipActive = false;
  wasVideoPlaying = false;
  hideSubtitleTooltip();
  currentHoveredWord = null;
  
  // Resume video if was paused
  playYouTubeVideo();
  
  // Remove all processed markers and word wrappers
  document.querySelectorAll('[data-subtitle-processed]').forEach(el => {
    el.removeAttribute('data-subtitle-processed');
  });
}

// Wrap individual words in subtitle for hover functionality
function wrapSubtitleWords(element) {
  const text = element.textContent;
  if (!text || !text.trim()) return;

  // Split text into words and punctuation while preserving structure
  // This regex captures words (including contractions) and punctuation separately
  const tokens = text.match(/[\w'-]+|[^\w\s]|\s+/g);
  if (!tokens) return;

  // Create a document fragment for better performance
  const fragment = document.createDocumentFragment();

  tokens.forEach(token => {
    if (/^\s+$/.test(token)) {
      // Preserve whitespace
      fragment.appendChild(document.createTextNode(token));
    } else if (/^[\w'-]+$/.test(token)) {
      // This is a word - wrap it in a span
      const span = document.createElement('span');
      span.className = 'subtitle-word';
      span.setAttribute('data-word', token);
      span.textContent = token;
      
      // Get the full sentence for sentence mode
      span.setAttribute('data-sentence', text);
      
      // Add hover listeners
      setupWordHoverListeners(span);
      
      fragment.appendChild(span);
    } else {
      // Punctuation - keep as text node
      fragment.appendChild(document.createTextNode(token));
    }
  });

  // Replace element content with wrapped version
  element.textContent = '';
  element.appendChild(fragment);
}

// Setup hover listeners for a word span
function setupWordHoverListeners(wordSpan) {
  wordSpan.addEventListener('mouseenter', (e) => {
    // Clear any pending timeouts
    if (subtitleHoverTimeout) {
      clearTimeout(subtitleHoverTimeout);
    }
    if (subtitleHideTimeout) {
      clearTimeout(subtitleHideTimeout);
      subtitleHideTimeout = null;
    }

    currentHoveredWord = wordSpan;

    // Debounce: wait 300ms before translating
    subtitleHoverTimeout = setTimeout(() => {
      handleSubtitleHover(wordSpan, e);
    }, 300);
  });

  wordSpan.addEventListener('mouseleave', () => {
    // Clear pending translation if hasn't happened yet
    if (subtitleHoverTimeout) {
      clearTimeout(subtitleHoverTimeout);
      subtitleHoverTimeout = null;
      // If translation hasn't started, resume video
      if (!currentSubtitleTooltip) {
        playYouTubeVideo();
      }
    }

    // Don't schedule hide if tooltip is active (being interacted with)
    if (isTooltipActive) {
      return;
    }

    // Schedule hide check after a short delay (allows moving to tooltip)
    if (subtitleHideTimeout) {
      clearTimeout(subtitleHideTimeout);
    }
    
    subtitleHideTimeout = setTimeout(() => {
      // Only hide if not hovering the tooltip and tooltip is not active
      if (!isMouseOverTooltip() && !isTooltipActive) {
        hideSubtitleTooltip();
        currentHoveredWord = null;
      } else if (!isMouseOverTooltip() && !document.querySelector('.subtitle-word:hover')) {
        // Force play if somehow tooltip disappeared but video still paused
        playYouTubeVideo();
      }
    }, 300);
  });
}

// Handle subtitle hover event
function handleSubtitleHover(wordSpan, event) {
  if (!enableSubtitleHover) return;

  // Pause video when hovering subtitle (only first time)
  if (!currentSubtitleTooltip) {
    pauseYouTubeVideo();
  }

  // Determine what text to translate based on mode
  let textToTranslate;
  if (subtitleTranslationMode === 'word') {
    textToTranslate = wordSpan.getAttribute('data-word');
  } else {
    textToTranslate = wordSpan.getAttribute('data-sentence');
  }

  if (!textToTranslate || !textToTranslate.trim()) return;

  // Check cache first
  const cacheKey = `${textToTranslate}:${subtitleTranslationMode}`;
  if (translationCache.has(cacheKey)) {
    const cachedTranslation = translationCache.get(cacheKey);
    showSubtitleTooltip(textToTranslate, cachedTranslation.translation, wordSpan, cachedTranslation.targetLang);
    return;
  }

  // Show loading state
  showSubtitleTooltip(textToTranslate, 'Translating...', wordSpan, '', true);

  // Get target language from settings
  chrome.storage.sync.get({
    targetLanguage: 'en'
  }, async (settings) => {
    try {
      const translation = await translateSubtitleText(textToTranslate, settings.targetLanguage);
      
      // Cache the translation
      translationCache.set(cacheKey, {
        translation: translation.translatedText,
        targetLang: settings.targetLanguage
      });

      // Limit cache size
      if (translationCache.size > 100) {
        const firstKey = translationCache.keys().next().value;
        translationCache.delete(firstKey);
      }

      // Show translation
      showSubtitleTooltip(textToTranslate, translation.translatedText, wordSpan, settings.targetLanguage);
    } catch (error) {
      console.error('Subtitle translation error:', error);
      showSubtitleTooltip(textToTranslate, 'Translation failed', wordSpan, '', false, true);
    }
  });
}

// Translate subtitle text using background script (more reliable)
function translateSubtitleText(text, targetLanguage) {
  return new Promise((resolve, reject) => {
    // Use background script's translation function (already tested and working)
    chrome.runtime.sendMessage(
      {
        action: 'translateSubtitle',
        text: text,
        targetLanguage: targetLanguage
      },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        
        if (response && response.success) {
          resolve({
            translatedText: response.translation,
            detectedSourceLanguage: response.sourceLanguage
          });
        } else {
          reject(new Error(response?.error || 'Translation failed'));
        }
      }
    );
  });
}

// Language detection is now handled by background script

// Show subtitle tooltip
function showSubtitleTooltip(originalText, translationText, targetElement, targetLang, isLoading = false, isError = false) {
  // If updating existing tooltip, just update content
  if (currentSubtitleTooltip && !isLoading) {
    updateSubtitleTooltipContent(currentSubtitleTooltip, originalText, translationText, isError);
    return;
  }
  
  // Remove existing tooltip only if creating new one
  if (currentSubtitleTooltip && isLoading) {
    hideSubtitleTooltip();
  }

  // Create tooltip element
  const tooltip = document.createElement('div');
  tooltip.className = 'subtitle-translation-tooltip';
  tooltip.id = 'subtitle-translation-tooltip';
  
  // Mark tooltip as active
  isTooltipActive = true;

  if (isLoading) {
    tooltip.innerHTML = `
      <div class="subtitle-tooltip-loading">
        <div class="subtitle-tooltip-spinner"></div>
      </div>
    `;
  } else if (isError) {
    tooltip.innerHTML = `
      <div class="subtitle-tooltip-content">
        <div class="subtitle-tooltip-error">${escapeHtml(translationText)}</div>
      </div>
    `;
  } else {
    tooltip.innerHTML = `
      <div class="subtitle-tooltip-content">
        <div class="subtitle-tooltip-translation">${escapeHtml(translationText)}</div>
        ${subtitleTranslationMode === 'word' ? `<div class="subtitle-tooltip-original">${escapeHtml(originalText)}</div>` : ''}
      </div>
    `;
  }

  // Position tooltip near the word
  document.body.appendChild(tooltip);
  currentSubtitleTooltip = tooltip;

  // Calculate position - ALWAYS position above subtitle
  const rect = targetElement.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  
  // Position above the word with generous spacing to avoid blocking subtitle
  let top = rect.top - tooltipRect.height - 20; // Increased to 50px for better clearance
  let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);

  // ALWAYS keep above - if not enough room, position at top of viewport
  if (top < 10) {
    top = 10; // Don't go below subtitle, stay at top of screen instead
  }
  
  // Adjust horizontal position if off-screen
  if (left < 10) {
    left = 10;
  }
  if (left + tooltipRect.width > window.innerWidth - 10) {
    left = window.innerWidth - tooltipRect.width - 10;
  }

  tooltip.style.top = `${top + window.scrollY}px`;
  tooltip.style.left = `${left + window.scrollX}px`;
  
  // Add indicator if tooltip is at top of screen (might overlap subtitle slightly)
  if (top <= 10) {
    tooltip.style.marginTop = '0';
  }

  // Add visible class for animation
  setTimeout(() => {
    tooltip.classList.add('visible');
  }, 10);

  // Add mouse enter/leave for tooltip itself
  tooltip.addEventListener('mouseenter', () => {
    // Keep tooltip visible when hovering over it
    isTooltipActive = true;
    if (subtitleHoverTimeout) {
      clearTimeout(subtitleHoverTimeout);
    }
    if (subtitleHideTimeout) {
      clearTimeout(subtitleHideTimeout);
      subtitleHideTimeout = null;
    }
  });

  tooltip.addEventListener('mouseleave', () => {
    // Mark as not active
    isTooltipActive = false;
    
    // Hide tooltip after a delay when mouse leaves tooltip
    if (subtitleHideTimeout) {
      clearTimeout(subtitleHideTimeout);
    }
    subtitleHideTimeout = setTimeout(() => {
      // Check if not back on a word and not hovering tooltip
      const isHoveringWord = document.querySelector('.subtitle-word:hover') !== null;
      if (!isHoveringWord && !isMouseOverTooltip()) {
        hideSubtitleTooltip(); // This will also resume video
        currentHoveredWord = null;
      } else if (!isHoveringWord) {
        // Force resume video if user left completely
        playYouTubeVideo();
      }
    }, 300);
  });
}

// Hide subtitle tooltip
function hideSubtitleTooltip() {
  // Don't hide if tooltip is active (being interacted with)
  if (isTooltipActive && isMouseOverTooltip()) {
    return;
  }
  
  // Resume video when tooltip is hidden
  playYouTubeVideo();
  
  // Clear any pending hide timeouts
  if (subtitleHideTimeout) {
    clearTimeout(subtitleHideTimeout);
    subtitleHideTimeout = null;
  }
  
  isTooltipActive = false;
  
  if (currentSubtitleTooltip) {
    currentSubtitleTooltip.classList.remove('visible');
    setTimeout(() => {
      if (currentSubtitleTooltip && currentSubtitleTooltip.parentNode) {
        currentSubtitleTooltip.parentNode.removeChild(currentSubtitleTooltip);
      }
      currentSubtitleTooltip = null;
    }, 200);
  }
}

// Check if mouse is over tooltip
function isMouseOverTooltip() {
  return currentSubtitleTooltip && currentSubtitleTooltip.matches(':hover');
}

// Pause YouTube video
function pauseYouTubeVideo() {
  const video = document.querySelector('video');
  if (video && !video.paused) {
    wasVideoPlaying = true; // Video was playing, remember this
    video.pause();
  }
  // Don't set wasVideoPlaying = false here!
  // If video is already paused, keep the existing state
  // because we might have paused it earlier
}

// Resume YouTube video
function playYouTubeVideo() {
  const video = document.querySelector('video');
  if (video && wasVideoPlaying) {
    video.play();
    wasVideoPlaying = false;
  }
}

// Update tooltip content without recreating it
function updateSubtitleTooltipContent(tooltip, originalText, translationText, isError = false) {
  if (!tooltip) return;
  
  if (isError) {
    tooltip.innerHTML = `
      <div class="subtitle-tooltip-content">
        <div class="subtitle-tooltip-error">⚠️ ${escapeHtml(translationText)}</div>
      </div>
    `;
  } else {
    tooltip.innerHTML = `
      <div class="subtitle-tooltip-content">
        <div class="subtitle-tooltip-translation">${escapeHtml(translationText)}</div>
        ${subtitleTranslationMode === 'word' ? `<div class="subtitle-tooltip-original">${escapeHtml(originalText)}</div>` : ''}
      </div>
    `;
  }
  
  // Ensure visible class is there
  if (!tooltip.classList.contains('visible')) {
    setTimeout(() => {
      tooltip.classList.add('visible');
    }, 10);
  }
}

// No longer needed - removed buttons
// Tooltip will close automatically when mouse leaves

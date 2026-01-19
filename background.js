// Background service worker for handling translation requests

// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translateText',
    title: 'Translate "%s"',
    contexts: ['selection'],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'translateText' && info.selectionText) {
    translateText(info.selectionText, tab.id);
  }
});

// Handle keyboard shortcut
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'translate-selection') {
    // Request selected text from content script
    chrome.tabs.sendMessage(tab.id, { action: 'getSelection' }, (response) => {
      if (response && response.text) {
        translateText(response.text, tab.id);
      }
    });
  }
});

// Main translation function
async function translateText(text, tabId) {
  try {
    // Get settings from storage
    const settings = await chrome.storage.sync.get({
      targetLanguage: 'en',
    });

    // Show loading state
    chrome.tabs.sendMessage(tabId, {
      action: 'showTranslation',
      loading: true,
    });

    // Call MyMemory Translation API (FREE - no API key needed!)
    const translation = await callMyMemoryAPI(text, settings.targetLanguage);

    // Send translation result to content script
    chrome.tabs.sendMessage(tabId, {
      action: 'showTranslation',
      translation: translation.translatedText,
      sourceLanguage: translation.detectedSourceLanguage,
      targetLanguage: settings.targetLanguage,
      originalText: text,
    });
  } catch (error) {
    console.error('Translation error:', error);
    chrome.tabs.sendMessage(tabId, {
      action: 'showTranslation',
      error: getErrorMessage(error),
    });
  }
}

// Simple language detection based on character patterns
function detectLanguage(text) {
  // Remove whitespace for analysis
  const cleanText = text.replace(/\s+/g, '');

  // Check for Chinese characters
  if (/[\u4e00-\u9fff]/.test(cleanText)) {
    return 'zh-CN';
  }

  // Check for Japanese characters (Hiragana, Katakana, Kanji)
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(cleanText)) {
    return 'ja';
  }

  // Check for Korean characters
  if (/[\uac00-\ud7af]/.test(cleanText)) {
    return 'ko';
  }

  // Check for Arabic characters
  if (/[\u0600-\u06ff]/.test(cleanText)) {
    return 'ar';
  }

  // Check for Thai characters
  if (/[\u0e00-\u0e7f]/.test(cleanText)) {
    return 'th';
  }

  // Check for Hebrew characters
  if (/[\u0590-\u05ff]/.test(cleanText)) {
    return 'he';
  }

  // Check for Cyrillic characters (Russian, etc.)
  if (/[\u0400-\u04ff]/.test(cleanText)) {
    return 'ru';
  }

  // Check for Greek characters
  if (/[\u0370-\u03ff]/.test(cleanText)) {
    return 'el';
  }

  // For Latin-based languages, use English as default
  // This works well as MyMemory can usually handle it even if source is slightly wrong
  return 'en';
}

// Call MyMemory Translation API (FREE!)
// Documentation: https://mymemory.translated.net/doc/spec.php
async function callMyMemoryAPI(text, targetLanguage) {
  // MyMemory API is completely FREE (1000 words/day, no API key needed)
  // Detect source language from text
  let sourceLanguage = detectLanguage(text);

  // If source and target are the same, swap to English
  if (sourceLanguage === targetLanguage) {
    sourceLanguage = sourceLanguage === 'en' ? 'es' : 'en';
  }

  const encodedText = encodeURIComponent(text);
  const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLanguage}|${targetLanguage}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  const data = await response.json();

  // Check for API errors
  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || 'Translation failed');
  }

  return {
    translatedText: data.responseData.translatedText,
    detectedSourceLanguage: sourceLanguage,
  };
}

// Get user-friendly error message
function getErrorMessage(error) {
  const message = error.message || '';

  if (message.includes('quota') || message.includes('QUOTA')) {
    return 'Daily translation limit reached (1000 words/day). Please try again tomorrow or use fewer words.';
  }

  if (message.includes('INVALID')) {
    return 'Invalid request. Please try selecting shorter text.';
  }

  if (message.includes('400')) {
    return 'Bad request. Please try selecting different text.';
  }

  if (message.includes('403')) {
    return 'Access denied. The translation service may be temporarily unavailable.';
  }

  if (message.includes('network') || message.includes('fetch')) {
    return 'Network error. Please check your internet connection and try again.';
  }

  if (message.includes('NO QUERY SPECIFIED')) {
    return 'Please select some text to translate.';
  }

  return `Translation failed: ${message}. Please try again.`;
}

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    translateText(request.text, sender.tab.id);
    sendResponse({ success: true });
    return true; // Indicate async response
  }

  // Handle subtitle translation (returns result directly, no UI update)
  if (request.action === 'translateSubtitle') {
    (async () => {
      try {
        const translation = await callMyMemoryAPI(request.text, request.targetLanguage);
        sendResponse({
          success: true,
          translation: translation.translatedText,
          sourceLanguage: translation.detectedSourceLanguage
        });
      } catch (error) {
        console.error('Subtitle translation error:', error);
        sendResponse({
          success: false,
          error: getErrorMessage(error)
        });
      }
    })();
    return true; // Indicate async response
  }

  // Don't return true for unhandled messages
  return false;
});

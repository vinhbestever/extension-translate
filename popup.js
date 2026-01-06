// Popup script for quick translations

const inputText = document.getElementById('inputText');
const translateBtn = document.getElementById('translateBtn');
const resultBox = document.getElementById('resultBox');
const resultLang = document.getElementById('resultLang');
const resultText = document.getElementById('resultText');
const copyResultBtn = document.getElementById('copyResultBtn');
const errorBox = document.getElementById('errorBox');
const settingsLink = document.getElementById('settingsLink');

let currentTranslation = '';

// Open settings page
settingsLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

// Translate button click
translateBtn.addEventListener('click', async () => {
  const text = inputText.value.trim();
  
  if (!text) {
    showError('Please enter text to translate');
    return;
  }
  
  await translateText(text);
});

// Handle Enter key with Ctrl/Cmd
inputText.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    translateBtn.click();
  }
});

// Translate text
async function translateText(text) {
  hideError();
  hideResult();
  
  // Show loading state
  translateBtn.disabled = true;
  translateBtn.textContent = '⏳ Translating...';
  
  try {
    const result = await performTranslation(text);
    
    if (result.success) {
      showResult(result.translation, result.sourceLanguage, result.targetLanguage);
      currentTranslation = result.translation;
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError('Translation failed: ' + error.message);
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = '🔄 Translate';
  }
}

// Simple language detection based on character patterns
function detectLanguage(text) {
  const cleanText = text.replace(/\s+/g, '');
  
  if (/[\u4e00-\u9fff]/.test(cleanText)) return 'zh-CN';
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(cleanText)) return 'ja';
  if (/[\uac00-\ud7af]/.test(cleanText)) return 'ko';
  if (/[\u0600-\u06ff]/.test(cleanText)) return 'ar';
  if (/[\u0e00-\u0e7f]/.test(cleanText)) return 'th';
  if (/[\u0590-\u05ff]/.test(cleanText)) return 'he';
  if (/[\u0400-\u04ff]/.test(cleanText)) return 'ru';
  if (/[\u0370-\u03ff]/.test(cleanText)) return 'el';
  
  return 'en';
}

// Perform translation using MyMemory API (FREE!)
async function performTranslation(text) {
  try {
    const settings = await chrome.storage.sync.get({ targetLanguage: 'en' });
    
    // Detect source language from text
    let sourceLanguage = detectLanguage(text);
    
    // If source and target are the same, swap to English or Spanish
    if (sourceLanguage === settings.targetLanguage) {
      sourceLanguage = sourceLanguage === 'en' ? 'es' : 'en';
    }
    
    const encodedText = encodeURIComponent(text);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLanguage}|${settings.targetLanguage}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    if (!response.ok) {
      return {
        success: false,
        error: `API request failed with status ${response.status}`
      };
    }
    
    const data = await response.json();
    
    if (data.responseStatus !== 200) {
      return {
        success: false,
        error: data.responseDetails || 'Translation failed'
      };
    }
    
    return {
      success: true,
      translation: data.responseData.translatedText,
      sourceLanguage: sourceLanguage,
      targetLanguage: settings.targetLanguage
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Show translation result
function showResult(translation, sourceLang, targetLang) {
  const sourceName = getLanguageName(sourceLang);
  const targetName = getLanguageName(targetLang);
  
  resultLang.textContent = `${sourceName} → ${targetName}`;
  resultText.textContent = translation;
  resultBox.classList.add('visible');
}

// Hide result
function hideResult() {
  resultBox.classList.remove('visible');
}

// Show error
function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add('visible');
}

// Hide error
function hideError() {
  errorBox.classList.remove('visible');
}

// Copy result to clipboard
copyResultBtn.addEventListener('click', async () => {
  if (!currentTranslation) return;
  
  try {
    await navigator.clipboard.writeText(currentTranslation);
    copyResultBtn.textContent = '✓ Copied!';
    
    setTimeout(() => {
      copyResultBtn.textContent = '📋 Copy';
    }, 2000);
  } catch (error) {
    showError('Failed to copy to clipboard');
  }
});

// Get language name from code
function getLanguageName(code) {
  const languages = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'zh': 'Chinese',
    'zh-CN': 'Chinese (Simplified)',
    'zh-TW': 'Chinese (Traditional)',
    'ar': 'Arabic',
    'hi': 'Hindi',
    'nl': 'Dutch',
    'pl': 'Polish',
    'tr': 'Turkish',
    'sv': 'Swedish',
    'da': 'Danish',
    'no': 'Norwegian',
    'fi': 'Finnish',
    'cs': 'Czech',
    'el': 'Greek',
    'he': 'Hebrew',
    'th': 'Thai',
    'vi': 'Vietnamese',
    'id': 'Indonesian'
  };
  
  return languages[code] || code.toUpperCase();
}

// Auto-focus input on popup open
inputText.focus();


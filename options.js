// Options page script for managing settings

const statusDiv = document.getElementById('status');
const settingsForm = document.getElementById('settingsForm');
const targetLanguageSelect = document.getElementById('targetLanguage');
const testButton = document.getElementById('testButton');
const enableSubtitleHoverCheckbox = document.getElementById('enableSubtitleHover');
const modeWordRadio = document.getElementById('modeWord');
const modeSentenceRadio = document.getElementById('modeSentence');
const subtitleModeGroup = document.getElementById('subtitleModeGroup');

// Load saved settings
chrome.storage.sync.get({
  targetLanguage: 'en',
  enableSubtitleHover: true,
  subtitleTranslationMode: 'word'
}, (settings) => {
  targetLanguageSelect.value = settings.targetLanguage;
  enableSubtitleHoverCheckbox.checked = settings.enableSubtitleHover;
  
  if (settings.subtitleTranslationMode === 'word') {
    modeWordRadio.checked = true;
  } else {
    modeSentenceRadio.checked = true;
  }
  
  // Update subtitle mode group visibility
  updateSubtitleModeVisibility();
});

// Update subtitle mode group visibility based on checkbox
function updateSubtitleModeVisibility() {
  if (enableSubtitleHoverCheckbox.checked) {
    subtitleModeGroup.style.opacity = '1';
    subtitleModeGroup.style.pointerEvents = 'auto';
  } else {
    subtitleModeGroup.style.opacity = '0.5';
    subtitleModeGroup.style.pointerEvents = 'none';
  }
}

enableSubtitleHoverCheckbox.addEventListener('change', updateSubtitleModeVisibility);

// Save settings
settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const targetLanguage = targetLanguageSelect.value;
  const enableSubtitleHover = enableSubtitleHoverCheckbox.checked;
  const subtitleTranslationMode = modeWordRadio.checked ? 'word' : 'sentence';
  
  chrome.storage.sync.set({
    targetLanguage: targetLanguage,
    enableSubtitleHover: enableSubtitleHover,
    subtitleTranslationMode: subtitleTranslationMode
  }, () => {
    showStatus('Settings saved successfully! ✓', 'success');
    
    // Hide success message after 3 seconds
    setTimeout(() => {
      hideStatus();
    }, 3000);
  });
});

// Test translation
testButton.addEventListener('click', async () => {
  testButton.disabled = true;
  testButton.textContent = 'Testing...';
  
  try {
    const result = await testTranslation();
    
    if (result.success) {
      showStatus('✓ Translation works! Test: "Hello" → "' + result.translation + '"', 'success');
    } else {
      showStatus('✗ Test failed: ' + result.error, 'error');
    }
  } catch (error) {
    showStatus('✗ Test failed: ' + error.message, 'error');
  } finally {
    testButton.disabled = false;
    testButton.textContent = 'Test Translation';
  }
});

// Test translation with MyMemory API
async function testTranslation() {
  try {
    const targetLanguage = targetLanguageSelect.value;
    const testText = 'Hello';
    const sourceLanguage = 'en'; // Use English as source for test
    const encodedText = encodeURIComponent(testText);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLanguage}|${targetLanguage}`;
    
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
      translation: data.responseData.translatedText
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Show status message
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
}

// Hide status message
function hideStatus() {
  statusDiv.className = 'status';
}


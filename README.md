# Text Translator - Chrome Extension

A Chrome extension for translating selected text on any webpage. Completely free with no API key required.

![Demo Screenshot](icons/demo.png)

## Summary

This extension enables quick text translation directly in your browser. Select any text on a webpage and translate it instantly using the context menu, keyboard shortcut, or popup interface. Powered by MyMemory Translation API, it supports 100+ languages with automatic source language detection. No registration, no API keys, and no setup needed - just install and start translating.

## Features

### Core Translation
- **Free to Use** - No API key, registration, or credit card required
- **Right-Click Context Menu** - Select text and right-click to translate
- **Keyboard Shortcut** - Press `Ctrl+Shift+T` (or `Cmd+Shift+T` on Mac)
- **Translation Tooltip** - Clean tooltip interface with smooth animations
- **100+ Languages** - Support for major world languages
- **Auto Language Detection** - Automatically detects the source language
- **Copy to Clipboard** - One-click copy of translations
- **Dark Mode Support** - Adapts to your system theme
- **Quick Access Popup** - Translate text via extension popup
- **Easy Configuration** - Simple settings page for language preferences

### NEW: YouTube Subtitle Hover Translation
- **Hover to Translate** - Move mouse over subtitle words to see instant translations
- **Two Translation Modes** - Choose between word-by-word or full sentence translation
- **Smart Caching** - Remembers recent translations to reduce API calls
- **Performance Optimized** - Smooth, non-blocking translation that doesn't interrupt playback
- **Beautiful Mini Tooltips** - Dark/light mode support with smart positioning
- **Easy Toggle** - Enable/disable in settings anytime

## Installation

### Steps

1. **Download or Clone this repository**

   ```bash
   git clone https://github.com/yourusername/extension-translate.git
   cd extension-translate
   ```

2. **Open Chrome Extensions Page**

   - Navigate to `chrome://extensions/`
   - Or go to Menu → More Tools → Extensions

3. **Enable Developer Mode**

   - Toggle the "Developer mode" switch in the top right corner

4. **Load the Extension**

   - Click "Load unpacked"
   - Select the `extension-translate` folder
   - The extension should now appear in your extensions list

5. **Configure Language (Optional)**
   - Click the extension icon in your toolbar
   - Click "Settings"
   - Select your preferred target language (default: English)
   - Click "Save Settings"

## Usage

### Method 1: Context Menu (Right-Click)

1. Select any text on a webpage
2. Right-click on the selected text
3. Click "Translate [selected text]"
4. A tooltip will appear with the translation

### Method 2: Keyboard Shortcut

1. Select any text on a webpage
2. Press `Ctrl+Shift+T` (Windows/Linux) or `Cmd+Shift+T` (Mac)
3. The translation tooltip will appear

### Method 3: Extension Popup

1. Click the extension icon in your toolbar
2. Type or paste text into the input field
3. Click "Translate" or press `Ctrl+Enter` / `Cmd+Enter`
4. The translation will appear below

### Method 4: YouTube Subtitle Hover (NEW!)

1. Go to any YouTube video
2. Enable subtitles/closed captions (CC button)
3. Hover your mouse over any word in the subtitle
4. After ~300ms, a mini tooltip appears with the translation
5. Choose translation mode in Settings:
   - **Word Mode**: Translates individual words
   - **Sentence Mode**: Translates the entire subtitle line

**Tips for YouTube Subtitles:**
- Quickly move mouse across words - only the last word you pause on will translate
- Translations are cached for instant repeat lookups
- Works with auto-generated and manual subtitles
- Disable anytime in extension settings

### Features in the Tooltip

- **Language Information** - Shows source and target languages
- **Copy Button** - Click to copy the translation to clipboard
- **Close Button** - Click × or press Escape to close
- **Auto-positioning** - Tooltip positions itself intelligently to stay visible
- **Text-to-Speech** - Listen to pronunciation of translations

## Configuration

### Settings Options

- **Target Language** - Default language to translate into (default: English)
- **Auto Language Detection** - Automatically detects source language (always enabled)
- **Enable YouTube Subtitle Hover** - Toggle subtitle hover translation on/off
- **Subtitle Translation Mode** - Choose between Word or Sentence mode
- **No API Key Required** - Works out of the box!

### Keyboard Shortcuts

You can customize the keyboard shortcut:

1. Go to `chrome://extensions/shortcuts`
2. Find "Text Translator"
3. Click the edit icon next to "Translate selected text"
4. Set your preferred shortcut

## Privacy & Security

- **No account registration required**
- **No API key needed** - nothing to store or manage
- Translations are processed through MyMemory Translation API
- No tracking or analytics are implemented
- No data is stored or logged by this extension
- The extension only activates when you explicitly request a translation
- Your translated text is sent only to MyMemory API for translation

## Cost

This extension uses the MyMemory Translation API which is free:

- No API Key Required
- No Registration Needed
- No Credit Card Required
- 1000 Words Per Day Free (sufficient for personal use)
- No Hidden Costs

## Development

### Project Structure

```
extension-translate/
├── manifest.json          # Extension configuration
├── background.js          # Background service worker
├── content.js            # Content script (injected into pages)
├── popup.html            # Extension popup interface
├── popup.js              # Popup logic
├── options.html          # Settings page
├── options.js            # Settings logic
├── styles.css            # Tooltip and UI styles
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Key Components

- **manifest.json**: Defines extension permissions, scripts, and configuration
- **background.js**: Handles MyMemory API calls, context menu, and keyboard shortcuts
- **content.js**: Manages text selection and displays translation tooltips
- **popup.html/js**: Provides quick translation interface
- **options.html/js**: Settings configuration page (language selection)
- **styles.css**: Styling for tooltips with animations and dark mode support

### Translation API

This extension uses the **MyMemory Translation API**:

- Free translation service
- No API key required
- 1000 words/day limit
- Supports 100+ languages
- Documentation: https://mymemory.translated.net/doc/spec.php

### Making Changes

1. Edit the relevant files
2. Go to `chrome://extensions/`
3. Click the refresh icon on your extension
4. Test your changes

## Troubleshooting

### Extension not working?

1. **Test the Translation**

   - Go to Settings
   - Click "Test Translation" button to verify the API is working

2. **Check Permissions**

   - Ensure the extension has necessary permissions
   - Try reloading the extension

3. **Check Console for Errors**
   - Open DevTools (F12) on the webpage
   - Check the Console tab for error messages
   - For background script errors: go to `chrome://extensions/` and click "Inspect views: service worker"

### API Errors?

- **"Daily translation limit reached"**: You've used 1000 words today. The limit resets at midnight UTC.
- **"Translation failed"**: Try with shorter text or check your internet connection
- **"Network error"**: Check your internet connection
- **API temporarily unavailable**: MyMemory service may be down, try again in a few minutes

### Tooltip not appearing?

- Ensure you've selected text before right-clicking or using the keyboard shortcut
- Check if the webpage has CSP (Content Security Policy) restrictions
- Try refreshing the page

### YouTube subtitle hover not working?

- Make sure "Enable YouTube Subtitle Hover Translation" is checked in Settings
- Verify subtitles/CC are enabled on the YouTube video
- Try reloading the YouTube page
- Check browser console for errors (F12)
- Feature only works on youtube.com, not embedded videos

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **MyMemory Translation API** for providing free translation services
- Chrome Extensions API documentation
- All contributors who help improve this extension

## Support

If you encounter any issues or have questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Open an issue on GitHub
3. Make sure to include:
   - Chrome version
   - Extension version
   - Steps to reproduce the issue
   - Any error messages from the console

## Future Enhancements

- [x] Text-to-speech for translations ✅
- [x] YouTube subtitle hover translation ✅
- [ ] Translation history
- [ ] Favorite languages for quick switching
- [ ] Text-to-speech for translations
- [ ] Custom styling options
- [ ] Support for alternative free APIs (LibreTranslate, etc.)
- [ ] Batch translation of multiple selections
- [ ] Word count tracker for daily limit

---

Made for the global community. Star this repository if you find it helpful.

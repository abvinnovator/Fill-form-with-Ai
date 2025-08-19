# Fill Form - Chrome Extension

An intelligent Chrome extension that automatically fills job application forms with your saved data. Save time by storing your information once and filling forms with a single click!

## Features

- 🔍 **Smart Field Detection**: Automatically identifies form fields on any website
- 💾 **Secure Storage**: Stores your data locally using Chrome's storage API
- ⚡ **One-Click Fill**: Fill entire forms instantly with keyboard shortcuts
- 🎯 **Intelligent Matching**: Matches fields using AI-powered field recognition
- 📱 **Side Panel UI**: Clean, intuitive interface accessible via side panel
- 🔒 **Privacy First**: All data stays on your device

## How It Works

1. **Navigate** to any job application page
2. **Open** the extension side panel (Ctrl/Cmd + Shift + O)
3. **Fill** your information in the detected fields
4. **Save** your data for future use
5. **Auto-fill** forms on other sites with one click (Ctrl/Cmd + Shift + F)

## Installation

1. Clone this repository
2. Install dependencies: `npm install`
3. Build the extension: `npm run build`
4. Load the `dist` folder in Chrome Extensions (Developer Mode)

## Development

```bash
# Install dependencies
npm install

# Development build
npm run dev

# Production build
npm run build
```

## Supported Field Types

The extension intelligently detects and fills various field types:

- **Personal Info**: First Name, Last Name, Full Name, Email, Phone
- **Location**: Address, City, State, ZIP Code, Country
- **Professional**: Company, Job Title, Experience, Skills
- **Documents**: Resume, Cover Letter, Portfolio
- **Other**: Salary, Start Date, Education

## Keyboard Shortcuts

- `Ctrl/Cmd + Shift + O`: Open side panel
- `Ctrl/Cmd + Shift + F`: Fill current form
- `Ctrl/Cmd + B`: Toggle extension popup

## Technical Features

- **XPath-based**: Uses XPath selectors for robust element targeting
- **Event Simulation**: Properly triggers input/change events for compatibility
- **React + TypeScript**: Modern development stack
- **Tailwind CSS**: Responsive, clean UI design
- **Chrome Storage API**: Secure local data persistence

## Privacy & Security

- ✅ All data stored locally on your device
- ✅ No data sent to external servers
- ✅ Minimal permissions requested
- ✅ Open source and auditable

## Project Structure

```
├── public/
│   └── manifest.json          # Extension manifest
├── src/
│   ├── background/
│   │   └── index.ts          # Background service worker
│   ├── content/
│   │   └── index.ts          # Content script for form detection
│   ├── App.tsx               # Main React component (side panel)
│   ├── main.tsx              # React entry point
│   └── index.css             # Styles with Tailwind
├── dist/                     # Built extension files
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use and modify as needed.

## Support

If you encounter any issues or have suggestions, please open an issue on GitHub.

---

**Made with ❤️ for job seekers everywhere!**
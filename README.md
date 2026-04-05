# CodeAnalyzer

**AI-Powered Code Review Tool** — Write code solutions to coding questions and get instant AI feedback on errors, common mistakes, and optimizations.

## Features

- 📝 **Question Management** — Add and organize coding challenges
- 💻 **Multi-Language Support** — Write solutions in Python, Java, or C++
- 🤖 **AI Code Analysis** — Powered by Groq's fast LLM inference
- 🔍 **Detailed Feedback** — Errors, common mistakes, optimizations, and pro tips
- ✅ **Corrected Code** — See the improved version of your solution
- 🎨 **Minimal Design** — Clean black & blue interface

## Getting Started

### 1. Get a Groq API Key

1. Go to [console.groq.com](https://console.groq.com/keys)
2. Sign up or log in
3. Create an API key (it's free!)

### 2. Run the App

You need a local web server. Use any of these:

```bash
# Option 1: Python
python -m http.server 8080

# Option 2: Node.js
npx serve .

# Option 3: VS Code
# Install "Live Server" extension, right-click index.html → Open with Live Server
```

### 3. Use the App

1. Enter your Groq API key when prompted
2. Click **+ Add** to create a coding question
3. Select a language (Python / Java / C++)
4. Write your solution in the code editor
5. Click **Analyze Code** to get AI feedback

## Project Structure

```
CodeAnalyzer/
├── index.html          # Main entry point
├── css/
│   ├── variables.css   # Design tokens (colors, spacing, fonts)
│   ├── base.css        # Reset & base styles
│   ├── layout.css      # Layout & grid styles
│   ├── components.css  # UI component styles
│   └── animations.css  # Keyframes & transitions
├── js/
│   ├── storage.js      # LocalStorage management
│   ├── api.js          # Groq API integration
│   ├── ui.js           # DOM helpers & notifications
│   ├── editor.js       # Code editor with line numbers
│   ├── questions.js    # Question CRUD operations
│   └── app.js          # Main application orchestrator
└── README.md
```

## Tech Stack

- **Frontend**: Vanilla HTML, CSS, JavaScript (no framework dependencies)
- **AI**: Groq API (Llama 3.3 70B)
- **Storage**: Browser localStorage
- **Fonts**: Inter + JetBrains Mono (Google Fonts)
# Changelog

All notable changes to Lazy C extension will be documented in this file.

## [2.1.0] - 2025-02-20

### 🤖 NEW: ZENE AI Chat Integration
- **Local DeepSeek AI**: Added sidebar chat panel powered by local Ollama DeepSeek R1 8B model
- **Activity Bar Integration**: ZENE AI icon in VSCode activity bar for easy access
- **Conversation History**: Maintains chat context throughout session
- **C-Focused AI**: System prompt optimized for C programming assistance
- **Privacy First**: All AI processing happens locally - no data leaves your computer

### 💡 NEW: Smart Code Completion
- **Intelligent Suggestions**: Auto-completion for C keywords and standard library functions
- **80+ Functions**: Complete coverage of stdio.h, stdlib.h, string.h, math.h, time.h, ctype.h
- **Function Signatures**: Shows full function prototypes with parameters
- **Documentation**: Built-in documentation for all standard functions
- **Tab Completion**: Press Tab to accept suggestions with parameter placeholders

### 🛡️ Enhanced Safety Features
- **Unsafe Function Detection**: Warns about dangerous functions (gets, strcpy, etc.)
- **Memory Safety Checks**: Detects memory allocation issues and missing null checks
- **Smart Alternatives**: Suggests safer alternatives to unsafe functions

### 🚀 AI Features (All Providers)
- **Multi-Provider Support**: Claude, OpenAI, and DeepSeek (local)
- **Smart Error Translation**: Converts compiler errors to plain English
- **Natural Language to C**: Type `//@ your request` to generate C code
- **AI Bug Detection**: Automatically finds bugs on file save
- **Code Explanation**: Select code and press `Ctrl+Shift+E` for explanations

### ⚡ Productivity Features
- **Auto Semicolons**: Smart insertion of semicolons where appropriate
- **Auto Headers**: Automatically adds required #include statements
- **Prototype Management**: Auto-generates and removes function prototypes
- **One-Click Compile**: `Ctrl+Shift+R` to compile and run

### 🎨 UI Improvements
- **VS Code Theming**: All interfaces match your VS Code theme
- **Sidebar Integration**: ZENE AI chat in dedicated sidebar panel
- **Better Diagnostics**: Clear error messages and warnings

## [2.0.0] - 2025-02-15

### 🤖 Major AI Integration
- **Claude API Integration**: Smart error translation and code generation
- **OpenAI Support**: Alternative AI provider option
- **Natural Language Processing**: Convert English to C code with `//@` comments
- **AI Bug Detection**: Automatic code analysis and bug finding
- **Code Explanation**: AI-powered explanations of selected code

### 🛡️ Safety & Security
- **Unsafe Function Warnings**: Detect dangerous C functions
- **Memory Leak Detection**: Find missing free() calls
- **Null Check Warnings**: Identify potential null pointer issues

### ⚡ Automation
- **Smart Prototype Management**: Automatic addition/removal of function prototypes
- **Enhanced Auto Headers**: Better detection of required includes
- **Improved Auto Semicolons**: More accurate semicolon placement

## [1.0.0] - 2025-01-20

### 🎯 Initial Release
- **Auto Semicolon Insertion**: Smart semicolon placement
- **Auto Header Inclusion**: Automatic #include management
- **C Manual Pages**: Complete library reference browser
- **Function Prototypes**: Automatic prototype generation
- **Compile & Run**: One-click compilation and execution
- **Hover Information**: Function documentation on hover
- **Code Completion**: Basic C keyword completion

---

## 🚀 Installation

```bash
# Install from VS Code Marketplace
code --install-extension mehditalalha.lazy-c

# Or install from VSIX file
code --install-extension lazy-c-2.1.0.vsix
```

## 🤖 AI Setup

### DeepSeek (Local - Default)
```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull DeepSeek model
ollama pull deepseek-r1:8b

# Start Ollama
ollama serve
```

### Claude API
1. Get API key from [Anthropic Console](https://console.anthropic.com/)
2. Set in VS Code settings: `lazyc.claudeApiKey`

### OpenAI API
1. Get API key from [OpenAI Platform](https://platform.openai.com/)
2. Set in VS Code settings: `lazyc.openaiApiKey`

## 📋 Features Summary

- **AI-Powered**: Local DeepSeek, Claude, and OpenAI integration
- **Safety-First**: Automatic detection of unsafe functions and memory issues
- **Productivity**: Auto semicolons, headers, and prototype management
- **Intelligence**: Smart code completion with documentation
- **Privacy**: Local AI processing with DeepSeek option

/**
 * Lazy C Extension for VSCode
 * Provides intelligent auto-completion, safety warnings, compilation features,
 * and an integrated C library reference browser
 * @author Mehdi Talalha
 * @version 2.2.0
 */

import * as vscode from 'vscode';
import * as path from 'path';

// ============================================================================
// LIBRARY REFERENCE DATABASE
// ============================================================================

interface FunctionReference {
    name: string;
    header: string;
    prototype: string;
    description: string;
    example: string;
    parameters: string;
    return_value: string;
    related_functions: string[];
}

const LIBRARY_DATABASE: { [key: string]: FunctionReference } = {
    'printf': {
        name: 'printf',
        header: 'stdio.h',
        prototype: 'int printf(const char *format, ...);',
        description: 'Prints formatted output to stdout',
        example: 'printf("Hello %s\\n", "world");',
        parameters: 'format: format string, ...: variable arguments',
        return_value: 'Number of characters printed, or negative on error',
        related_functions: ['fprintf', 'sprintf', 'snprintf']
    },
    'scanf': {
        name: 'scanf',
        header: 'stdio.h',
        prototype: 'int scanf(const char *format, ...);',
        description: 'Reads formatted input from stdin',
        example: 'scanf("%d", &number);',
        parameters: 'format: format string, ...: pointers to variables',
        return_value: 'Number of items successfully read',
        related_functions: ['fscanf', 'sscanf', 'fgets']
    },
    'malloc': {
        name: 'malloc',
        header: 'stdlib.h',
        prototype: 'void *malloc(size_t size);',
        description: 'Allocates a block of memory',
        example: 'int *ptr = malloc(10 * sizeof(int));',
        parameters: 'size: number of bytes to allocate',
        return_value: 'Pointer to allocated memory, or NULL on failure',
        related_functions: ['calloc', 'realloc', 'free']
    },
    'free': {
        name: 'free',
        header: 'stdlib.h',
        prototype: 'void free(void *ptr);',
        description: 'Frees previously allocated memory',
        example: 'free(ptr);',
        parameters: 'ptr: pointer to memory to free',
        return_value: 'None',
        related_functions: ['malloc', 'calloc', 'realloc']
    },
    'strcpy': {
        name: 'strcpy',
        header: 'string.h',
        prototype: 'char *strcpy(char *dest, const char *src);',
        description: 'Copies one string to another',
        example: 'strcpy(dest, src);',
        parameters: 'dest: destination buffer, src: source string',
        return_value: 'Pointer to destination string',
        related_functions: ['strncpy', 'strdup', 'memcpy']
    },
    'strlen': {
        name: 'strlen',
        header: 'string.h',
        prototype: 'size_t strlen(const char *str);',
        description: 'Returns the length of a string',
        example: 'size_t len = strlen("hello");',
        parameters: 'str: null-terminated string',
        return_value: 'Length of string (excluding null terminator)',
        related_functions: ['strnlen', 'strcmp', 'strchr']
    },
    'fopen': {
        name: 'fopen',
        header: 'stdio.h',
        prototype: 'FILE *fopen(const char *filename, const char *mode);',
        description: 'Opens a file',
        example: 'FILE *fp = fopen("file.txt", "r");',
        parameters: 'filename: path to file, mode: open mode ("r", "w", "a", etc.)',
        return_value: 'FILE pointer, or NULL on error',
        related_functions: ['fclose', 'fprintf', 'fscanf']
    },
    'fclose': {
        name: 'fclose',
        header: 'stdio.h',
        prototype: 'int fclose(FILE *stream);',
        description: 'Closes an open file',
        example: 'fclose(fp);',
        parameters: 'stream: FILE pointer to close',
        return_value: '0 on success, EOF on error',
        related_functions: ['fopen', 'fflush', 'freopen']
    },
    'memcpy': {
        name: 'memcpy',
        header: 'string.h',
        prototype: 'void *memcpy(void *dest, const void *src, size_t n);',
        description: 'Copies n bytes from source to destination',
        example: 'memcpy(dest, src, n);',
        parameters: 'dest: destination, src: source, n: number of bytes',
        return_value: 'Pointer to destination',
        related_functions: ['memmove', 'memset', 'strcpy']
    },
    'memset': {
        name: 'memset',
        header: 'string.h',
        prototype: 'void *memset(void *s, int c, size_t n);',
        description: 'Sets n bytes of memory to a specific value',
        example: 'memset(buffer, 0, sizeof(buffer));',
        parameters: 's: memory area, c: value to set, n: number of bytes',
        return_value: 'Pointer to memory area',
        related_functions: ['memcpy', 'memmove', 'calloc']
    }
};

// ============================================================================
// CONSTANTS AND MAPPINGS
// ============================================================================

const FUNCTION_TO_HEADER: { [key: string]: string } = {
    'printf': 'stdio.h', 'scanf': 'stdio.h', 'fprintf': 'stdio.h', 'fscanf': 'stdio.h',
    'sprintf': 'stdio.h', 'sscanf': 'stdio.h', 'fopen': 'stdio.h', 'fclose': 'stdio.h',
    'fread': 'stdio.h', 'fwrite': 'stdio.h', 'fseek': 'stdio.h', 'ftell': 'stdio.h',
    'malloc': 'stdlib.h', 'free': 'stdlib.h', 'calloc': 'stdlib.h', 'realloc': 'stdlib.h',
    'exit': 'stdlib.h', 'atoi': 'stdlib.h', 'atof': 'stdlib.h', 'rand': 'stdlib.h',
    'strlen': 'string.h', 'strcpy': 'string.h', 'strncpy': 'string.h', 'strcat': 'string.h',
    'strcmp': 'string.h', 'strncmp': 'string.h', 'strchr': 'string.h', 'strstr': 'string.h',
    'memcpy': 'string.h', 'memset': 'string.h', 'memmove': 'string.h', 'memcmp': 'string.h',
    'sqrt': 'math.h', 'pow': 'math.h', 'sin': 'math.h', 'cos': 'math.h', 'tan': 'math.h',
    'abs': 'stdlib.h', 'labs': 'stdlib.h', 'time': 'time.h', 'srand': 'stdlib.h'
};

const UNSAFE_FUNCTIONS = [
    'gets', 'strcpy', 'strcat', 'sprintf', 'vsprintf',
    'scanf', 'fscanf', 'sscanf'
];

const SAFE_ALTERNATIVES: { [key: string]: string } = {
    'gets': 'fgets',
    'strcpy': 'strncpy',
    'strcat': 'strncat',
    'sprintf': 'snprintf',
    'vsprintf': 'vsnprintf',
    'scanf': 'fgets + sscanf',
    'fscanf': 'fgets + sscanf',
    'sscanf': 'fgets + sscanf'
};

// ============================================================================
// GLOBAL STATE
// ============================================================================

let referencePanel: vscode.WebviewPanel | undefined;
let safetyDiagnosticCollection: vscode.DiagnosticCollection;

// ============================================================================
// ACTIVATION AND DEACTIVATION
// ============================================================================

export function activate(context: vscode.ExtensionContext) {
    console.log('Lazy C extension activated');

    // Initialize diagnostics collections
    safetyDiagnosticCollection = vscode.languages.createDiagnosticCollection('lazy-c-safety');

    // Register all features
    registerFileCreationHandler(context);
    registerDocumentOpenHandler(context);
    registerDocumentChangeHandler(context);
    registerDocumentSaveHandler(context);
    registerCommands(context);

    vscode.window.showInformationMessage('Lazy C extension activated! ');
}

export function deactivate() {
    if (referencePanel) {
        referencePanel.dispose();
    }
}

// ============================================================================
// EVENT HANDLER REGISTRATION
// ============================================================================

function registerFileCreationHandler(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.workspace.onDidCreateFiles(async (event) => {
            for (const file of event.files) {
                if (file.fsPath.endsWith('.c')) {
                    await setupNewCFile(file);
                }
            }
        })
    );
}

function registerDocumentOpenHandler(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument(async (document) => {
            if (document.languageId === 'c' && document.lineCount === 0) {
                await setupNewCFileFromDocument(document);
            }
        })
    );
}

function registerDocumentChangeHandler(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument(async (event) => {
            const document = event.document;
            if (document.languageId !== 'c') return;

            // Auto-add headers for new function calls
            for (const change of event.contentChanges) {
                const text = change.text;
                const lines = text.split('\n');
                
                for (const line of lines) {
                    const functionMatch = line.match(/\b([a-zA-Z_]\w*)\s*\(/);
                    if (functionMatch) {
                        const functionName = functionMatch[1];
                        await autoAddHeader(document, functionName);
                    }
                }
            }

            // Auto-add semicolons
            for (const change of event.contentChanges) {
                if (change.text.includes('\n')) {
                    const lines = change.text.split('\n');
                    for (let i = 0; i < lines.length - 1; i++) {
                        const lineIndex = document.positionAt(change.rangeOffset + change.text.indexOf(lines[i])).line;
                        await addSemicolonIfNeeded(document, lineIndex);
                    }
                }
            }
        })
    );
}

function registerDocumentSaveHandler(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument(document => {
            if (document.languageId === 'c') {
                runSafetyChecks(document);
            }
        })
    );
}

function registerCommands(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.commands.registerCommand('c-helper.openReference', openReferencePanel),
        vscode.commands.registerCommand('c-helper.searchReference', searchReference),
        vscode.commands.registerCommand('c-helper.compileAndRun', compileAndRunCurrentFile),
        vscode.commands.registerCommand('c-helper.insertMainFunction', insertMainFunction),
        vscode.commands.registerCommand('c-helper.generateDocumentation', generateDocumentation)
    );
}

// ============================================================================
// FILE SETUP
// ============================================================================

async function setupNewCFile(uri: vscode.Uri) {
    try {
        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document);
        
        const initialTemplate = `#include <stdio.h>
#include <stdlib.h>

int main() {
\treturn 0;
}`;

        await editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(0, 0), initialTemplate);
        });

        const cursorPosition = new vscode.Position(4, 1);
        editor.selection = new vscode.Selection(cursorPosition, cursorPosition);
    } catch (error) {
        console.error('Error in setupNewCFile:', error);
    }
}

async function setupNewCFileFromDocument(document: vscode.TextDocument) {
    try {
        const editor = await vscode.window.showTextDocument(document);
        
        const initialTemplate = `#include <stdio.h>
#include <stdlib.h>

int main() {
\treturn 0;
}`;

        await editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(0, 0), initialTemplate);
        });

        const cursorPosition = new vscode.Position(4, 1);
        editor.selection = new vscode.Selection(cursorPosition, cursorPosition);
    } catch (error) {
        console.error('Error in setupNewCFileFromDocument:', error);
    }
}

// ============================================================================
// AUTO HEADER INCLUSION
// ============================================================================

async function autoAddHeader(document: vscode.TextDocument, functionName: string) {
    const headerNeeded = FUNCTION_TO_HEADER[functionName];
    if (!headerNeeded) return;

    const text = document.getText();
    const includeStatement = `#include <${headerNeeded}>`;
    
    // Check if header already exists
    if (text.includes(includeStatement)) return;

    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document !== document) return;

    try {
        const lines = text.split('\n');
        let insertLine = 0;

        // Find last #include line
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].trim().startsWith('#include')) {
                insertLine = i + 1;
            }
        }

        await editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(insertLine, 0), `${includeStatement}\n`);
        });
    } catch (error) {
        console.error('Error adding header:', error);
    }
}

// ============================================================================
// SEMICOLON AUTO-INSERTION
// ============================================================================

async function addSemicolonIfNeeded(document: vscode.TextDocument, lineNum: number) {
    if (lineNum < 0 || lineNum >= document.lineCount) {
        return;
    }
    
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document !== document) {
        return;
    }
    
    const line = document.lineAt(lineNum);
    const text = line.text.trimEnd();
    
    if (shouldAddSemicolon(text)) {
        try {
            await editor.edit(editBuilder => {
                editBuilder.insert(line.range.end, ';');
            }, { 
                undoStopBefore: false, 
                undoStopAfter: false 
            });
        } catch (error) {
            console.error('Error adding semicolon:', error);
        }
    }
}

function shouldAddSemicolon(text: string): boolean {
    const trimmed = text.trim();
    
    if (!trimmed || trimmed.endsWith(';')) return false;
    if (/[{},:\\]$/.test(trimmed)) return false;
    if (/^#|^\/\/|^\/\*|\*\/$/.test(trimmed)) return false;
    if (/^\s*(if|else\s+if|else|while|for|do|switch)\s*\(/.test(trimmed) && !trimmed.includes(')')) return false;
    if (/^\s*(case|default)\b/.test(trimmed)) return false;
    if (/^\s*(int|void|char|float|double|long|short|unsigned|signed)\s+\w+\s*\([^)]*\)\s*$/.test(trimmed)) return false;
    if (/^\s*(struct|union|enum|typedef)\b.*\{/.test(trimmed)) return false;
    if (/^\s*[{}]\s*$/.test(trimmed)) return false;
    
    const needsSemicolonPatterns = [
        /^\s*(int|char|float|double|void|long|short|unsigned|signed|const|static|extern|auto|register|struct|enum)\s+[\*\s]*\w+/,
        /\w+\s*=\s*[^=]/,
        /^\s*(return|break|continue|goto)\b/,
        /\w+\s*\([^)]*\)(?!\s*\{)/,
        /\w+\s*\[[^\]]*\]\s*=/,
        /\*\w+\s*=/,
    ];
    
    return needsSemicolonPatterns.some(pattern => pattern.test(trimmed));
}

// ============================================================================
// SAFETY CHECKS (UNSAFE FUNCTIONS & MEMORY)
// ============================================================================

function runSafetyChecks(document: vscode.TextDocument) {
    const diagnostics: vscode.Diagnostic[] = [];
    const text = document.getText();
    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Check for unsafe functions
        checkUnsafeFunctions(line, i, diagnostics);
        
        // Check for memory issues
        checkMemoryIssues(line, i, lines, diagnostics);
    }

    if (diagnostics.length > 0) {
        safetyDiagnosticCollection.set(document.uri, diagnostics);
    } else {
        safetyDiagnosticCollection.delete(document.uri);
    }
}

function checkUnsafeFunctions(line: string, lineNumber: number, diagnostics: vscode.Diagnostic[]) {
    for (const unsafeFunc of UNSAFE_FUNCTIONS) {
        const regex = new RegExp(`\\b${unsafeFunc}\\s*\\(`);
        const match = line.match(regex);
        
        if (match) {
            const startIndex = match.index!;
            const endIndex = startIndex + unsafeFunc.length;
            const range = new vscode.Range(
                lineNumber, startIndex,
                lineNumber, endIndex
            );
            
            const alternative = SAFE_ALTERNATIVES[unsafeFunc];
            const message = `⚠️ Unsafe function '${unsafeFunc}' detected. Consider using '${alternative}' instead.`;
            
            const diagnostic = new vscode.Diagnostic(
                range,
                message,
                vscode.DiagnosticSeverity.Warning
            );
            diagnostic.source = 'lazy-c';
            diagnostics.push(diagnostic);
        }
    }
}

function checkMemoryIssues(line: string, lineNumber: number, allLines: string[], diagnostics: vscode.Diagnostic[]) {
    // Check for malloc without free
    if (/\bmalloc\s*\(/.test(line) || /\bcalloc\s*\(/.test(line) || /\brealloc\s*\(/.test(line)) {
        // Simple check - warn about malloc usage
        const range = new vscode.Range(lineNumber, 0, lineNumber, line.length);
        const diagnostic = new vscode.Diagnostic(
            range,
            '💾 Memory allocation detected. Remember to check for NULL and free() memory.',
            vscode.DiagnosticSeverity.Information
        );
        diagnostic.source = 'lazy-c';
        diagnostics.push(diagnostic);
    }
    
    // Check for fopen without null check
    if (/\bfopen\s*\(/.test(line)) {
        let hasNullCheck = false;
        // Check next few lines for null check
        for (let j = lineNumber; j < Math.min(lineNumber + 5, allLines.length); j++) {
            if (allLines[j].includes('NULL') || allLines[j].includes('null')) {
                hasNullCheck = true;
                break;
            }
        }
        
        if (!hasNullCheck) {
            const range = new vscode.Range(lineNumber, 0, lineNumber, line.length);
            const diagnostic = new vscode.Diagnostic(
                range,
                '📁 fopen() called without NULL check. Always check if file opened successfully.',
                vscode.DiagnosticSeverity.Warning
            );
            diagnostic.source = 'lazy-c';
            diagnostics.push(diagnostic);
        }
    }
}

// ============================================================================
// COMMAND IMPLEMENTATIONS
// ============================================================================

async function compileAndRunCurrentFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage('No active C file found');
        return;
    }

    const document = editor.document;
    if (document.languageId !== 'c') {
        vscode.window.showErrorMessage('Current file is not a C file');
        return;
    }

    const filePath = document.fileName;
    const fileName = path.basename(filePath, '.c');
    const fileDir = path.dirname(filePath);

    try {
        // Show progress
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Compiling and running...',
            cancellable: false
        }, async (progress) => {
            // Compile
            progress.report({ increment: 30, message: 'Compiling...' });
            const compileProcess = require('child_process').spawnSync('gcc', [filePath, '-o', path.join(fileDir, fileName)], {
                cwd: fileDir,
                encoding: 'utf8'
            });

            if (compileProcess.error) {
                throw new Error(`Compilation failed: ${compileProcess.error.message}`);
            }

            if (compileProcess.status !== 0) {
                throw new Error(`Compilation failed:\n${compileProcess.stderr}`);
            }

            // Run
            progress.report({ increment: 60, message: 'Running...' });
            const runProcess = require('child_process').spawnSync(path.join(fileDir, fileName), [], {
                cwd: fileDir,
                encoding: 'utf8',
                timeout: 10000
            });

            if (runProcess.stdout) {
                vscode.window.showInformationMessage(`Output:\n${runProcess.stdout}`);
            }

            if (runProcess.stderr) {
                vscode.window.showErrorMessage(`Error:\n${runProcess.stderr}`);
            }

            if (runProcess.status !== 0) {
                vscode.window.showErrorMessage(`Program exited with code: ${runProcess.status}`);
            }
        });

        vscode.window.showInformationMessage('✅ Compilation and execution completed!');
    } catch (error) {
        vscode.window.showErrorMessage(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

async function insertMainFunction() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const document = editor.document;
    if (document.languageId !== 'c') return;

    const mainTemplate = `int main() {
\t// Your code here
\treturn 0;
}`;

    try {
        await editor.edit(editBuilder => {
            editBuilder.insert(editor.selection.active, mainTemplate);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Failed to insert main function: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

async function generateDocumentation() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const document = editor.document;
    if (document.languageId !== 'c') return;

    const selection = editor.selection;
    const selectedText = document.getText(selection);

    if (!selectedText) {
        vscode.window.showInformationMessage('Please select a function to document');
        return;
    }

    // Simple function documentation generation
    const docTemplate = `/**
 * TODO: Add function description
 * 
 * @param TODO: Add parameter description
 * @return TODO: Add return value description
 */`;

    try {
        await editor.edit(editBuilder => {
            editBuilder.insert(selection.start, docTemplate + '\n');
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Failed to generate documentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// ============================================================================
// REFERENCE PANEL
// ============================================================================

async function openReferencePanel(context: vscode.ExtensionContext) {
    if (referencePanel) {
        referencePanel.reveal();
        return;
    }
    
    referencePanel = vscode.window.createWebviewPanel(
        'cReference',
        'C Library Reference',
        vscode.ViewColumn.Two,
        { enableScripts: true }
    );
    
    referencePanel.webview.html = getReferencePanelHTML();
    
    referencePanel.onDidDispose(() => {
        referencePanel = undefined;
    });
    
    referencePanel.webview.onDidReceiveMessage(message => {
        if (message.command === 'search') {
            const results = searchLibraryDatabase(message.query);
            referencePanel?.webview.postMessage({ command: 'results', results });
        } else if (message.command === 'showFunction') {
            const funcRef = LIBRARY_DATABASE[message.functionName];
            if (funcRef) {
                referencePanel?.webview.postMessage({ command: 'function', function: funcRef });
            }
        }
    });
}

function searchReference() {
    vscode.window.showInputBox({
        prompt: 'Search C library function',
        placeHolder: 'e.g., printf, malloc, strlen...'
    }).then(query => {
        if (query) {
            if (referencePanel) {
                referencePanel.reveal();
                referencePanel.webview.postMessage({ command: 'search', query });
            } else {
                vscode.window.showInformationMessage('Open C Library Reference first (Lazy C: Open Manual Pages)');
            }
        }
    });
}

function searchLibraryDatabase(query: string): FunctionReference[] {
    const lowerQuery = query.toLowerCase();
    return Object.values(LIBRARY_DATABASE).filter(func => 
        func.name.toLowerCase().includes(lowerQuery) ||
        func.description.toLowerCase().includes(lowerQuery) ||
        func.header.toLowerCase().includes(lowerQuery)
    );
}

function getReferencePanelHTML(): string {
    const functions = Object.values(LIBRARY_DATABASE);
    const functionList = functions.map(func => 
        `<div class="function-item" onclick="showFunction('${func.name}')">
            <strong>${func.name}()</strong> - ${func.description.substring(0, 60)}...
            <span class="header">${func.header}</span>
        </div>`
    ).join('');
    
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>C Library Reference</title>
    <style>
        body { 
            font-family: var(--vscode-font-family); 
            padding: 20px; 
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
        }
        .search-box { 
            width: 100%; 
            padding: 10px; 
            margin-bottom: 20px; 
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
        }
        .function-item { 
            padding: 10px; 
            border-bottom: 1px solid var(--vscode-panel-border); 
            cursor: pointer; 
            transition: background-color 0.2s;
        }
        .function-item:hover { 
            background-color: var(--vscode-list-hoverBackground); 
        }
        .header { 
            color: var(--vscode-textLink-foreground); 
            float: right; 
            font-size: 0.9em;
        }
        .function-detail { 
            margin-top: 20px; 
            background-color: var(--vscode-textBlockQuote-background);
            padding: 15px;
            border-radius: 4px;
            border-left: 3px solid var(--vscode-textLink-foreground);
        }
        code { 
            background-color: var(--vscode-textCodeBlock-background); 
            padding: 2px 4px; 
            border-radius: 3px;
            font-family: var(--vscode-editor-font-family);
        }
        pre { 
            background-color: var(--vscode-textCodeBlock-background); 
            padding: 10px; 
            border-radius: 4px;
            overflow-x: auto;
            font-family: var(--vscode-editor-font-family);
        }
        h1, h2, h3 {
            color: var(--vscode-textLink-foreground);
        }
    </style>
</head>
<body>
    <h1>C Library Reference</h1>
    <input type="text" class="search-box" id="searchInput" placeholder="Search functions...">
    <div id="functionList">${functionList}</div>
    <div id="functionDetail" class="function-detail"></div>
    <script>
        const vscode = acquireVsCodeApi();
        const searchInput = document.getElementById('searchInput');
        const functionList = document.getElementById('functionList');
        const functionDetail = document.getElementById('functionDetail');
        
        searchInput.addEventListener('input', (e) => {
            vscode.postMessage({ command: 'search', query: e.target.value });
        });
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.command === 'results') {
                functionList.innerHTML = message.results.map(func => 
                    \`<div class="function-item" onclick="showFunction('\${func.name}')">
                        <strong>\${func.name}()</strong> - \${func.description.substring(0, 60)}...
                        <span class="header">\${func.header}</span>
                    </div>\`
                ).join('');
            } else if (message.command === 'function') {
                const func = message.function;
                functionDetail.innerHTML = \`
                    <h2>\${func.name}()</h2>
                    <p><code>\${func.prototype}</code></p>
                    <p><strong>Header:</strong> <code>#include &lt;\${func.header}&gt;</code></p>
                    <p><strong>Description:</strong> \${func.description}</p>
                    <p><strong>Parameters:</strong> \${func.parameters}</p>
                    <p><strong>Return Value:</strong> \${func.return_value}</p>
                    <p><strong>Related Functions:</strong> \${func.related_functions.join(', ')}</p>
                    <h3>Example:</h3>
                    <pre><code>\${func.example}</code></pre>
                \`;
            }
        });
        
        function showFunction(name) {
            vscode.postMessage({ command: 'showFunction', functionName: name });
        }
    </script>
</body>
</html>`;
}

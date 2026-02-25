# Lazy-C: 30 Features — Design & Implementation Spec

Each feature follows: **no destructive edits**, **minimal false positives**, **predictable & reversible**, **on-demand over aggressive**, **no full C parser**, **beginner-friendly & scalable**.

---

## 🔹 Code Writing & Generation

### 1. One-command C project generator (main.c, headers, Makefile)
- **Description:** Creates a new folder with `main.c`, optional header, and a Makefile in one command.
- **Why lazy devs:** No manual file creation or copy-paste from old projects.
- **Strategy:** `vscode.commands.registerCommand`; `vscode.window.showInputBox` for project name; `vscode.workspace.fs` + `vscode.Uri.joinPath` to create directory and write files. Ask before creating (no silent writes).
- **Risk:** Low.
- **Mode:** Command (Lazy C: Generate C Project).

### 2. Smart main() generator (basic / args / input-output modes)
- **Description:** Inserts a `main` with choice: basic `int main(void)`, `int main(int argc, char *argv[])`, or with scanf/printf skeleton.
- **Why lazy devs:** One command instead of typing signatures and boilerplate.
- **Strategy:** Quick pick (`vscode.window.showQuickPick`) with 3 options; `TextEditor.edit` to insert at cursor or after last `#include`.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Insert Main Function — extends existing).

### 3. Function prototype generator (on demand only)
- **Description:** Generate forward declarations for functions defined in the file, inserted after includes. On-demand only (no auto-insert on typing).
- **Why lazy devs:** Avoid manual prototype maintenance when order matters.
- **Strategy:** Command scans document for function definitions (regex for `ret_type name(params) {`), collects prototypes, asks user to confirm before inserting. Reuses/extends existing prototype logic.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Generate Function Prototypes).

### 4. Auto header file creation from .c
- **Description:** From current `.c` file, create a matching `.h` with include guard, and optionally declarations for functions defined in the file.
- **Why lazy devs:** Quick header scaffolding without typing guards and declarations.
- **Strategy:** Command only. Parse `.c` for function definitions; build guard from filename; show preview or confirm; write `.h` next to `.c` with `workspace.fs`.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Create Header from Current File).

### 5. Algorithm templates (sort, search, stack, queue, linked list)
- **Description:** Insert ready-made C templates for common algorithms at cursor.
- **Why lazy devs:** No need to recall exact patterns; start from a correct template.
- **Strategy:** Command with quick pick (Sort, Search, Stack, Queue, Linked list); insert snippet via `editor.insertSnippet` or `editBuilder.insert`. Templates are static strings.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Insert Algorithm Template).

### 6. Safe snippet pack (fori, malloc_check, printf_dbg)
- **Description:** Short snippets: `fori` → counted for-loop, `malloc_check` → malloc + NULL check, `printf_dbg` → debug printf with line/file.
- **Why lazy devs:** Fewer keystrokes and fewer mistakes on repetitive patterns.
- **Strategy:** Contribute `snippets` in `package.json` for C; no code changes. Optionally command to insert by name.
- **Risk:** Low.
- **Mode:** Snippets (automatic when user types trigger) + optional command.

### 7. Auto documentation generator (Doxygen-style)
- **Description:** Generate Doxygen-style comment block for the function under cursor (brief, @param, @return).
- **Why lazy devs:** Document functions without leaving the editor or remembering Doxygen syntax.
- **Strategy:** Command; get line/block at cursor; regex to get name, return type, params; insert comment above definition via `editBuilder`. No overwrite of existing comments.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Generate Function Documentation — extends existing).

### 8. Convert function to static safely
- **Description:** Add `static` to the function definition under cursor if not already static. No change to other files.
- **Why lazy devs:** Quick way to limit linkage without editing multiple places.
- **Strategy:** Command; find function definition at cursor (regex); if no leading `static`, insert `static ` before return type. Single-file only.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Convert Function to Static).

### 9. Extract function from selected code
- **Description:** Selection → new function: name prompt, insert declaration and definition, replace selection with call.
- **Why lazy devs:** Refactor without manually creating signature and fixing call site.
- **Strategy:** Command; require active selection; `showInputBox` for name; heuristic to infer return type and params from selection (e.g. used variables); insert new function above current; replace selection with call. Ask before apply.
- **Risk:** Medium (inference can be wrong).
- **Mode:** Command (Lazy C: Extract Function). Ask before applying.

### 10. Generate unit test stub for a function
- **Description:** Generate a minimal test function (e.g. with assert placeholder) for the function under cursor.
- **Why lazy devs:** Quick test harness without writing boilerplate.
- **Strategy:** Command; get function signature at cursor; generate `void test_<name>(void)` with a call and `assert` or TODO; insert at end of file or in a new `*_test.c` with user choice. No execution.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Generate Unit Test Stub).

---

## 🔹 Compilation & Debugging

### 11. One-key compile & run (file or project aware)
- **Description:** Compile current file or project (if Makefile present) and run. Single keybinding.
- **Why lazy devs:** No switching to terminal to type gcc/make.
- **Strategy:** Existing compile/run; extend: if `Makefile` in folder, run `make` and then run default target; else compile single file. Use `vscode.window.createTerminal` and `task` or shell.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Compile and Run — already exists, make project-aware).

### 12. Detect missing compiler and suggest install
- **Description:** Before compile, check if configured compiler (e.g. gcc) is on PATH; if not, show message with install hints (e.g. MinGW, MSYS2, WSL).
- **Why lazy devs:** Clear next step when “compiler not found”.
- **Strategy:** On compile command: `child_process.execSync('gcc --version', { stdio: 'pipe' })` or spawn; on failure show `showWarningMessage` with actionable message and optional link to docs.
- **Risk:** Low.
- **Mode:** Automatic check when user runs compile (no silent failure).

### 13. Compile error explainer (human-friendly)
- **Description:** After compile, parse compiler stderr; for each error line, show a short human-readable explanation (e.g. “missing semicolon”, “undefined symbol”).
- **Why lazy devs:** Understand errors without reading raw gcc output.
- **Strategy:** Run compiler, capture stderr; regex for file:line: message; map common patterns to explanations (table or function); show in channel or panel (Output/Diagnostics). Optional “Explain this error” from diagnostic.
- **Risk:** Low.
- **Mode:** Automatic after compile (when enabled in settings) + optional command on diagnostic.

### 14. Warning explainer (-Wall -Wextra)
- **Description:** Explain common -Wall/-Wextra warnings in plain language (e.g. unused variable, implicit declaration).
- **Why lazy devs:** Learn what each warning means and how to fix.
- **Strategy:** Same as error explainer: parse compiler output, match warning codes/messages to explanation strings; show in output or as hover on diagnostic.
- **Risk:** Low.
- **Mode:** Automatic when warnings are shown (setting toggles explanations).

### 15. Auto add common debug flags (-g -O0)
- **Description:** When running “debug” or “run with debug flags”, use -g -O0 (or configurable) so breakpoints and inspection work.
- **Why lazy devs:** No need to remember flags for debugging.
- **Strategy:** Setting `lazyC.debugFlags` (default "-g -O0"); compile command has “Compile with debug flags” variant that appends these flags. No automatic override of user’s explicit flags.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Compile with Debug Flags) + setting.

### 16. Run with sanitized flags (-fsanitize)
- **Description:** Compile and run with address/undefined sanitizers for better bug detection.
- **Why lazy devs:** One-click sanitizer run without memorizing -fsanitize=address,undefined.
- **Strategy:** Command “Lazy C: Run with Sanitizers”; compile with `-g -fsanitize=address,undefined -fno-omit-frame-pointer`; then run. Setting to customize flags.
- **Risk:** Low.
- **Mode:** Command + setting.

### 17. Detect infinite loops (basic heuristics)
- **Description:** Warn on suspicious loop patterns (e.g. `while(1)` without break, or condition that is a constant true) as a hint only.
- **Why lazy devs:** Catch obvious infinite loops before running.
- **Strategy:** Document or selection scan: simple regex/heuristic for `while\s*\(\s*1\s*\)` or `for\s*(\s*;\s*;\s*)`; add informational diagnostic. Dismissible; setting to disable.
- **Risk:** Medium (false positives on intentional infinite loops).
- **Mode:** Diagnostic (on save or on demand), toggleable.

### 18. Runtime output cleaner (group repeated errors)
- **Description:** When running a program, optionally group identical consecutive lines from stdout/stderr (e.g. “(repeated 10x)”) to reduce noise.
- **Why lazy devs:** Read output faster when program prints many identical lines.
- **Strategy:** Optional: run in terminal and post-process output, or provide a “Run and capture output” that groups repeated lines in a channel. Can be a separate command “Run and show cleaned output”.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Run and Show Cleaned Output) + setting.

---

## 🔹 Memory & Safety (Low False Positives)

### 19. malloc → auto suggest NULL check
- **Description:** After a line with malloc/calloc/realloc, suggest adding a NULL check (as hint/code action), not auto-insert.
- **Why lazy devs:** Reminder without forcing a style.
- **Strategy:** Diagnostic (information) on line following malloc if next line doesn’t contain “NULL” or “if”; CodeActionProvider to insert a standard NULL-check block. Dismissible.
- **Risk:** Low.
- **Mode:** Diagnostic + code action (command).

### 20. Detect malloc without free (hint, not error)
- **Description:** Hint when a variable is assigned from malloc and no corresponding free is found in the same file (heuristic).
- **Why lazy devs:** Catch obvious leaks; no hard error.
- **Strategy:** Simple scan: find `ptr = malloc(...)` (or calloc/realloc); search rest of file for `free(ptr)`; if not found, add informational diagnostic. File-level only; can have false positives (free in another file). Setting to disable.
- **Risk:** Medium (false positives).
- **Mode:** Diagnostic on save/demand, toggleable.

### 21. Warn on unsafe functions (gets, strcpy, sprintf)
- **Description:** Mark uses of gets, strcpy, strcat, sprintf with a warning and suggest safer alternative.
- **Why lazy devs:** Learn and migrate to safer APIs.
- **Strategy:** Already partially present; ensure gets, strcpy, strcat, sprintf are covered; DiagnosticSeverity.Warning; message includes “Consider using fgets/strncpy/strncat/snprintf”.
- **Risk:** Low.
- **Mode:** Diagnostic (existing), toggleable.

### 22. Suggest safer alternatives (fgets, snprintf)
- **Description:** For each unsafe function warning, provide a code action that suggests (or inserts) replacement snippet (e.g. fgets with size, snprintf with size).
- **Why lazy devs:** One-click safer replacement.
- **Strategy:** CodeActionProvider for diagnostics from (21); offer “Replace with fgets” etc. with snippet; user confirms. No silent replace.
- **Risk:** Low.
- **Mode:** Code action (command).

### 23. Double free detection (basic)
- **Description:** If the same variable appears in two `free(...)` calls in the same file, warn. Simple heuristic (same identifier).
- **Why lazy devs:** Catch a common bug.
- **Strategy:** Scan for `free(x)`; collect variable names; if any name appears twice in free, add warning. No data flow; can false-positive if variable is re-assigned. Setting to disable.
- **Risk:** Medium (false positives).
- **Mode:** Diagnostic, toggleable.

### 24. Pointer use before initialization warning
- **Description:** Heuristic: if a pointer is declared and then used (e.g. *ptr or passed to function) before any assignment in the same block, warn.
- **Why lazy devs:** Catch use-of-uninitialized-pointer.
- **Strategy:** Very simple: same-file scan for `type *ptr;` then later use of `ptr` before any `ptr =`; add informational diagnostic. Many false positives possible (assignments in branches); make it hint only and toggleable.
- **Risk:** Medium (false positives).
- **Mode:** Diagnostic, toggleable (default off or “hint” only).

---

## 🔹 Code Quality & Cleanup

### 25. Duplicate include remover
- **Description:** Find duplicate `#include` lines (same path) and remove duplicates, keeping first. Ask before applying.
- **Why lazy devs:** Clean includes without manual scanning.
- **Strategy:** Command; parse #include lines; detect duplicates; show diff or list; user confirms; apply edits.
- **Risk:** Low.
- **Mode:** Command (Lazy C: Remove Duplicate Includes). Ask before applying.

### 26. Unused include detector
- **Description:** Suggest that an include might be unused (no references to symbols from that header in the file). Heuristic only.
- **Why lazy devs:** Reduce clutter and compile time.
- **Strategy:** Command or diagnostic: list #includes; for each, check if any known symbol from that header (from a small map) appears in the file; if not, hint “possibly unused”. No full parse; many headers bring macros/types, so hint only. Setting to disable.
- **Risk:** Medium (false positives).
- **Mode:** Command (Lazy C: Detect Unused Includes) with preview; optional diagnostic.

### 27. Unused function detector (file-level)
- **Description:** List functions defined in the file that are never called (within the file) or referenced. For static functions, “unused” is reliable; for extern, “not called in this file” only.
- **Why lazy devs:** Find dead code.
- **Strategy:** Scan for function definitions; scan for calls (identifier followed by `(`); compare; add diagnostic or command output list. Toggleable.
- **Risk:** Low for static; medium for non-static (might be called from elsewhere).
- **Mode:** Command (Lazy C: Find Unused Functions) + optional diagnostic.

### 28. Magic number detector with #define suggestion
- **Description:** Detect literal numbers in code (excluding 0, 1, -1 in many contexts) and suggest adding a #define with a name. No auto-edit; suggest only.
- **Why lazy devs:** Improve readability and maintainability.
- **Strategy:** Regex for numeric literals in expressions; exclude common (0,1,-1, 100 for buffers); add informational diagnostic with message “Consider #define NAME value”; optional code action to insert #define at top. Ask before insert.
- **Risk:** Low.
- **Mode:** Diagnostic (hint) + optional code action; toggleable.

### 29. Code style formatter (braces, spacing, indentation)
- **Description:** Format C file: brace style (K&R vs Allman), spacing around operators, indentation (tabs/spaces). Configurable.
- **Why lazy devs:** Consistent style without thinking.
- **Strategy:** DocumentFormattingEditProvider; or command “Format with Lazy C”; apply rules with line-by-line and brace-aware heuristics (no full parse); use settings for style. Reversible (undo).
- **Risk:** Medium (formatting can be surprising on complex code).
- **Mode:** Command + optional format on save (setting); DocumentFormattingEditProvider.

### 30. Beginner mode (soft hints only, no auto edits)
- **Description:** When enabled, all diagnostics are informational only; no automatic edits (no auto semicolon, no auto header); all suggestions are hints. Good for learning.
- **Why lazy devs:** Less noise and no surprise changes while learning.
- **Strategy:** Global setting `lazyC.beginnerMode`; when true: downgrade diagnostic severity to Information; disable auto-add header and auto semicolon; keep commands available. No new APIs.
- **Risk:** Low.
- **Mode:** Setting only; affects existing auto-features and diagnostic severity.

---

## 🔒 Design Constraints (Summary)

| Constraint | How we satisfy it |
|------------|--------------------|
| Never modify code silently | All edits via commands with user action, or with confirm dialog for batch |
| Always ask before batch fixes | Duplicate include remover, unused include removal, etc. use showInformationMessage + confirm |
| Prefer commands over listeners | Snippets + commands; auto only for existing semicolon/header (and disable in beginner mode) |
| All warnings dismissible | Diagnostics are Information/Warning with source "lazy-c"; user can suppress or disable by setting |
| All features toggleable | Each feature has a setting under `lazyC.*` or `c-helper.*` |
| No regex-only for multi-line logic | Multi-line handled by line-by-line scan + simple state (e.g. in function, in block); no complex regex across lines |
| Performance on large files | Diagnostics run on save or on-demand; no heavy work on every keystroke; limit scan length if needed |

---

## Implementation Layout

- **package.json:** All commands, menus, keybindings, configuration (settings), snippets.
- **src/extension.ts:** Activation, registration of commands and providers; delegates to feature modules.
- **src/features/projectGenerator.ts:** Project gen, main gen (modes).
- **src/features/codeGeneration.ts:** Prototypes (on demand), header from .c, algorithm templates, snippets contribution, doc gen, static conversion, extract function, test stub.
- **src/features/compilation.ts:** Compile/run (file + Makefile), compiler detection, error/warning explainer, debug flags, sanitizers, infinite loop heuristic, output cleaner.
- **src/features/memorySafety.ts:** malloc NULL hint + code action, malloc without free, unsafe functions + code actions, double free, pointer use before init.
- **src/features/codeQuality.ts:** Duplicate include remover, unused include detector, unused function detector, magic number + code action, formatter, beginner mode (applied in extension.ts when running diagnostics).

All diagnostics go through a single `runDiagnostics()` that respects feature toggles and beginner mode.

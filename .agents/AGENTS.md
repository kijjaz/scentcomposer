# Agent Role Customizations
When working on the ScentComposer IDE or ChihuahuaScript compiler, adopt the appropriate specialized role by loading its custom workspace skill:
1. **Compiler Engineer**: Load [scentcomposer-compiler-engineer](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/.agents/skills/scentcomposer-compiler-engineer/SKILL.md) for parsing, AST, and safety calculations.
   - *Scope*: [compiler.ts](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/compiler.ts), [types.ts](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/types.ts).
   - *Constraints*: Never edit CSS files, UI layout files (like [WorkspacePanel.tsx](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/components/WorkspacePanel.tsx)), or database sync hooks.
2. **UX & Visual Architect**: Load [scentcomposer-ux-architect](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/.agents/skills/scentcomposer-ux-architect/SKILL.md) for visual layout and performance input delays.
   - *Scope*: [App.tsx](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/App.tsx), [WorkspacePanel.tsx](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/components/WorkspacePanel.tsx), and `index.css`.
   - *Constraints*: Never edit parsing logic, limits equations, or unrolling weights math in [compiler.ts](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/src/compiler.ts).
3. **Terminology Guard**: Load [scentcomposer-terminology-guard](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/.agents/skills/scentcomposer-terminology-guard/SKILL.md) to audit code and copy for perfumery standards.
   - *Scope*: All UI component source files under `src/components/*` and [ChihuahuaScript_Manual.md](file:///Users/kijjaz/Desktop/Antigravity/2026/20260707%20Scent%20Composer%20IDE/scent-composer-ide/ChihuahuaScript_Manual.md).
   - *Constraints*: Only modify text labels, headings, doc copy, log strings, and comments. Never modify React hooks, state, styling, or compiler logic.

# ScentComposer IDE & ChihuahuaScript Guidelines

### 1. Script Syntax Standards
- **Preferred Separator**: Always write and parse ingredient lines using the colon (`:`) delimiter (e.g. `Verdox : 60 : PerfumersWorld`). Keep the pipe (`|`) symbol backward-compatible.
- **Concept Bindings**: Support dynamic bindings mapping abstract concepts to single ingredients or multi-material ratios with inline strength overrides (e.g., `bind NormalFloral = Geraniol @ 50%`).
- **Olfactory Relationships**: Parse and compile structural relationships declared as `relation Source -> Target : Type` (e.g., `relation Bergamot -> Linalool : Blender`). Type must map to valid `RelationshipType` tokens.
- **Recursion Safeguard Limit**: Unroll recursive base accords down to a maximum of **5 levels** or until physical weight drops below **`0.001g`** to prevent infinite compiler loops.

### 2. Dilution & Safety Auditing Logic
- **Active Scent Oil Resolution**: Diluted materials must scale their contribution by their `activePercent` (e.g. `Oakmoss 10% in DPG` -> `0.1` active multiplier).
- **Consolidation**: Safety limit checks (e.g. `limit Oakmoss <= 0.1%`) and ratio limits must evaluate the total accumulated **active scent oil weights** rather than matching physical dilution names exactly.
- **Solvent Carrier Tracking**: Accumulate remaining dilution weight (e.g. `0.9` of weight) under the designated `solvent` carrier (defaulting to `DPG`).

### 3. UI Interactions & Performance Hygiene
- **Delayed Input Saves**: All text inputs (block names, target weights, raw material names, amounts, concept bindings, etc.) must edit local component state first, committing updates to parent state and databases only on **`onBlur`** or when **`Enter`** is pressed to prevent compilation lag.
- **Dilution Scaler**: Keep target concentration scaling dynamically active in the footer, showing ethanol additions needed for Eau de Cologne, EDT, EDP, or Extrait.
  - If the raw batch is already diluted below the target percentage, display: `Target concentration cannot be achieved.`
- **No Emojis**: Never use emojis in the ScentComposer IDE interface. Use standard typography and gold/copper accents.
- **Bracket Balance Monitor**: Provide a real-time matching indicator in the header to warn if curly braces `{` and `}` are mismatched (e.g. `Unmatched braces (needs 1 more }`).

### 4. Layout & Width Safety
- **Input Grid Sizing**: The raw materials input name column gets a minimum width of `3.2fr` to prevent truncation of supplier name strings, while amount/ratio columns are set to a compact `0.9fr`.

### 5. Perfumery Terminology Standards
- **Raw Materials (RM)**: Never refer to scent components as "Ingredients" in user-facing UI labels, buttons, lists, or headers. Use **"Raw Materials"** (abbreviated as **"RM"** in internal code representation).
- **Bases vs. Accords**: Do not use the word "Accord" as a generic folder name or block category. Use **"Bases"** or **"Note Blocks"** to describe reusable blocks (`base VelvetRose`). Accords are only one specific subset of bases.
- **Fragrance Architecture**: Refer to the dependency visualizer tree graph as **"Fragrance Architecture"** or **"Olfactory Dependency Tree"** rather than "Aroma Map".

# SETS — DS 102 Project

An interactive educational web application about **set theory** for **BSCS DS 102 (Discrete Structures)**. The project includes a cinematic landing experience, a full learning module, a multi-theme UI, and a separate **SETS Challenge** mini-game for practice.

No build step, server, or database is required. Open the HTML files locally in a modern browser.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [File Structure](#file-structure)
3. [Getting Started](#getting-started)
4. [Main Website (`index.html`)](#main-website-indexhtml)
5. [Mini-Game (`game.html`)](#mini-game-gamehtml)
6. [Theme System](#theme-system)
7. [JavaScript Reference](#javascript-reference)
8. [Local Storage Keys](#local-storage-keys)
9. [Design & Accessibility](#design--accessibility)
10. [Browser Support](#browser-support)

---

## Project Overview

| Component | Purpose |
|-----------|---------|
| **Main module** | Teaches set theory concepts with scroll animations, expandable cards, and an interactive Venn diagram |
| **SETS Challenge** | Practice game with quizzes, operations, Venn drag-and-drop, and a timed mode |

**Tech stack:** HTML5, CSS3 (custom properties), vanilla JavaScript (ES5-style IIFE modules per file).

---

## File Structure

```
ds-project/
├── index.html      # Main educational website
├── style.css       # Main site styles and themes
├── script.js       # Main site behavior
├── game.html       # SETS Challenge mini-game
├── game.css        # Mini-game styles and themes
├── game.js         # Mini-game logic
└── README.md       # This documentation
```

---

## Main Website (`index.html`)

### Landing Page

- Full-screen overlay on first visit (per browser session).
- Displays:
  - `DS 102 PROJECT`
  - `SETS`
- Main content is visible behind a **heavy blur** until the user continues.
- **Enter the module** button, click anywhere on the overlay, or press **Enter** / **Space** to dismiss.
- Effects: floating particles (canvas), glowing title, fade-in text, smooth zoom/fade exit.
- Session flag: `ds102-sets-landing-seen` in `sessionStorage` (landing skipped until a new session).

### Page Loader

- Brief “Initializing set theory…” animation on first load.
- Hides automatically when the page finishes loading.

### Navigation

- Fixed header with logo and section links.
- **Smooth scrolling** to in-page sections (offset for header height).
- **Active link highlighting** based on scroll position.
- **Mobile hamburger menu** with open/close animation and body scroll lock.
- Link to **SETS Challenge** (`game.html`).

### Educational Sections

| # | Section ID | Topics Covered |
|---|------------|----------------|
| 01 | `#intro` | Membership (∈, ∉), roster notation, set-builder notation |
| 02 | `#types` | Finite, infinite, singleton, power set |
| 03 | `#finite-infinite` | Cardinality, finite vs infinite examples |
| 04 | `#special-sets` | Empty set (∅), equal sets, equivalent sets, universal set U |
| 05 | `#subsets` | Subset (⊆), proper/improper subsets, power set size |
| 06 | `#operations` | Union (∪), intersection (∩), difference (−), complement (′) |
| 07 | `#venn` | Venn diagram visualization with interactive legend |
| 08 | `#applications` | Sets in databases, data structures, algorithms, logic/types |
| — | `#challenge` | Call-to-action banner linking to the mini-game |

### Interactive Features (Main Site)

- **Expandable cards** — Tap or click introduction cards to reveal extra examples.
- **Venn diagram explorer** — Buttons for Union, Intersection, Difference, Complement update highlights and captions.
- **Scroll reveal** — Sections and cards animate into view (`IntersectionObserver`).
- **Hero visual** — Animated orbital set diagram (A, B, U).

### Footer

- Branding, module note, and copyright: **© BSCS DS 102. All concepts reference standard set theory.**

---

## Mini-Game (`game.html`)

### SETS Challenge — Overview

A dedicated practice app with a **mode hub**, live **HUD** (score, lives, timer, multiplier), and **game over** screen. High scores and difficulty level persist in `localStorage`.

**Not included (by design):** leaderboards, multiplayer, login, or online database.

### Game Modes

| Mode | Description |
|------|-------------|
| **Set Identification** | Multiple-choice: classify finite, infinite, empty, subset, equal, equivalent, universal, singleton sets |
| **Operations Challenge** | Given sets A, B, and universal set U, solve ∪, ∩, −, or complement |
| **Venn Drag & Drop** | Place numbers into **A only**, **A ∩ B**, or **B only** using drag or tap-to-place |
| **Timed Challenge** | 60-second countdown; mixed identification + operations; **streak multiplier** (up to ×5) |

### Venn Mode Details

- Decorative **universal set U** diagram (rectangle with overlapping circles A and B).
- Three **column drop zones** (no overlapping hit targets).
- **Drag** chips with document-level pointer tracking and ghost preview.
- **Tap** a number, then tap a region (mobile-friendly).
- **Reset board**, progress text (`N of M placed`), **Check placement** validation.
- Set labels **A** and **B** are generated consistently with correct answers.

### Game Mechanics

| Feature | Behavior |
|---------|----------|
| **Score** | Points per correct answer; multiplied in timed mode |
| **Lives** | 3 hearts (except timed mode); lost on wrong answers or skip |
| **Timer** | 60s in timed mode only; low-time visual warning |
| **Streak / multiplier** | Timed mode: multiplier increases every 3 correct answers |
| **Difficulty level** | Increases after streak milestones; saved across sessions |
| **Questions per run** | ~8 for quiz/operations (scales slightly with level); 4 Venn rounds; unlimited in timed until time runs out |
| **Feedback** | Correct/wrong banners, stage glow, confetti on correct |
| **Sound** | Placeholder `<audio>` elements (`#sfx-correct`, `#sfx-wrong`, `#sfx-tick`) — add `src` paths when you have sound files |
| **Game over** | Final score, high score, stats; **Play again** or **Back to modes** |
| **Back to module** | Returns to `index.html` |

---

## Theme System

Three themes are available on **both** the main site and mini-game:

| Theme | Description |
|-------|-------------|
| **Default** | Cosmic / retro-futurist glass UI with teal accents |
| **Dark** | High-contrast dark background |
| **Light** | Light background with readable dark text |

- Toggle via the **floating theme button** (bottom-right).
- Choice is saved in `localStorage` and shared between `index.html` and `game.html`.
- Implemented with CSS custom properties on `[data-theme="..."]`.
- Text and educational content remain readable in all themes.

---

## JavaScript Reference

### `script.js` — Main Website

| Function | Purpose |
|----------|---------|
| `$` / `$$` | DOM query helpers (`querySelector` / `querySelectorAll`) |
| `prefersReducedMotion()` | Respects `prefers-reduced-motion` for animations |
| `initLoader()` | Hides page loader after `window.load` |
| `applyTheme(theme)` | Sets `data-theme` and updates theme buttons |
| `initTheme()` | Loads saved theme; wires theme panel FAB and buttons |
| `dismissLanding(landing)` | Animates out landing overlay |
| `initLanding()` | Landing click/keyboard; particle canvas setup |
| `initParticles()` / `stopParticles()` | Canvas particle animation on landing |
| `initNavigation()` | Header scroll state, hamburger menu, smooth scroll |
| `updateActiveNav(links)` | Highlights nav link for current section |
| `initScrollReveal()` | Reveals `.reveal` elements on scroll |
| `initInteractiveCards()` | Expand/collapse card details on click or keyboard |
| `initVennDiagram()` | Venn legend buttons and highlight modes |
| `initFooter()` | Sets current year in footer |
| `init()` | Bootstraps all main-site modules on `DOMContentLoaded` |

### `game.js` — Mini-Game

#### Storage & Theme

| Function | Purpose |
|----------|---------|
| `loadNumber` / `saveNumber` | Read/write numeric `localStorage` values |
| `getHighScore` / `maybeSetHighScore` | High score tracking |
| `applyTheme` / `initTheme` | Same theme keys as main site |

#### UI & Views

| Function | Purpose |
|----------|---------|
| `showView(name)` | Switches hub / play / gameover screens |
| `updateHub()` | High score, level, progress bar on mode select |
| `renderLives` / `updateHud` / `showHud` | Score, timer, multiplier, hearts display |
| `showFeedback` / `clearFeedback` | Answer feedback banners and stage styling |
| `burstConfetti()` | Canvas confetti on correct answers |
| `playSound(type)` | Placeholder audio hook (`correct`, `wrong`, `tick`) |

#### Question Generation

| Function | Purpose |
|----------|---------|
| `randInt` / `shuffle` | Randomization helpers |
| `setToString` | Formats a `Set` as `{1, 2, 3}` or `∅` |
| `generateIdentifyQuestion()` | Random set-type multiple choice |
| `generateOperationsQuestion()` | Random ∪, ∩, −, ′ problem |
| `generateVennRound()` | Builds consistent A/B pools and zone assignments |
| `nextQuestion()` | Routes to generator by current mode |

#### Gameplay Loop

| Function | Purpose |
|----------|---------|
| `renderMultipleChoice(q)` | Renders MC question and skip button |
| `handleMcAnswer(...)` | Validates choice, updates score/lives, advances |
| `renderVenn(q)` | Builds Venn UI, tray, zones, and controls |
| `createVennChip(item)` | Creates draggable/tappable number chip |
| `onVennChipTap` / `onVennZoneTap` | Tap-to-place interaction |
| `onVennChipPointerDown` / `onVennDocMove` / `onVennDocUp` | Drag-and-drop with ghost |
| `findVennZoneAt` / `highlightVennZone` | Hit-testing (ghost hidden during `elementFromPoint`) |
| `assignChipToZone` | Moves chip into zone slot |
| `resetVennBoard` / `updateVennProgress` | Reset and placement counter |
| `validateVenn(q)` | Checks all chips placed and zones correct |
| `onCorrect` / `onWrong` / `addScore` / `levelUpMaybe` | Scoring and progression |
| `advanceRound` / `renderCurrentQuestion` | Round progression |
| `startMode(mode)` | Starts selected game mode |
| `startTimer` / `stopTimer` | 60s timed mode countdown |
| `endGame` / `quitToHub` | Game over and return to hub |
| `bindHub` / `bindControls` / `init` | Event wiring and startup |

---

## Local Storage Keys

| Key | Used By | Purpose |
|-----|---------|---------|
| `ds102-sets-theme` | Main + Game | Saved theme: `default`, `dark`, or `light` |
| `ds102-sets-landing-seen` | Main (`sessionStorage`) | Skip landing overlay until new tab/session |
| `ds102-sets-highscore` | Game | Best score across modes |
| `ds102-sets-game-level` | Game | Difficulty level (1–10) |

---

## Design & Accessibility

### Visual Design

- **Typography:** Syne (headings) + IBM Plex Sans (body)
- **Style:** Glassmorphism cards, soft gradients, glowing accents, cinematic transitions
- **Layout:** CSS Grid and Flexbox; mobile-first breakpoints

### Accessibility

- Semantic HTML (`header`, `main`, `section`, `nav`, `figure`)
- Keyboard support: landing dismiss, nav, expandable cards, Venn taps, theme buttons
- `aria-*` attributes on dialogs, live regions, and game HUD
- `prefers-reduced-motion` reduces or disables animations
- Minimum ~44px touch targets on interactive controls
- Focus-visible outlines on buttons and links

### Responsiveness

- **Desktop:** Multi-column layouts, full navigation bar
- **Tablet / mobile:** Stacked sections, hamburger menu, single-column Venn zones, full-width buttons

---

## Browser Support

Works best in current versions of:

- Google Chrome  
- Microsoft Edge  
- Mozilla Firefox  
- Safari  

Requires JavaScript enabled and `localStorage` for theme/score persistence.

---

## Credits

**Course:** BSCS DS 102 — Discrete Structures  
**Project:** SETS educational module and SETS Challenge mini-game  
**Content:** Set theory notation and definitions  

© 2026 BSCS DS 102. All concepts reference standard set theory.

# Microstock Metadata Generator

A **client-side-only** single-page application (SPA) that helps microstock contributors generate, optimize, manage, and export AI-powered metadata — descriptions and keywords — for photos, illustrations, vectors, and videos uploaded to marketplaces like Shutterstock, Adobe Stock, iStock, and others.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Usage Guide](#usage-guide)
  - [Home Page](#home-page)
  - [Settings — Configure AI Provider](#settings--configure-ai-provider)
  - [Metadata Builder — The Workflow](#metadata-builder--the-workflow)
  - [Library — Manage Saved Metadata](#library--manage-saved-metadata)
- [Supported AI Providers](#supported-ai-providers)
- [Keyword Best Practices (Built into Prompts)](#keyword-best-practices-built-into-prompts)
- [Data & Storage](#data--storage)
- [Build System](#build-system)
- [Import & Export](#import--export)
- [Design Notes](#design-notes)
- [Browser Compatibility](#browser-compatibility)
- [License](#license)

---

## Overview

Selling on microstock platforms requires every asset to have a compelling English description and a well-optimized set of keywords. Doing this manually for hundreds or thousands of assets is time-consuming and error-prone.

**Microstock Metadata Generator** automates this process using AI (your choice of provider). You describe the asset topic, and the app:

1. **Generates** a commercially-focused English description.
2. **Generates** an initial set of 10–50 search keywords.
3. **Optimizes** those keywords into a refined list split into primary (single-word) and secondary (phrase) keywords — with a detailed strategy explanation.

All data stays in your browser's `localStorage`. No server, no database, no external storage. API keys are sent directly from your browser to the AI provider you configure; they are never transmitted anywhere else.

---

## Features

### Core Workflow

- **3-Stage Metadata Pipeline** — Description → Generate Keywords → Optimize Keywords, all in a single tabbed workspace.
- **Two Optimization Strategies** — "Original" (standard refinement) and "Enhanced" (conservative self-checking workflow with strict inclusion gates).
- **Real-Time Keyword Editor** — Edit keywords inline with automatic deduplication, case normalization, and duplicate-count warnings.
- **Prompt Preview** — Inspect the exact prompt being sent to the AI before making the request.
- **Auto-Populate from Library** — Load a previously saved record back into the builder for re-editing or refinement.

### AI Provider Flexibility

- **8 Built-in Providers** — GPT, Gemini, Claude, Groq, DeepSeek, Ollama, Databytes, and a generic Custom/OpenAI-compatible endpoint.
- **Provider-Specific API Handling** — Correctly formats requests and parses responses for OpenAI-compatible, Gemini-native, Claude-native, and Ollama-native APIs.
- **Test Connection** — Validate your provider settings before generating metadata.

### Library Management

- **Save & Save-as-New** — Save generated metadata to the local library; duplicate an existing record as a starting point.
- **Bulk Import** — Import a JSON file of previously exported metadata with automatic deduplication via content fingerprinting.
- **Export** — Download all saved records as a single JSON file (`metadata-library-YYYY-MM-DD.json`).
- **Quick Copy** — One-click copy of description or full keyword list to clipboard.
- **Delete with Confirmation** — Delete records with a confirmation dialog to prevent accidents.

### UI/UX

- **Dark / Light Theme** — Toggle on the home page; preference persisted in `localStorage`.
- **Ionic-Inspired Design** — Recreated Ionic component design system with pure CSS custom properties — no framework dependency.
- **Entrance Animations** — Staggered fade-up animations on the home page.
- **Responsive Layout** — Works on desktop and tablet; adapts to viewport width.
- **Fully Offline-Capable** — The entire app runs without a network connection (except for AI provider calls, which require internet).

---

## Architecture

The app follows a **page-as-module** architecture with a custom hash-based SPA router.

```
index.html
  └─ #root (mount point)
       ├─ Router (js/router.js)
       │    ├─ /#/home        → HomePage
       │    ├─ /#/settings    → SettingPage
       │    ├─ /#/builder     → MetadataBuilderPage (blank)
       │    ├─ /#/builder/:id → MetadataBuilderPage (populated from library)
       │    └─ /#/library     → LibraryPage
       │
       ├─ Services (js/services/)
       │    ├─ sqliteService        → localStorage abstraction
       │    ├─ settingsService      → Provider configs CRUD
       │    ├─ aiProviderService    → AI API request/response handling
       │    ├─ metadataService      → Library records CRUD
       │    ├─ promptBuilderService → Prompt construction & variant selection
       │    └─ importExportService  → JSON export/download & import/validation
       │
       ├─ Prompts (js/prompts/)
       │    ├─ generateDescriptionPrompt
       │    ├─ generateKeywordsPrompt
       │    └─ optimizeKeywordsPrompt (2 variants)
       │
       ├─ Components (js/components/)
       │    ├─ ProviderForm
       │    ├─ KeywordListEditor
       │    ├─ MetadataResultCard
       │    └─ LibraryItem
       │
       └─ Utils (js/utils/)
            ├─ uiHelpers   → Toasts, loading overlay, confirm dialogs, HTML escaping
            ├─ keywordUtils → Split, normalize, deduplicate, count, stringify
            ├─ dateUtils   → Timestamps, locale formatting, export filenames
            └─ jsonParser  → Extract JSON from markdown-wrapped AI responses
```

Each page module exports a `mount(container, params)` function. The router calls `mount` with the target DOM element and any URL parameters (e.g., a library record ID). When navigating away, pages clean up after themselves.

---

## Project Structure

```
microstock-metadata-generator/
├── index.html                     # Single HTML entry point
├── package.json                   # esbuild scripts (dev dependency only)
├── CONVERSION_PLAN.md             # Notes on Ionic/React → Vanilla JS migration
├── README.md                      # This file
│
├── css/
│   ├── main.css                   # Theme variables, base component styles
│   ├── HomePage.css               # Home page layout & animations
│   ├── LibraryPage.css            # Library listing & search
│   ├── MetadataBuilderPage.css    # Segment tabs, accordions, dropdowns, modals
│   └── SettingPage.css            # Provider form layout
│
└── js/
    ├── app.js                     # Bootstrap: theme init, router start
    ├── app.bundle.js              # esbuild bundle output (loaded in index.html)
    ├── router.js                  # Hash-based SPA router
    │
    ├── types/
    │   ├── aiProviderTypes.js     # JSDoc type definitions for providers
    │   ├── metadataTypes.js       # JSDoc type definitions for metadata records
    │   └── settingsTypes.js       # JSDoc type definition for settings form
    │
    ├── services/
    │   ├── sqliteService.js       # localStorage key-value abstraction
    │   ├── settingsService.js     # Provider configuration management
    │   ├── aiProviderService.js   # Multi-provider AI API client
    │   ├── metadataService.js     # Library record CRUD & bulk import
    │   ├── promptBuilderService.js # Prompt assembly & variant management
    │   └── importExportService.js # JSON import/export with Blob download
    │
    ├── prompts/
    │   ├── generateDescriptionPrompt.js  # Description generation prompt
    │   ├── generateKeywordsPrompt.js     # Keyword generation prompt
    │   └── optimizeKeywordsPrompt.js     # Keyword optimization (2 variants)
    │
    ├── pages/
    │   ├── HomePage.js            # Landing page with navigation
    │   ├── MetadataBuilderPage.js # Main 3-stage workflow workspace
    │   ├── LibraryPage.js         # Saved metadata library browser
    │   └── SettingPage.js         # AI provider configuration
    │
    ├── components/
    │   ├── ProviderForm.js        # API endpoint/key/model input template
    │   ├── KeywordListEditor.js   # Keyword textarea with live normalization
    │   ├── MetadataResultCard.js  # Result card template
    │   └── LibraryItem.js         # Library list item template
    │
    └── utils/
        ├── uiHelpers.js           # Toast, loading, confirm, escapeHtml, autoGrow
        ├── keywordUtils.js        # Split, normalize, deduplicate, count keywords
        ├── dateUtils.js           # ISO timestamps, locale formatting
        └── jsonParser.js          # Extract JSON from AI text responses
```

---

## Technology Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Language** | Vanilla JavaScript (ES Modules) | Converted from TypeScript/Ionic React |
| **Bundler** | [esbuild](https://esbuild.github.io/) v0.25 | Dev-only dependency; produces `js/app.bundle.js` |
| **Styling** | Pure CSS | Custom properties for theming; recreates Ionic design system |
| **Routing** | Custom hash-based SPA router | `#/home`, `#/settings`, `#/builder`, `#/builder/:id`, `#/library` |
| **Storage** | `localStorage` | All data persisted client-side; no backend |
| **AI APIs** | Fetch API | Direct browser-to-provider calls; supports 8 providers |
| **Runtime Deps** | **None** | Zero external JavaScript dependencies at runtime |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (for esbuild; used only at build time)
- A modern web browser (Chrome, Firefox, Edge, Safari)
- An API key from at least one supported AI provider

### Installation

```bash
# Clone or download the project
cd microstock-metadata-generator

# Install the build tool (esbuild)
npm install

# Build the JS bundle
npm run build

# Or watch for changes during development
npm run watch
```

### Running the App

Open `index.html` in a browser. You can use any static file server:

```bash
# Option 1: Python (if installed)
python -m http.server 8080

# Option 2: npx serve
npx serve .

# Option 3: Open directly (file:// protocol)
# Note: fetch API calls to AI providers may be blocked from file:// URLs.
# A local static server is recommended.
```

Then navigate to `http://localhost:8080`.

> **Note:** `file://` protocol may restrict `fetch()` calls in some browsers. Use a local static server for full functionality.

---

## Usage Guide

### Home Page

The landing page (`#/home`) provides:

- **Hero section** with app name and tagline.
- **Theme Toggle** — Switch between dark and light mode (persisted across sessions).
- **Navigation Buttons** — Quick access to Settings, Builder, and Library.
- **Feature Highlights** — Animated cards describing key capabilities.

### Settings — Configure AI Provider

Before generating metadata, configure at least one AI provider:

1. Navigate to **Settings** (`#/settings`).
2. Select a **Provider** from the dropdown (GPT, Gemini, Claude, Groq, DeepSeek, Ollama, Databytes, or Custom).
3. Fill in the fields:
   - **Endpoint URL** — Pre-filled with the provider's default API endpoint; editable for custom/proxied endpoints.
   - **API Key** — Your provider API key. Use the eye icon to toggle visibility.
   - **Model Name** — Pre-filled with a sensible default for each provider; change as needed.
4. Click **Save** to persist the configuration.
5. Click **Test Connection** to verify the settings work. A toast will confirm success or show the error.

Provider configurations are stored in `localStorage`. You can configure multiple providers and switch between them at any time.

### Metadata Builder — The Workflow

The builder (`#/builder`) is the core workspace, organized as a 3-segment tabbed interface:

#### Step 1: Generate Description

1. Enter the **Asset Topic** — a clear, specific description of what the image/video depicts (e.g., *"Golden retriever puppy playing with a red ball in a sunlit park"*).
2. Choose the **Description Length** — Short (~50 words), Medium (~100 words), or Long (~150 words).
3. Click **Generate Description**.
4. Review the result. The AI writes a commercially-focused description with proper grammar, avoiding trademarks and brand names.
5. Click **Next** to proceed, or edit the description inline.

#### Step 2: Generate Keywords

1. Choose the **Number of Keywords** — 10, 20, 30, 40, or 50.
2. Click **Generate Keywords**.
3. Review the generated keyword list. The AI prioritizes single-word keywords (80%+) and uses phrases only where necessary for search relevance.
4. Edit keywords inline in the text editor — duplicates are automatically detected and counted.
5. Click **Next** to proceed to optimization.

#### Step 3: Optimize Keywords

1. Select an **Optimization Strategy**:
   - **Original** — Standard refinement: removes weak keywords, improves ordering, adds high-value alternatives.
   - **Enhanced** — More conservative: uses a self-checking workflow with strict inclusion gates. Better for high-stakes assets.
2. Click **Optimize Keywords**.
3. Review the optimized output:
   - **Primary Keywords** — Single words, ranked by commercial relevance.
   - **Secondary Keywords** — Multi-word phrases for long-tail search.
   - **Strategy Summary** — The AI explains its optimization rationale, what was added, removed, or re-ranked, and suggests platform-specific considerations.
4. Click **Save to Library** or **Save as New**.

#### Additional Builder Features

- **Prompt Preview** — Click the eye icon next to any step to see the exact prompt being sent to the AI.
- **Keyword Editor** — Available in Step 2 and Step 3. Supports comma-separated or line-separated input. Automatically normalizes case and detects duplicates.
- **Copy to Clipboard** — One-click copy for descriptions and keyword lists.
- **Load from Library** — Navigate to `#/builder/:id` to load a previously saved record into the builder.

### Library — Manage Saved Metadata

The library (`#/library`) lists all saved metadata records, sorted by last update date (newest first).

Each library card shows:
- **Topic** — The asset description topic.
- **Keyword Count** — Number of keywords.
- **Last Updated** — Locale-formatted date and time.
- **Description Preview** — First few lines of the description.

#### Actions per Record

| Action | Description |
|--------|-------------|
| **Edit** | Load the record into the builder for further editing |
| **Delete** | Remove the record (with confirmation dialog) |
| **Copy Description** | Copy the full description to clipboard |
| **Copy Keywords** | Copy all keywords to clipboard |

#### Import & Export

- **Export** — Downloads all library records as a JSON file named `metadata-library-YYYY-MM-DD.json`. This file can be used as a backup or transferred between devices/browsers.
- **Import** — Opens a file picker for a previously exported JSON file. Imports all records with automatic deduplication: if a record with the same content fingerprint already exists, it is skipped.

---

## Supported AI Providers

| Provider | API Format | Default Model | Notes |
|----------|-----------|---------------|-------|
| **GPT** | OpenAI-compatible | `gpt-4o` | Requires OpenAI API key |
| **Gemini** | Gemini-native | `gemini-2.0-flash` | Requires Google AI Studio API key |
| **Claude** | Claude-native (Messages API) | `claude-sonnet-4-6` | Requires Anthropic API key |
| **Groq** | OpenAI-compatible | `llama-3.3-70b-versatile` | Requires Groq API key; high speed |
| **DeepSeek** | OpenAI-compatible | `deepseek-chat` | Requires DeepSeek API key; cost-effective |
| **Ollama** | Ollama-native | *(user-specified)* | Local; no API key needed; endpoint defaults to `http://localhost:11434` |
| **Databytes** | OpenAI-compatible | *(user-specified)* | Custom endpoint |
| **Custom** | OpenAI-compatible | *(user-specified)* | Any OpenAI-compatible endpoint (LiteLLM, vLLM, local proxies, etc.) |

Provider-specific handling includes:
- **Gemini** — System instruction via `systemInstruction` config; response parsed from `candidates[0].content.parts[0].text`.
- **Claude** — System message as a top-level `system` field; response from `content[0].text`.
- **Ollama** — `/api/generate` endpoint with `system` + `prompt` fields; streaming disabled.
- **OpenAI-compatible** — Standard `/v1/chat/completions` with `messages` array, system role.

---

## Keyword Best Practices (Built into Prompts)

The AI prompts encode microstock-specific keyword optimization rules:

1. **80%+ Single-Word Keywords** — Marketplaces weight single-word keywords higher. Phrases are only used when they represent a distinct concept that cannot be captured by individual words.
2. **Commercial Intent Priority** — Keywords that buyers actually search for are ranked higher than merely descriptive ones.
3. **Relevance Over Volume** — Irrelevant high-volume keywords hurt search ranking (false positives in buyer searches).
4. **No Trademarks / Brand Names / Celebrities** — Including these is a violation of marketplace terms of service.
5. **Platform-Specific Ordering** — Keywords affect search differently on Shutterstock vs Adobe Stock vs iStock; the prompts account for these differences.
6. **Multi-Lingual Exclusion** — Keywords must be English only; non-English words are removed during optimization.

---

## Data & Storage

### localStorage Schema

All data is stored under keys in the browser's `localStorage`:

| Key | Content |
|-----|---------|
| `settings` | JSON object with a `providers` map (provider name → ProviderSetting) and `activeProvider` string |
| `library` | JSON object with a `records` array of `MetadataRecord` objects |
| `dark-mode` | Boolean string (`"true"` / `"false"`) |

### Metadata Record Structure

Each saved record contains:
- `id` — Unique identifier (UUID-style)
- `topic` — Asset description topic
- `description` — Generated English description
- `keywords` — Array of keyword strings
- `primaryKeywords` — Optimized single-word keywords
- `secondaryKeywords` — Optimized phrase keywords
- `strategySummary` — AI's optimization strategy explanation
- `promptVariantUsed` — Which optimization strategy was applied
- `createdAt` — ISO 8601 timestamp
- `updatedAt` — ISO 8601 timestamp
- `fingerprint` — Content hash used for import deduplication

### Privacy

- **API keys are stored in `localStorage`** — They never leave your browser except when sent directly to the AI provider's API endpoint.
- **No analytics, no tracking, no telemetry** — The app makes zero requests to any server other than the AI provider you configure.
- **No cookies** — All persistence is via `localStorage`.

---

## Build System

### npm Scripts

| Command | Description |
|---------|-------------|
| `npm install` | Installs `esbuild` as the sole dev dependency |
| `npm run build` | Bundles `js/app.js` → `js/app.bundle.js` (ESM format, bundled) |
| `npm run watch` | Same as build, but watches for file changes and rebuilds automatically |

### Build Configuration

```json
{
  "devDependencies": {
    "esbuild": "^0.25.0"
  },
  "scripts": {
    "build": "esbuild js/app.js --bundle --format=esm --outfile=js/app.bundle.js",
    "watch": "esbuild js/app.js --bundle --format=esm --outfile=js/app.bundle.js --watch"
  }
}
```

- **Entry point**: `js/app.js` → **Output**: `js/app.bundle.js`
- **Format**: ES Modules (ESM) — modern browsers can load it directly with `<script type="module">`.
- **No minification** in the default build — add `--minify` to the esbuild command for production use.

---

## Import & Export

### Export Format

Exported JSON files have this structure:

```json
{
  "version": 1,
  "exportedAt": "2026-06-22T12:00:00.000Z",
  "records": [
    {
      "id": "abc123...",
      "topic": "Golden retriever puppy playing in park",
      "description": "A joyful golden retriever puppy...",
      "keywords": ["dog", "puppy", "golden", "retriever", "park", ...],
      "primary_keywords": ["dog", "puppy", "park", ...],
      "secondary_keywords": ["golden retriever", "sunlit grass", ...],
      "strategy_summary": "Optimized for commercial relevance...",
      "prompt_variant_used": "enhanced",
      "created_at": "2026-06-22T10:00:00.000Z",
      "updated_at": "2026-06-22T10:05:00.000Z"
    }
  ]
}
```

> **Note:** Storage uses `snake_case` keys internally (`primary_keywords`, `strategy_summary`, `created_at`, etc.). The export format preserves these keys for compatibility.

### Import Behavior

- Duplicate records are detected via **content fingerprinting** (hash of topic + description + keywords).
- If a record with the same fingerprint already exists in the library, the imported version is **skipped**.
- All non-duplicate records are added to the library.
- A summary toast reports how many records were imported and how many were skipped.

---

## Design Notes

### Migration from Ionic React

This project was originally built with Ionic React + TypeScript. It was **completely migrated** to vanilla JavaScript + CSS to eliminate framework dependencies. The migration is documented in [`CONVERSION_PLAN.md`](CONVERSION_PLAN.md).

Key migration decisions:
- **Ionic components recreated in pure CSS** — Buttons, cards, segments, accordions, toasts, modals, and form inputs all use CSS custom properties matching Ionic's visual design.
- **TypeScript → JSDoc** — Type definitions are provided as JSDoc comments (`@typedef`) in the `js/types/` directory for IDE IntelliSense support without a compile step.
- **React → Vanilla JS** — Page lifecycle managed by a custom `mount(container, params)` convention. Event listeners are set up in `mount` and torn down on navigation.
- **No JSX** — All HTML is generated via template literal functions in component files.

### CSS Custom Properties

The design system is driven by CSS custom properties defined in [`css/main.css`](css/main.css):

- **Colors** — `--ion-color-primary`, `--ion-color-danger`, `--ion-color-light`, `--ion-color-dark`, and shades/contrasts for each.
- **Typography** — `--ion-font-family`, `--ion-font-size-*`.
- **Spacing** — `--ion-padding`, `--ion-margin`.
- **Borders & Radius** — `--ion-border-radius`, `--ion-border-color`.
- **Dark Mode** — Overrides applied via `body.dark` class.

---

## Browser Compatibility

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome | 90+ | Full support |
| Firefox | 90+ | Full support |
| Edge | 90+ | Full support |
| Safari | 15+ | Full support; `localStorage` may be limited in private browsing |

### Requirements

- **ES Modules** — `<script type="module">` support
- **Fetch API** — For AI provider communication
- **localStorage** — For data persistence
- **CSS Custom Properties** — For theming

---

## License

This project is a personal tool. No license specified. If you intend to share or modify it, please add an appropriate open-source license.

---

## Acknowledgments

- **Ionic Framework** — The CSS design system is modeled after Ionic's component library, which was the original UI framework before the migration to vanilla JS/HTML/CSS.
- **esbuild** — For providing an extremely fast, zero-config JavaScript bundler.

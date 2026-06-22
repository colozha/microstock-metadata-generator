/**
 * MetadataBuilderPage.js — Mount function (replaces MetadataBuilderPage.tsx).
 */
import { aiProviderService } from '../services/aiProviderService.js';
import { metadataService } from '../services/metadataService.js';
import {
  DEFAULT_OPTIMIZE_PROMPT_VARIANT_ID,
  promptBuilderService
} from '../services/promptBuilderService.js';
import { settingsService } from '../services/settingsService.js';
import {
  normalizeKeywordList,
  splitKeywords
} from '../utils/keywordUtils.js';
import {
  autoGrow,
  escapeHtml,
  hideLoading,
  showLoading,
  showToast
} from '../utils/uiHelpers.js';
import {
  bindKeywordListEditor,
  renderKeywordListEditor
} from '../components/KeywordListEditor.js';
import { renderMetadataResultCard } from '../components/MetadataResultCard.js';

/* ---- Inline SVG Icons ---- */
const PENCIL_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M384 224l-96-96 160-160 96 96-160 160zm-32 32L64 544 0 480 288 192l64 64z"/></svg>';
const ADD_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M288 256v160h-64V256H64v-64h160V32h64v160h160v64H288z"/></svg>';
const FLASH_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M256 32L128 256h96v224l128-224h-96l96-224z"/></svg>';
const COLOR_WAND_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M160 256l-96 96 96 96 96-96-96-96zm192-192l-32 64-64 32 64 32 32 64 32-64 64-32-64-32-32-64zm-144 16l-16 32-32 16 32 16 16 32 16-32 32-16-32-16-16-32z"/></svg>';
const COPY_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M336 64h-160c-26.5 0-48 21.5-48 48v16h-48c-26.5 0-48 21.5-48 48v240c0 26.5 21.5 48 48 48h208c26.5 0 48-21.5 48-48v-16h48c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48h-48V64zM176 112h160v48H176v-48zm240 240c0 8.8-7.2 16-16 16H176V176h224c8.8 0 16 7.2 16 16v160z"/></svg>';
const SAVE_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M464 64l-16-16H64l-16 16v384l16 16h384l16-16V64zM256 416c-35.3 0-64-28.7-64-64s28.7-64 64-64 64 28.7 64 64-28.7 64-64 64zm128-256H128v-96h256v96z"/></svg>';
const DUPLICATE_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M448 96v288l-64 64H160l-64-64V96h64v-32h64v32h160v-32h64v32zm-288 288v-288H128v288h32zm256-288h-224v288h224V96z"/></svg>';
const EYE_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M256 192c-35.3 0-64 28.7-64 64s28.7 64 64 64 64-28.7 64-64-28.7-64-64-64zm0 96c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32z"/><path d="M508.5 247.4C461.3 156.5 363.7 96 256 96S50.7 156.5 3.5 247.4c-4.7 7.9-4.7 17.3 0 25.2C50.7 355.5 148.3 416 256 416s205.3-60.5 252.5-143.4c4.7-7.9 4.7-17.3 0-25.2zM256 384c-85.1 0-162.4-47.8-205.2-128C93.6 175.8 170.9 128 256 128s162.4 47.8 205.2 128C418.4 336.2 341.1 384 256 384z"/></svg>';
const CLOSE_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M405 136.8l-29.8-29.8L256 226.2 136.8 107l-29.8 29.8L226.2 256 107 375.2l29.8 29.8L256 285.8l119.2 119.2 29.8-29.8L285.8 256z"/></svg>';
const CHEVRON_DOWN_ICON_SVG =
  '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M256 350.1L108.9 203l-29.8 29.8L256 409.7l176.9-176.9-29.8-29.8z"/></svg>';

/* ---- Constants ---- */
const STORAGE_KEYS = {
  segment: 'metadata-builder-last-segment',
  keywordCount: 'metadata-builder-last-keyword-count',
  optimizeCount: 'metadata-builder-last-optimize-count',
  optimizePromptVariant: 'metadata-builder-last-optimize-prompt-variant'
};

const optimizePromptOptions = promptBuilderService.getOptimizePromptOptions();

/* ---- Helper functions ---- */

const createDefaultDraft = () => ({
  assetTopic: '',
  descriptionNotes: '',
  descriptionKeywords: '',
  styleContextNote: '',
  descriptionLength: 'medium',
  description: '',
  keywordNotes: '',
  targetKeywordCount: Number(localStorage.getItem(STORAGE_KEYS.keywordCount) ?? '40'),
  generatedKeywords: [],
  generatedKeywordPriorities: [],
  generatedKeywordStrategySummary: [],
  optimizeSeedKeywords: '',
  optimizeKeywordCount: Number(localStorage.getItem(STORAGE_KEYS.optimizeCount) ?? '40'),
  optimizedPrimaryKeywords: [],
  optimizedSecondaryPhraseKeywords: [],
  topPriorityKeywords: [],
  removedOrAvoidedKeywords: [],
  strategySummary: []
});

const parseReasonList = (value) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [keyword, ...reasonParts] = line.split('|');
      return { keyword: keyword.trim(), reason: reasonParts.join('|').trim() };
    })
    .filter((item) => item.keyword && item.reason);

const stringifyReasonList = (value) =>
  value.map((item) => `${item.keyword} | ${item.reason}`).join('\n');

const stringifyList = (value) => value.join('\n');
const stringifyCommaList = (value) => value.join(', ');

const mergeOptimizedKeywords = (primaryKeywords, secondaryPhraseKeywords) => [
  ...primaryKeywords,
  ...secondaryPhraseKeywords
];

const capFirst = (str) => str.charAt(0).toUpperCase() + str.slice(1);

/* ---- Page Mount ---- */

export const mount = (container, params) => {
  const state = {
    recordId: params?.[0] ?? null,
    draft: createDefaultDraft(),
    loading: false,
    segment: localStorage.getItem(STORAGE_KEYS.segment) || 'description',
    selectedOptimizePromptId: (() => {
      const stored = localStorage.getItem(STORAGE_KEYS.optimizePromptVariant);
      return optimizePromptOptions.some((o) => o.id === stored)
        ? stored
        : DEFAULT_OPTIMIZE_PROMPT_VARIANT_ID;
    })()
  };

  /* ---- Lifecycle ---- */

  const loadRecord = async () => {
    if (!params?.[0]) {
      render();
      return;
    }

    const record = await metadataService.getById(params[0]);
    if (!record) {
      state.recordId = null;
      state.draft = createDefaultDraft();
      render();
      return;
    }

    state.recordId = record.id;
    state.draft = {
      ...createDefaultDraft(),
      assetTopic: record.assetTopic,
      description: record.description,
      generatedKeywords: record.generatedKeywords,
      optimizeSeedKeywords: record.generatedKeywords.join(', '),
      optimizedPrimaryKeywords: record.optimizedPrimaryKeywords,
      optimizedSecondaryPhraseKeywords: record.optimizedSecondaryPhraseKeywords,
      topPriorityKeywords: record.topPriorityKeywords,
      removedOrAvoidedKeywords: record.removedOrAvoidedKeywords,
      strategySummary: record.strategySummary
    };
    render();
  };

  /* ---- State helpers ---- */

  const updateDraft = (patch) => {
    state.draft = { ...state.draft, ...patch };
  };

  const showMessage = (message, color = 'primary') => {
    showToast(message, color, 2500);
  };

  const validateKeywordCount = (count) => {
    if (count < 10 || count > 50) {
      throw new Error('Target keyword count must be between 10 and 50.');
    }
  };

  const requireTopic = () => {
    if (!state.draft.assetTopic.trim()) {
      throw new Error('Asset topic is required.');
    }
  };

  const getEffectiveOptimizeSeedKeywords = () =>
    normalizeKeywordList(
      state.draft.optimizeSeedKeywords.trim()
        ? state.draft.optimizeSeedKeywords
        : state.draft.generatedKeywords
    );

  /* ---- Action handlers ---- */

  const handleGenerateDescription = async () => {
    state.loading = true;
    showLoading('Working...');
    try {
      requireTopic();
      const prompt = promptBuilderService.buildDescriptionPrompt({
        assetTopic: state.draft.assetTopic,
        notes: [state.draft.descriptionNotes, state.draft.styleContextNote]
          .filter(Boolean)
          .join('\n'),
        keywords: state.draft.descriptionKeywords,
        length: state.draft.descriptionLength
      });
      const response = await aiProviderService.generateDescription(prompt);
      updateDraft({ description: response.data.description.trim() });
      showMessage(
        `Description generated with ${response.providerName} / ${response.modelName}.`,
        'success'
      );
      render();
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'Description generation failed.',
        'danger'
      );
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const handleGenerateKeywords = async () => {
    state.loading = true;
    showLoading('Working...');
    try {
      requireTopic();
      validateKeywordCount(state.draft.targetKeywordCount);
      const prompt = promptBuilderService.buildKeywordsPrompt({
        assetTopic: state.draft.assetTopic,
        description: state.draft.description,
        notes: state.draft.keywordNotes || state.draft.descriptionNotes,
        targetKeywordCount: state.draft.targetKeywordCount
      });
      const response = await aiProviderService.generateKeywords(prompt);
      updateDraft({
        generatedKeywords: normalizeKeywordList(response.data.keywords),
        generatedKeywordPriorities: response.data.topPriorityKeywords,
        generatedKeywordStrategySummary: response.data.strategySummary,
        optimizeSeedKeywords:
          state.draft.optimizeSeedKeywords.trim() ||
          normalizeKeywordList(response.data.keywords).join(', ')
      });
      showMessage(
        `Keywords generated with ${response.providerName} / ${response.modelName}.`,
        'success'
      );
      render();
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'Keyword generation failed.',
        'danger'
      );
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const handleOptimizeKeywords = async () => {
    state.loading = true;
    showLoading('Working...');
    try {
      const seedKeywords = getEffectiveOptimizeSeedKeywords();
      if (seedKeywords.length === 0) {
        throw new Error('Seed keywords are required for optimization.');
      }
      validateKeywordCount(state.draft.optimizeKeywordCount);
      const prompt = promptBuilderService.buildOptimizePrompt({
        keywords: seedKeywords,
        targetKeywordCount: state.draft.optimizeKeywordCount,
        variantId: state.selectedOptimizePromptId
      });
      const response = await aiProviderService.optimizeKeywords(prompt);
      updateDraft({
        optimizedPrimaryKeywords: normalizeKeywordList(response.data.primaryKeywords),
        optimizedSecondaryPhraseKeywords: normalizeKeywordList(
          response.data.secondaryPhraseKeywords
        ),
        topPriorityKeywords: response.data.topPriorityKeywords,
        removedOrAvoidedKeywords: response.data.removedOrAvoidedKeywords,
        strategySummary: response.data.strategySummary
      });
      showMessage(
        `Keywords optimized with ${response.providerName} / ${response.modelName}.`,
        'success'
      );
      render();
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'Keyword optimization failed.',
        'danger'
      );
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const buildSaveRecord = async () => {
    requireTopic();
    const activeSetting = await settingsService.getActiveSetting();
    return {
      id: state.recordId ?? '',
      assetTopic: state.draft.assetTopic,
      description: state.draft.description,
      generatedKeywords: normalizeKeywordList(state.draft.generatedKeywords),
      optimizedPrimaryKeywords: normalizeKeywordList(state.draft.optimizedPrimaryKeywords),
      optimizedSecondaryPhraseKeywords: normalizeKeywordList(
        state.draft.optimizedSecondaryPhraseKeywords
      ),
      topPriorityKeywords:
        state.draft.topPriorityKeywords.length > 0
          ? state.draft.topPriorityKeywords
          : state.draft.generatedKeywordPriorities,
      removedOrAvoidedKeywords: state.draft.removedOrAvoidedKeywords,
      strategySummary:
        state.draft.strategySummary.length > 0
          ? state.draft.strategySummary
          : state.draft.generatedKeywordStrategySummary,
      providerName: activeSetting?.providerName ?? '',
      modelName: activeSetting?.modelName ?? '',
      createdAt: '',
      updatedAt: ''
    };
  };

  const handleSave = async (saveAsNew = false) => {
    state.loading = true;
    showLoading('Working...');
    try {
      const record = await buildSaveRecord();
      const saved = await metadataService.save(record, { saveAsNew });
      state.recordId = saved.id;
      showMessage(saveAsNew ? 'Library item duplicated.' : 'Library item saved.', 'success');
      render();
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Save failed.', 'danger');
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const handleCopyText = async (text, label) => {
    if (!text.trim()) {
      showMessage(`No ${label.toLowerCase()} to copy.`, 'warning');
      return;
    }
    await navigator.clipboard.writeText(text);
    showMessage(`${label} copied.`, 'success');
  };

  const handleCopyKeywordOutput = async (keywords, label) => {
    await navigator.clipboard.writeText(stringifyCommaList(keywords));
    showMessage(`${label} copied.`, 'success');
  };

  /* ---- Render ---- */

  const render = () => {
    const { draft, segment, recordId, selectedOptimizePromptId } = state;

    const optimizedKeywords = mergeOptimizedKeywords(
      draft.optimizedPrimaryKeywords,
      draft.optimizedSecondaryPhraseKeywords
    );

    const selectedOptimizePrompt =
      optimizePromptOptions.find((o) => o.id === selectedOptimizePromptId) ??
      optimizePromptOptions[0];

    /* ----- Description segment body ----- */
    const descriptionBody = renderMetadataResultCard({
      title: 'Generate Description',
      subtitle: 'Create a commercially useful microstock description.',
      body: `
        <div class="stack-gap">
          <div class="ion-item">
            <label class="ion-label-stacked">Existing Keywords or Notes</label>
            <textarea class="ion-textarea" data-field="descriptionNotes" placeholder="existing keywords or notes about the asset">${escapeHtml(draft.descriptionNotes)}</textarea>
          </div>
          <div class="ion-item">
            <label class="ion-label-stacked">Keyword Hints</label>
            <textarea class="ion-textarea" data-field="descriptionKeywords" placeholder="keyword hints to include">${escapeHtml(draft.descriptionKeywords)}</textarea>
          </div>
          <div class="ion-item">
            <label class="ion-label-stacked">Optional Style or Context Note</label>
            <textarea class="ion-textarea" data-field="styleContextNote" placeholder="e.g. minimalist, flat vector, watercolor style">${escapeHtml(draft.styleContextNote)}</textarea>
          </div>
          <div class="custom-field" style="position: relative;">
            <label class="field-label">Description Length <span class="required">*</span></label>
            <div class="field-select" data-action="toggle-desc-length" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer;">
              <span data-field="desc-length-label">${capFirst(draft.descriptionLength)}</span>
              <span class="icon" style="width: 1.2em; height: 1.2em;">${CHEVRON_DOWN_ICON_SVG}</span>
            </div>
            <div class="flat-popover" data-popover="desc-length" style="display: none; top: 100%; left: 0;">
              ${['short', 'medium', 'long']
                .map(
                  (val) =>
                    `<div class="flat-popover-item ${draft.descriptionLength === val ? 'selected' : ''}" data-value="${val}">${capFirst(val)}</div>`
                )
                .join('')}
            </div>
          </div>
          <button type="button" class="ion-button" data-action="generate-description">
            <span class="icon"></span>
            Generate Description
          </button>
          <div class="stack-gap">
            <span class="ion-label">Generated Description</span>
            <textarea class="ion-textarea fill-outline" data-field="description" placeholder="Generated description will appear here" rows="4">${escapeHtml(draft.description)}</textarea>
            <div style="display: flex; justify-content: flex-end;">
              <button type="button" class="ion-button size-small fill-outline" data-action="copy-description" style="margin: 0;">
                <span class="icon">${COPY_ICON_SVG}</span>
                Copy
              </button>
            </div>
          </div>
        </div>
      `
    });

    /* ----- Keywords segment body ----- */
    const generatedKeywordsHtml = renderKeywordListEditor({
      label: 'Generated Keywords',
      value: draft.generatedKeywords,
      displayMode: 'comma',
      showCopy: true
    });

    const keywordsBody = renderMetadataResultCard({
      title: 'Generate Keywords',
      subtitle: 'Build an initial keyword set for microstock search.',
      body: `
        <div class="stack-gap">
          <div class="ion-item">
            <label class="ion-label-stacked">Description or Notes</label>
            <textarea class="ion-textarea" data-field="keywordNotes" placeholder="description or notes for keyword generation">${escapeHtml(draft.keywordNotes)}</textarea>
          </div>
          <div class="ion-item">
            <label class="ion-label-stacked">Target Keyword Count</label>
            <input type="number" class="ion-input" data-field="targetKeywordCount" min="10" max="50" value="${draft.targetKeywordCount}" />
          </div>
          <button type="button" class="ion-button" data-action="generate-keywords">
            <span class="icon"></span>
            Generate Keywords
          </button>
          ${generatedKeywordsHtml}
          <span class="ion-note">
            Top priority keywords and strategy are editable below and are used as save fallbacks
            when optimized output is still empty.
          </span>
          <details class="ion-accordion">
            <summary>Advanced Details</summary>
            <div class="accordion-content-padding">
              <textarea class="ion-textarea fill-outline" data-field="generatedKeywordPriorities" placeholder="keyword | reason" rows="3">${escapeHtml(stringifyReasonList(draft.generatedKeywordPriorities))}</textarea>
              <textarea class="ion-textarea fill-outline" data-field="generatedKeywordStrategySummary" placeholder="One strategy point per line" rows="3">${escapeHtml(stringifyList(draft.generatedKeywordStrategySummary))}</textarea>
            </div>
          </details>
        </div>
      `
    });

    /* ----- Optimize segment body ----- */
    const optimizeBody = renderMetadataResultCard({
      title: 'Optimize Keywords',
      subtitle: 'Refine seed keywords into a stronger marketplace set.',
      body: `
        <div class="stack-gap">
          <div class="ion-item">
            <label class="ion-label-stacked">Seed Keywords</label>
            <textarea class="ion-textarea" data-field="optimizeSeedKeywords" placeholder="Comma-separated or one keyword per line">${escapeHtml(draft.optimizeSeedKeywords)}</textarea>
          </div>
          <div class="ion-item">
            <label class="ion-label-stacked">Target Keyword Count</label>
            <input type="number" class="ion-input" data-field="optimizeKeywordCount" min="10" max="50" value="${draft.optimizeKeywordCount}" />
          </div>
          <div class="custom-field" style="position: relative;">
            <label class="field-label">Optimize Prompt Strategy <span class="required">*</span></label>
            <div class="field-input-wrapper">
              <div class="field-select" data-action="toggle-prompt-strategy" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; flex: 1;">
                <span data-field="prompt-strategy-label">${escapeHtml(selectedOptimizePrompt.label)}</span>
                <span class="icon" style="width: 1.2em; height: 1.2em;">${CHEVRON_DOWN_ICON_SVG}</span>
              </div>
              <button type="button" class="ion-button fill-clear color-medium" data-action="show-prompt-preview" aria-label="Preview selected optimize prompt" style="margin: 0;">
                <span class="icon slot-icon-only">${EYE_ICON_SVG}</span>
              </button>
            </div>
            <div class="flat-popover" data-popover="prompt-strategy" style="display: none; top: 100%; left: 0;">
              ${optimizePromptOptions
                .map(
                  (option) =>
                    `<div class="flat-popover-item ${selectedOptimizePromptId === option.id ? 'selected' : ''}" data-value="${option.id}">${escapeHtml(option.label)}</div>`
                )
                .join('')}
            </div>
          </div>
          <button type="button" class="ion-button" data-action="optimize-keywords">
            <span class="icon"></span>
            Optimize Keywords
          </button>
          <div class="stack-gap">
            <span class="ion-label">Optimized Keywords</span>
            <textarea class="ion-textarea fill-outline" data-field="optimizedKeywords" placeholder="Optimized keywords will appear here" rows="3">${escapeHtml(stringifyCommaList(optimizedKeywords))}</textarea>
            <div class="keyword-stat" style="flex-direction: row; justify-content: space-between; align-items: flex-start;">
              <div style="display: flex; flex-direction: column; gap: 4px;">
                <span class="ion-note">${optimizedKeywords.length} keywords</span>
                <span class="ion-note">Sorted by relevance from the optimization result, comma-separated output</span>
              </div>
              <button type="button" class="ion-button size-small fill-outline" data-action="copy-optimized" style="margin: 0;">
                <span class="icon">${COPY_ICON_SVG}</span>
                Copy
              </button>
            </div>
          </div>
          <details class="ion-accordion">
            <summary>Advanced Details</summary>
            <div class="accordion-content-padding">
              <textarea class="ion-textarea fill-outline" data-field="topPriorityKeywords" placeholder="keyword | reason" rows="3">${escapeHtml(stringifyReasonList(draft.topPriorityKeywords))}</textarea>
              <textarea class="ion-textarea fill-outline" data-field="removedOrAvoidedKeywords" placeholder="keyword | reason" rows="3">${escapeHtml(stringifyReasonList(draft.removedOrAvoidedKeywords))}</textarea>
              <textarea class="ion-textarea fill-outline" data-field="strategySummary" placeholder="One strategy point per line" rows="3">${escapeHtml(stringifyList(draft.strategySummary))}</textarea>
            </div>
          </details>
        </div>
      `
    });

    /* ----- Full page ----- */
    container.innerHTML = `
      <div class="ion-page">
        <div class="ion-header ion-no-border">
          <div class="ion-toolbar">
            <div class="ion-buttons slot-start">
              <button type="button" class="ion-back-button" data-href="#/home">Back</button>
            </div>
            <div class="ion-title builder-header-title">Metadata Builder</div>
          </div>
        </div>
        <div class="ion-content fullscreen builder-content">
          <div class="builder-container">
            <!-- Asset Topic -->
            <div class="section-card">
              <div class="ion-card-header" style="display: flex; flex-direction: row; justify-content: space-between; align-items: center;">
                <div class="ion-card-title">Asset Topic</div>
                <span class="icon" style="font-size: ${recordId ? '20px' : '28px'}; color: ${recordId ? 'var(--ion-color-primary)' : 'var(--ion-color-medium)'};">${recordId ? PENCIL_ICON_SVG : ADD_ICON_SVG}</span>
              </div>
              <div class="ion-card-content stack-gap">
                <div class="ion-item">
                  <input type="text" class="ion-input" data-field="assetTopic" placeholder="Floral wedding invitation template" value="${escapeHtml(draft.assetTopic)}" />
                </div>
              </div>
            </div>

            <!-- Segment tabs -->
            <div class="ion-segment" role="tablist">
              <button type="button" class="ion-segment-button ${segment === 'description' ? 'segment-checked' : ''}" data-segment="description">Description</button>
              <button type="button" class="ion-segment-button ${segment === 'keywords' ? 'segment-checked' : ''}" data-segment="keywords">Generate Keywords</button>
              <button type="button" class="ion-segment-button ${segment === 'optimize' ? 'segment-checked' : ''}" data-segment="optimize">Optimize Keywords</button>
            </div>

            ${segment === 'description' ? descriptionBody : ''}
            ${segment === 'keywords' ? keywordsBody : ''}
            ${segment === 'optimize' ? optimizeBody : ''}

            <!-- Save buttons -->
            <div class="section-card">
              <div class="ion-card-content stack-gap">
                <div class="inline-actions">
                  <button type="button" class="ion-button" data-action="save">
                    <span class="icon">${SAVE_ICON_SVG}</span>
                    ${recordId ? 'Update' : 'Save'}
                  </button>
                  ${recordId ? `
                    <button type="button" class="ion-button fill-outline" data-action="save-as-new">
                      <span class="icon">${DUPLICATE_ICON_SVG}</span>
                      Save as New
                    </button>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>

          <!-- Prompt preview modal -->
          <div class="prompt-preview-modal-overlay" data-modal="prompt-preview" style="display: none;">
            <div class="prompt-preview-modal">
              <div class="ion-header ion-no-border">
                <div class="ion-toolbar">
                  <div class="ion-title">${escapeHtml(selectedOptimizePrompt.label)}</div>
                  <div class="ion-buttons slot-end">
                    <button type="button" class="ion-button fill-clear" data-action="close-prompt-preview">
                      <span class="icon">${CLOSE_ICON_SVG}</span>
                    </button>
                  </div>
                </div>
              </div>
              <div class="ion-content ion-padding">
                <div class="prompt-preview-container">
                  <div class="prompt-preview-label">Rendered Prompt</div>
                  <div class="prompt-preview-content" data-field="prompt-preview-content"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  };

  /* ---- Event binding ---- */

  const bindEvents = () => {
    /* Navigation */
    container.querySelectorAll('[data-href]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        window.location.hash = e.currentTarget.dataset.href;
      });
    });

    /* Segment switching */
    container.querySelectorAll('[data-segment]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.segment = btn.dataset.segment;
        localStorage.setItem(STORAGE_KEYS.segment, state.segment);
        render();
      });
    });

    /* ----- Text inputs (update state, no re-render) ----- */
    const bindInput = (selector, onUpdate) => {
      const el = container.querySelector(selector);
      if (!el) return;
      el.addEventListener('input', (e) => {
        onUpdate(e.target.value);
      });
    };

    const bindNumberInput = (selector, onUpdate, storageKey) => {
      const el = container.querySelector(selector);
      if (!el) return;
      el.addEventListener('input', (e) => {
        const val = Number(e.target.value || 40);
        onUpdate(val);
        if (storageKey) localStorage.setItem(storageKey, String(val));
      });
    };

    const bindTextarea = (selector, onUpdate) => {
      const el = container.querySelector(selector);
      if (!el) return;
      autoGrow(el);
      el.addEventListener('input', (e) => {
        onUpdate(e.target.value);
        autoGrow(el);
      });
    };

    const bindTextareaWithContent = (selector, onUpdate) => {
      const el = container.querySelector(selector);
      if (!el) return;
      el.addEventListener('input', (e) => {
        onUpdate(e.target.value);
      });
    };

    bindInput('[data-field="assetTopic"]', (val) => { state.draft.assetTopic = val; });
    bindTextarea('[data-field="descriptionNotes"]', (val) => { state.draft.descriptionNotes = val; });
    bindTextarea('[data-field="descriptionKeywords"]', (val) => { state.draft.descriptionKeywords = val; });
    bindTextarea('[data-field="styleContextNote"]', (val) => { state.draft.styleContextNote = val; });
    bindTextarea('[data-field="description"]', (val) => { state.draft.description = val; });
    bindTextarea('[data-field="keywordNotes"]', (val) => { state.draft.keywordNotes = val; });
    bindNumberInput('[data-field="targetKeywordCount"]', (val) => { state.draft.targetKeywordCount = val; }, STORAGE_KEYS.keywordCount);
    bindTextarea('[data-field="optimizeSeedKeywords"]', (val) => { state.draft.optimizeSeedKeywords = val; });
    bindNumberInput('[data-field="optimizeKeywordCount"]', (val) => { state.draft.optimizeKeywordCount = val; }, STORAGE_KEYS.optimizeCount);
    bindTextarea('[data-field="optimizedKeywords"]', (val) => {
      const nextKeywords = normalizeKeywordList(val);
      state.draft.optimizedPrimaryKeywords = nextKeywords;
      state.draft.optimizedSecondaryPhraseKeywords = [];
    });

    /* Accordion textarea content (no autoGrow to avoid layout shift inside details) */
    bindTextareaWithContent('[data-field="generatedKeywordPriorities"]', (val) => {
      state.draft.generatedKeywordPriorities = parseReasonList(val);
    });
    bindTextareaWithContent('[data-field="generatedKeywordStrategySummary"]', (val) => {
      state.draft.generatedKeywordStrategySummary = splitKeywords(val);
    });
    bindTextareaWithContent('[data-field="topPriorityKeywords"]', (val) => {
      state.draft.topPriorityKeywords = parseReasonList(val);
    });
    bindTextareaWithContent('[data-field="removedOrAvoidedKeywords"]', (val) => {
      state.draft.removedOrAvoidedKeywords = parseReasonList(val);
    });
    bindTextareaWithContent('[data-field="strategySummary"]', (val) => {
      state.draft.strategySummary = splitKeywords(val);
    });

    /* ----- KeywordListEditor binding ----- */
    const editorContainer = container.querySelector('.keyword-list-editor');
    if (editorContainer) {
      bindKeywordListEditor(
        editorContainer,
        (keywords) => {
          state.draft.generatedKeywords = keywords;
        },
        () => handleCopyKeywordOutput(state.draft.generatedKeywords, 'Generated keywords')
      );
    }

    /* Close popovers helper */
    const closeAllPopovers = () => {
      container.querySelectorAll('[data-popover]').forEach((p) => {
        p.style.display = 'none';
      });
    };

    /* ----- Dropdown: Description Length ----- */
    const descLengthTrigger = container.querySelector('[data-action="toggle-desc-length"]');
    const descLengthPopover = container.querySelector('[data-popover="desc-length"]');
    if (descLengthTrigger && descLengthPopover) {
      descLengthTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllPopovers();
        descLengthPopover.style.display = 'block';
      });
      descLengthPopover.querySelectorAll('.flat-popover-item').forEach((item) => {
        item.addEventListener('click', () => {
          state.draft.descriptionLength = item.dataset.value;
          const label = container.querySelector('[data-field="desc-length-label"]');
          if (label) label.textContent = capFirst(item.dataset.value);
          descLengthPopover.style.display = 'none';
        });
      });
    }

    /* ----- Dropdown: Prompt Strategy ----- */
    const promptStrategyTrigger = container.querySelector('[data-action="toggle-prompt-strategy"]');
    const promptStrategyPopover = container.querySelector('[data-popover="prompt-strategy"]');
    if (promptStrategyTrigger && promptStrategyPopover) {
      promptStrategyTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAllPopovers();
        promptStrategyPopover.style.display = 'block';
      });
      promptStrategyPopover.querySelectorAll('.flat-popover-item').forEach((item) => {
        item.addEventListener('click', () => {
          state.selectedOptimizePromptId = item.dataset.value;
          localStorage.setItem(STORAGE_KEYS.optimizePromptVariant, item.dataset.value);
          const label = container.querySelector('[data-field="prompt-strategy-label"]');
          if (label) label.textContent = item.textContent;
          promptStrategyPopover.style.display = 'none';
        });
      });
    }

    /* Close popovers on outside click */
    document.addEventListener('click', (e) => {
      const popoverEls = container.querySelectorAll('[data-popover]');
      let clickedInsidePopover = false;
      popoverEls.forEach((p) => {
        if (p.contains(e.target)) clickedInsidePopover = true;
      });
      const clickedTrigger =
        e.target.closest('[data-action="toggle-desc-length"]') ||
        e.target.closest('[data-action="toggle-prompt-strategy"]');
      if (!clickedInsidePopover && !clickedTrigger) {
        closeAllPopovers();
      }
    });

    /* ----- Prompt Preview Modal ----- */
    const modalOverlay = container.querySelector('[data-modal="prompt-preview"]');
    const showPreviewBtn = container.querySelector('[data-action="show-prompt-preview"]');
    const closePreviewBtn = container.querySelector('[data-action="close-prompt-preview"]');

    if (showPreviewBtn && modalOverlay) {
      showPreviewBtn.addEventListener('click', () => {
        const seedKeywords = getEffectiveOptimizeSeedKeywords();
        const promptContent = promptBuilderService.buildOptimizePrompt({
          keywords: seedKeywords,
          targetKeywordCount: state.draft.optimizeKeywordCount,
          variantId: state.selectedOptimizePromptId
        });
        const contentEl = modalOverlay.querySelector('[data-field="prompt-preview-content"]');
        if (contentEl) contentEl.textContent = promptContent;
        modalOverlay.style.display = 'flex';
      });
    }

    if (closePreviewBtn && modalOverlay) {
      closePreviewBtn.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
      });
    }

    if (modalOverlay) {
      modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
          modalOverlay.style.display = 'none';
        }
      });
    }

    /* ----- Action buttons ----- */
    container.querySelector('[data-action="generate-description"]')?.addEventListener('click', () => {
      void handleGenerateDescription();
    });
    container.querySelector('[data-action="generate-keywords"]')?.addEventListener('click', () => {
      void handleGenerateKeywords();
    });
    container.querySelector('[data-action="optimize-keywords"]')?.addEventListener('click', () => {
      void handleOptimizeKeywords();
    });
    container.querySelector('[data-action="save"]')?.addEventListener('click', () => {
      void handleSave(false);
    });
    container.querySelector('[data-action="save-as-new"]')?.addEventListener('click', () => {
      void handleSave(true);
    });
    container.querySelector('[data-action="copy-description"]')?.addEventListener('click', () => {
      void handleCopyText(state.draft.description, 'Description');
    });
    container.querySelector('[data-action="copy-optimized"]')?.addEventListener('click', () => {
      const optimizedKeywords = mergeOptimizedKeywords(
        state.draft.optimizedPrimaryKeywords,
        state.draft.optimizedSecondaryPhraseKeywords
      );
      void handleCopyKeywordOutput(optimizedKeywords, 'Optimized keywords');
    });
  };

  /* ---- Boot ---- */
  void loadRecord();
};

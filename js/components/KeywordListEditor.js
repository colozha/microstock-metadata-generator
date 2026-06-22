/**
 * KeywordListEditor.js — Template + event binding (replaces KeywordListEditor.tsx).
 */
import {
  countDuplicateKeywords,
  normalizeKeywordList,
  stringifyKeywordList
} from '../utils/keywordUtils.js';
import { autoGrow, escapeHtml } from '../utils/uiHelpers.js';

/**
 * @param {object} options
 * @param {string} options.label
 * @param {string[]} options.value
 * @param {string} [options.helperText]
 * @param {'multiline'|'comma'} [options.displayMode]
 * @param {boolean} [options.showCopy]
 * @returns {string} HTML string
 */
export const renderKeywordListEditor = ({
  label,
  value,
  helperText = 'Unique keywords only',
  displayMode = 'multiline',
  showCopy = false
}) => {
  const textValue =
    displayMode === 'comma' ? value.join(', ') : stringifyKeywordList(value);
  const duplicates = countDuplicateKeywords(textValue);

  return `
    <div class="stack-gap keyword-list-editor">
      <span class="ion-label">${label}</span>
      <textarea
        class="ion-textarea fill-outline keyword-list-textarea"
        placeholder="Enter one keyword per line or comma-separated keywords"
      >${escapeHtml(textValue)}</textarea>
      <div class="keyword-stat" style="flex-direction: row; justify-content: space-between; align-items: flex-start;">
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <span class="ion-note">${value.length} keywords</span>
          <span class="ion-note ${duplicates > 0 ? 'color-warning' : 'color-medium'}">
            ${duplicates > 0 ? `${duplicates} duplicates removed on save` : helperText}
          </span>
        </div>
        ${showCopy ? `
          <button type="button" class="ion-button size-small fill-outline" data-action="copy-keywords" style="margin: 0;">
            <span class="icon"></span>
            Copy
          </button>
        ` : ''}
      </div>
    </div>
  `;
};

const COPY_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M336 64h-160c-26.5 0-48 21.5-48 48v16h-48c-26.5 0-48 21.5-48 48v240c0 26.5 21.5 48 48 48h208c26.5 0 48-21.5 48-48v-16h48c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48h-48V64zM176 112h160v48H176v-48zm240 240c0 8.8-7.2 16-16 16H176V176h224c8.8 0 16 7.2 16 16v160z"/></svg>';

/**
 * Wire up events for a rendered editor instance.
 * @param {HTMLElement} root
 * @param {(keywords: string[]) => void} onChange
 * @param {() => void} [onCopy]
 */
export const bindKeywordListEditor = (root, onChange, onCopy) => {
  const textarea = root.querySelector('.keyword-list-textarea');
  if (textarea) {
    textarea.addEventListener('input', (event) => {
      onChange(normalizeKeywordList(event.target.value));
      autoGrow(textarea);
    });
  }

  const copyBtn = root.querySelector('[data-action="copy-keywords"]');
  if (copyBtn && onCopy) {
    copyBtn.addEventListener('click', onCopy);
  }
};

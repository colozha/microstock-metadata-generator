/**
 * LibraryItem.js — Template (replaces LibraryItem.tsx).
 */
import { formatDateTime } from '../utils/dateUtils.js';
import { escapeHtml } from '../utils/uiHelpers.js';

const EDIT_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M384 224l-96-96 160-160 96 96-160 160zm-32 32L64 544 0 480 288 192l64 64z"/></svg>';
const COPY_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M336 64h-160c-26.5 0-48 21.5-48 48v16h-48c-26.5 0-48 21.5-48 48v240c0 26.5 21.5 48 48 48h208c26.5 0 48-21.5 48-48v-16h48c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48h-48V64zM176 112h160v48H176v-48zm240 240c0 8.8-7.2 16-16 16H176V176h224c8.8 0 16 7.2 16 16v160z"/></svg>';
const TRASH_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M448 160h-96v-32c0-17.6-14.4-32-32-32H192c-17.6 0-32 14.4-32 32v32H64v32h32v288c0 17.6 14.4 32 32 32h256c17.6 0 32-14.4 32-32V192h32v-32zm-224-32h96v32h-96v-32zm160 352H128V192h256v288z"/></svg>';

/**
 * @param {import('../types/metadataTypes.js').MetadataRecord} record
 * @returns {string} HTML string
 */
export const renderLibraryItem = (record) => {
  const keywordCount =
    record.optimizedPrimaryKeywords.length +
      record.optimizedSecondaryPhraseKeywords.length || record.generatedKeywords.length;

  return `
    <div class="section-card library-item" data-record-id="${escapeHtml(record.id)}">
      <div class="ion-card-header library-item-header">
        <div class="library-item-title-row">
          <div class="library-item-title-block">
            <div class="ion-card-title">${escapeHtml(record.assetTopic)}</div>
            <div class="ion-card-subtitle">
              ${keywordCount} keywords • Updated ${formatDateTime(record.updatedAt)}
            </div>
          </div>
          <div class="library-item-actions">
            <button type="button" class="ion-button fill-clear size-small" data-action="edit" title="Edit">
              <span class="icon slot-icon-only">${EDIT_ICON_SVG}</span>
            </button>
            <button type="button" class="ion-button fill-clear color-danger size-small" data-action="delete" title="Delete">
              <span class="icon slot-icon-only">${TRASH_ICON_SVG}</span>
            </button>
          </div>
        </div>
      </div>
      <div class="ion-card-content stack-gap">
        <div class="library-preview">${escapeHtml(record.description || 'No description saved yet.')}</div>
        <div class="inline-actions">
          <button type="button" class="ion-button size-small fill-outline" data-action="copy-description">
            Copy Description
          </button>
          <button type="button" class="ion-button size-small fill-outline" data-action="copy-keywords">
            Copy Keywords
          </button>
        </div>
      </div>
    </div>
  `;
};

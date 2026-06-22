/**
 * LibraryPage.js — Mount function (replaces LibraryPage.tsx).
 */
import { renderLibraryItem } from '../components/LibraryItem.js';
import { metadataService } from '../services/metadataService.js';
import {
  showConfirmAlert,
  showToast
} from '../utils/uiHelpers.js';

export const mount = (container) => {
  const state = {
    records: []
  };

  const render = () => {
    const { records } = state;

    container.innerHTML = `
      <div class="ion-page">
        <div class="ion-header ion-no-border">
          <div class="ion-toolbar">
            <div class="ion-buttons slot-start">
              <button type="button" class="ion-back-button" data-href="#/home">Back</button>
            </div>
            <div class="ion-title library-header-title">Library</div>
          </div>
        </div>
        <div class="ion-content fullscreen library-content">
          <div class="library-container">
            <div class="section-card">
              <div class="ion-card-header library-section-header">
                <div class="library-section-title-row">
                  <div class="ion-card-title">Saved Metadata</div>
                </div>
              </div>
            </div>

            <div class="library-list">
              ${records.length === 0
                ? `<div class="section-card"><div class="ion-card-content">No saved metadata yet. Save a record from Metadata Builder.</div></div>`
                : records.map(renderLibraryItem).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  };

  const bindEvents = () => {
    container.querySelectorAll('[data-href]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        window.location.hash = e.currentTarget.dataset.href;
      });
    });

    container.querySelectorAll('.library-item').forEach((item) => {
      const recordId = item.dataset.recordId;
      const record = state.records.find((r) => r.id === recordId);
      if (!record) return;

      item.querySelector('[data-action="edit"]').addEventListener('click', () => {
        window.location.hash = `#/builder/${record.id}`;
      });

      item.querySelector('[data-action="delete"]').addEventListener('click', () => {
        void confirmDelete(record);
      });

      item.querySelector('[data-action="copy-description"]').addEventListener('click', () => {
        void copyText(record.description, 'Description copied to clipboard.');
      });

      item.querySelector('[data-action="copy-keywords"]').addEventListener('click', () => {
        void copyText(buildKeywordCopyText(record), 'Keywords copied to clipboard.');
      });
    });
  };

  const showMessage = (message, color = 'primary') => {
    showToast(message, color, 2500);
  };

  const loadRecords = async () => {
    state.records = await metadataService.list();
    render();
  };

  const copyText = async (value, successMessage) => {
    await navigator.clipboard.writeText(value);
    showMessage(successMessage, 'success');
  };

  const buildKeywordCopyText = (record) => {
    const optimizedKeywords = [
      ...record.optimizedPrimaryKeywords,
      ...record.optimizedSecondaryPhraseKeywords
    ];

    return (optimizedKeywords.length > 0 ? optimizedKeywords : record.generatedKeywords).join(', ');
  };

  const confirmDelete = async (record) => {
    const role = await showConfirmAlert(
      'Delete library item?',
      `Delete "${record.assetTopic}" from the local library?`,
      [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive' }
      ]
    );

    if (role === 'destructive') {
      await metadataService.remove(record.id);
      await loadRecords();
      showMessage('Library item deleted.', 'success');
    }
  };

  void loadRecords();
};

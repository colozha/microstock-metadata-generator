/**
 * ProviderForm.js — Pure template function (replaces ProviderForm.tsx).
 * Renders provider setting inputs. Event wiring handled by caller.
 */
import { escapeHtml } from '../utils/uiHelpers.js';

export const renderProviderForm = ({ setting, showApiKey }) => {
  const keyType = showApiKey ? 'text' : 'password';
  const keyToggleText = showApiKey ? 'Hide' : 'Show';

  return `
    <div class="stack-gap provider-form">
      <div class="ion-item">
        <label class="ion-label-stacked">Endpoint URL</label>
        <input
          type="text"
          class="ion-input"
          data-field="endpointUrl"
          value="${escapeHtml(setting.endpointUrl)}"
          placeholder="https://..."
        />
      </div>
      <div class="ion-item api-key-wrapper">
        <label class="ion-label-stacked">API Key</label>
        <input
          type="${keyType}"
          class="ion-input"
          data-field="apiKey"
          value="${escapeHtml(setting.apiKey)}"
          placeholder="Enter API key"
        />
        <button type="button" class="ion-button fill-clear size-small toggle-key-btn" data-action="toggle-api-key">
          ${keyToggleText}
        </button>
      </div>
      <div class="ion-item">
        <label class="ion-label-stacked">Model Name</label>
        <input
          type="text"
          class="ion-input"
          data-field="modelName"
          value="${escapeHtml(setting.modelName)}"
          placeholder="Model name"
        />
      </div>
    </div>
  `;
};

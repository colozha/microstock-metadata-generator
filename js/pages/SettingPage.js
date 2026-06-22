/**
 * SettingPage.js — Mount function (replaces SettingPage.tsx).
 */
import { renderProviderForm } from '../components/ProviderForm.js';
import { aiProviderService } from '../services/aiProviderService.js';
import { settingsService } from '../services/settingsService.js';
import { providerNames } from '../types/aiProviderTypes.js';
import { showLoading, hideLoading, showToast } from '../utils/uiHelpers.js';

const SAVE_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M380 128H132v-32h248v32zm-120 0v104h104v32H260v104h-32V264H124v-32h104V128h32z"/></svg>';
const WIFI_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M432 364L288.9 214.1V96h-65.8v118.1L80 364v52h352v-52zm-32 20H112v-8l133.1-134V128h21.8v114L400 376v8z"/></svg>';

export const mount = (container) => {
  const state = {
    settings: [],
    selectedProvider: 'GPT',
    showApiKey: false,
    loading: false
  };

  const render = () => {
    const { selectedProvider, showApiKey } = state;
    const activeSetting =
      state.settings.find((setting) => setting.providerName === selectedProvider) ?? null;

    container.innerHTML = `
      <div class="ion-page">
        <div class="ion-header ion-no-border">
          <div class="ion-toolbar">
            <div class="ion-buttons slot-start">
              <button type="button" class="ion-back-button" data-href="#/home">Back</button>
            </div>
            <div class="ion-title setting-header-title">Setting</div>
          </div>
        </div>
        <div class="ion-content fullscreen setting-content">
          <div class="setting-container">
            <div class="section-card">
              <div class="ion-card-header">
                <div class="ion-card-title">AI Provider Configuration</div>
              </div>
              <div class="ion-card-content stack-gap">
                <div class="ion-select">
                  <label class="ion-label-stacked">Provider</label>
                  <select class="ion-select-native" data-field="selectedProvider">
                    ${providerNames
                      .map(
                        (provider) =>
                          `<option value="${provider}" ${provider === selectedProvider ? 'selected' : ''}>${provider}</option>`
                      )
                      .join('')}
                  </select>
                </div>

                ${activeSetting ? renderProviderForm({ setting: activeSetting, showApiKey }) : ''}

                <p class="small-note">
                  Saving a provider marks it as the active provider. API keys are stored locally in
                  the app database and are never hardcoded.
                </p>
                <p class="small-note">
                  Your API keys stay on your device &mdash; they are saved in your browser&rsquo;s
                  local storage and are never sent to any server other than the AI provider you
                  choose. No data leaves your machine without your knowledge.
                </p>

                <div class="inline-actions">
                  <button type="button" class="ion-button" data-action="save">
                    Save Setting
                  </button>
                  <button type="button" class="ion-button fill-outline" data-action="test">
                    Test Connection
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  };

  const updateSelectedSetting = (patch) => {
    state.settings = state.settings.map((setting) =>
      setting.providerName === state.selectedProvider
        ? { ...setting, ...patch }
        : setting
    );
  };

  const bindEvents = () => {
    container.querySelectorAll('[data-href]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        window.location.hash = e.currentTarget.dataset.href;
      });
    });

    const providerSelect = container.querySelector('[data-field="selectedProvider"]');
    if (providerSelect) {
      providerSelect.addEventListener('change', (e) => {
        state.selectedProvider = e.target.value;
        render();
      });
    }

    container.querySelectorAll('[data-field]').forEach((input) => {
      if (input.tagName !== 'INPUT') return;
      input.addEventListener('input', (e) => {
        const field = e.target.dataset.field;
        updateSelectedSetting({ [field]: e.target.value });
      });
    });

    const toggleBtn = container.querySelector('[data-action="toggle-api-key"]');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        state.showApiKey = !state.showApiKey;
        render();
      });
    }

    container.querySelector('[data-action="save"]').addEventListener('click', handleSave);
    container.querySelector('[data-action="test"]').addEventListener('click', handleTest);
  };

  const showMessage = (message, color = 'primary') => {
    showToast(message, color, 2500);
  };

  const handleSave = async () => {
    const activeSetting =
      state.settings.find((setting) => setting.providerName === state.selectedProvider) ?? null;
    if (!activeSetting) return;

    state.loading = true;
    showLoading('Working...');
    try {
      await settingsService.saveProviderSetting({
        providerName: state.selectedProvider,
        endpointUrl: activeSetting.endpointUrl,
        apiKey: activeSetting.apiKey,
        modelName: activeSetting.modelName
      });
      await loadSettings();
      showMessage(`${state.selectedProvider} settings saved and activated.`, 'success');
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'Failed to save provider settings.',
        'danger'
      );
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const handleTest = async () => {
    const activeSetting =
      state.settings.find((setting) => setting.providerName === state.selectedProvider) ?? null;
    if (!activeSetting) return;

    state.loading = true;
    showLoading('Working...');
    try {
      await aiProviderService.testConnection(activeSetting);
      showMessage(`${state.selectedProvider} connection test passed.`, 'success');
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'Connection test failed.',
        'danger'
      );
    } finally {
      state.loading = false;
      hideLoading();
    }
  };

  const loadSettings = async () => {
    const allSettings = await settingsService.getAllSettings();
    state.settings = allSettings;
    state.selectedProvider =
      allSettings.find((item) => item.isActive)?.providerName ?? 'GPT';
    render();
  };

  void loadSettings();
};

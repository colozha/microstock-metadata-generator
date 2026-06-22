(() => {
  // js/types/aiProviderTypes.js
  var providerNames = [
    "GPT",
    "Gemini",
    "Claude",
    "Groq",
    "DeepSeek",
    "Ollama",
    "Databytes",
    "Custom"
  ];

  // js/utils/dateUtils.js
  var createTimestamp = () => (/* @__PURE__ */ new Date()).toISOString();
  var formatDateTime = (value) => new Intl.DateTimeFormat(void 0, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));

  // js/services/sqliteService.js
  var STORAGE_KEYS = {
    settings: "metadata-builder-settings",
    library: "metadata-builder-library"
  };
  var SQLiteService = class {
    constructor() {
      this.initialized = false;
    }
    async initialize() {
      if (this.initialized) {
        return;
      }
      this.ensureWebStorage();
      this.initialized = true;
    }
    ensureWebStorage() {
      if (!localStorage.getItem(STORAGE_KEYS.settings)) {
        localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify([]));
      }
      if (!localStorage.getItem(STORAGE_KEYS.library)) {
        localStorage.setItem(STORAGE_KEYS.library, JSON.stringify([]));
      }
    }
    async getAiSettingRows() {
      await this.initialize();
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) ?? "[]");
    }
    async replaceAiSettingRows(rows) {
      await this.initialize();
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(rows));
    }
    async getMetadataRows() {
      await this.initialize();
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.library) ?? "[]");
    }
    async replaceMetadataRows(rows) {
      await this.initialize();
      localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(rows));
    }
  };
  var sqliteService = new SQLiteService();

  // js/services/settingsService.js
  var DEFAULT_PROVIDER_CONFIG = {
    GPT: {
      endpointUrl: "https://api.openai.com/v1/chat/completions",
      modelName: "gpt-5.5"
    },
    Gemini: {
      endpointUrl: "https://generativelanguage.googleapis.com/v1beta/models",
      modelName: "gemini-2.5-flash"
    },
    Claude: {
      endpointUrl: "https://api.anthropic.com/v1/messages",
      modelName: "claude-sonnet-4.5"
    },
    Groq: {
      endpointUrl: "https://api.groq.com/openai/v1/chat/completions",
      modelName: "llama-3.3-70b-versatile"
    },
    DeepSeek: {
      endpointUrl: "https://api.deepseek.com/chat/completions",
      modelName: "deepseek-chat"
    },
    Ollama: {
      endpointUrl: "http://localhost:11434/api/chat",
      modelName: "llama3.1"
    },
    Databytes: {
      endpointUrl: "https://ai.databyte.co.id/v1/chat/completions",
      modelName: "databyte-m1"
    },
    Custom: {
      endpointUrl: "",
      modelName: ""
    }
  };
  var createDefaultSetting = (providerName, overrides) => {
    const timestamp = createTimestamp();
    return {
      id: overrides?.id ?? providerName.toLowerCase(),
      providerName,
      endpointUrl: overrides?.endpointUrl ?? DEFAULT_PROVIDER_CONFIG[providerName].endpointUrl,
      apiKey: overrides?.apiKey ?? "",
      modelName: overrides?.modelName ?? DEFAULT_PROVIDER_CONFIG[providerName].modelName,
      isActive: overrides?.isActive ?? providerName === "GPT",
      createdAt: overrides?.createdAt ?? timestamp,
      updatedAt: overrides?.updatedAt ?? timestamp
    };
  };
  var SettingsService = class {
    async bootstrapDefaults() {
      const existing = await sqliteService.getAiSettingRows();
      const byProvider = new Map(existing.map((setting) => [setting.providerName, setting]));
      const merged = providerNames.map(
        (providerName) => createDefaultSetting(providerName, byProvider.get(providerName))
      );
      const activeSettings = merged.filter((setting) => setting.isActive);
      const normalized = merged.map((setting) => ({
        ...setting,
        isActive: activeSettings.length === 0 ? setting.providerName === "GPT" : activeSettings[0] === setting
      }));
      await sqliteService.replaceAiSettingRows(normalized);
    }
    async getAllSettings() {
      await this.bootstrapDefaults();
      return sqliteService.getAiSettingRows();
    }
    async getActiveSetting() {
      const settings = await this.getAllSettings();
      return settings.find((setting) => setting.isActive) ?? null;
    }
    async saveProviderSetting(input) {
      const settings = await this.getAllSettings();
      const timestamp = createTimestamp();
      const updated = settings.map(
        (setting) => setting.providerName === input.providerName ? {
          ...setting,
          endpointUrl: input.endpointUrl.trim(),
          apiKey: input.apiKey.trim(),
          modelName: input.modelName.trim(),
          isActive: true,
          updatedAt: timestamp
        } : {
          ...setting,
          isActive: false,
          updatedAt: timestamp
        }
      );
      await sqliteService.replaceAiSettingRows(updated);
      return updated.find((setting) => setting.providerName === input.providerName) ?? null;
    }
    async getProviderSetting(providerName) {
      const settings = await this.getAllSettings();
      return settings.find((setting) => setting.providerName === providerName) ?? null;
    }
    getDefaultConfig(providerName) {
      return DEFAULT_PROVIDER_CONFIG[providerName];
    }
  };
  var settingsService = new SettingsService();

  // js/utils/uiHelpers.js
  var showToast = (message, color = "primary", duration = 2500) => {
    let container2 = document.querySelector(".ion-toast-container");
    if (!container2) {
      container2 = document.createElement("div");
      container2.className = "ion-toast-container";
      document.body.appendChild(container2);
    }
    const toast = document.createElement("div");
    toast.className = `ion-toast color-${color}`;
    toast.textContent = message;
    container2.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = "opacity 0.3s ease, transform 0.3s ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  };
  var showLoading = (message = "Working...") => {
    hideLoading();
    const overlay = document.createElement("div");
    overlay.className = "ion-loading-overlay";
    overlay.id = "ion-loading-overlay";
    overlay.innerHTML = `
    <div class="ion-loading-box">
      <div class="ion-loading-spinner"></div>
      <div class="ion-loading-message">${escapeHtml(message)}</div>
    </div>
  `;
    document.body.appendChild(overlay);
  };
  var hideLoading = () => {
    const existing = document.getElementById("ion-loading-overlay");
    if (existing) {
      existing.remove();
    }
  };
  var showConfirmAlert = (header, message, buttons) => {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "ion-alert-overlay";
      const buttonsHtml = (buttons ?? [
        { text: "Cancel", role: "cancel" },
        { text: "OK", role: "confirm" }
      ]).map((btn, index) => {
        const roleClass = btn.role === "destructive" ? "role-destructive" : "";
        return `<button type="button" class="ion-alert-button ${roleClass}" data-index="${index}">${escapeHtml(btn.text)}</button>`;
      }).join("");
      overlay.innerHTML = `
      <div class="ion-alert-box">
        ${header ? `<div class="ion-alert-header">${escapeHtml(header)}</div>` : ""}
        <div class="ion-alert-message">${escapeHtml(message ?? "")}</div>
        <div class="ion-alert-buttons">${buttonsHtml}</div>
      </div>
    `;
      document.body.appendChild(overlay);
      const close = (result) => {
        overlay.remove();
        resolve(result);
      };
      const btnElements = overlay.querySelectorAll(".ion-alert-button");
      const btnList = buttons ?? [
        { text: "Cancel", role: "cancel" },
        { text: "OK", role: "confirm" }
      ];
      btnElements.forEach((btnEl) => {
        btnEl.addEventListener("click", () => {
          const index = Number(btnEl.dataset.index);
          const clicked = btnList[index];
          close(clicked?.role ?? "cancel");
        });
      });
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          close("cancel");
        }
      });
    });
  };
  var escapeHtml = (text) => {
    if (text == null) return "";
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  };
  var autoGrow = (textarea) => {
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  };

  // js/pages/HomePage.js
  var MOON_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M264 480A232 232 0 0132 248c0-94 54-178.28 137.61-214.67a16 16 0 0121.06 21.06C181.07 76.43 176 104.66 176 136c0 110.28 89.72 200 200 200 31.34 0 59.57-5.07 81.61-14.67a16 16 0 0121.06 21.06C442.28 426 358 480 264 480z"/></svg>';
  var SUN_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><circle cx="256" cy="256" r="96"/><path d="M256 48v32m0 352v32M48 256h32m352 0h32M108.9 108.9l22.6 22.6m272.8 272.8l22.6 22.6M403.1 108.9l-22.6 22.6M107.7 404.3l-22.6 22.6" stroke="currentColor" stroke-width="32" stroke-linecap="round" fill="none"/></svg>';
  var SETTINGS_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M487.4 315.7l-42.6-24.6c4.3-23.2 4.3-47 0-70.2l42.6-24.6c4.9-2.8 7.1-8.6 5.5-14-11.1-35.6-30-67.8-54.7-94.6-3.8-4.1-10-5.1-14.8-2.3L380.8 110c-17.9-15.4-38.5-27.3-60.8-35.1V25.8c0-5.6-3.9-10.5-9.4-11.7-36.7-8.2-74.3-7.8-109.2 0-5.5 1.2-9.4 6.1-9.4 11.7V75c-22.3 7.8-42.9 19.7-60.8 35.1L88.7 85.1c-4.9-2.8-11-1.8-14.8 2.3-24.7 26.8-43.6 59-54.7 94.6-1.6 5.4.6 11.2 5.5 14l42.6 24.6c-4.3 23.2-4.3 47 0 70.2l-42.6 24.6c-4.9 2.8-7.1 8.6-5.5 14 11.1 35.6 30 67.8 54.7 94.6 3.8 4.1 10 5.1 14.8 2.3l42.6-24.6c17.9 15.4 38.5 27.3 60.8 35.1v49.2c0 5.6 3.9 10.5 9.4 11.7 36.7 8.2 74.3 7.8 109.2 0 5.5-1.2 9.4-6.1 9.4-11.7v-49.2c22.3-7.8 42.9-19.7 60.8-35.1l42.6 24.6c4.9 2.8 11 1.8 14.8-2.3 24.7-26.8 43.6-59 54.7-94.6 1.6-5.4-.6-11.2-5.5-14zM256 336c-44.1 0-80-35.9-80-80s35.9-80 80-80 80 35.9 80 80-35.9 80-80 80z"/></svg>';
  var mount = (container2) => {
    container2.innerHTML = `
    <div class="ion-page">
      <div class="ion-content fullscreen home-content">
        <div class="home-theme-toggle">
          <button type="button" class="ion-button fill-clear color-medium" data-action="toggle-theme">
            <span class="icon theme-icon-wrapper" style="font-size: 24px;"></span>
          </button>
        </div>
        <div class="home-container">
          <div class="hero-section">
            <h1 class="hero-title">Metadata<br />Builder</h1>
            <p class="hero-subtitle">
              Generate, optimize, save, and manage microstock metadata locally on your device with a provider-driven AI workflow.
            </p>
          </div>

          <div class="action-buttons">
            <button type="button" class="ion-button action-btn expand-block size-large" data-href="#/builder">
              <span class="icon"></span>
              Open Builder
            </button>
            <button type="button" class="ion-button action-btn expand-block fill-outline size-large" data-href="#/library">
              <span class="icon"></span>
              Open Library
            </button>
            <button type="button" class="ion-button action-btn expand-block fill-clear color-medium size-large" data-href="#/settings">
              <span class="icon">${SETTINGS_ICON_SVG}</span>
              Settings
            </button>
          </div>

          <div class="features-section">
            <div class="ion-text color-medium">
              <h3 class="features-title">What can you do with this app?</h3>
            </div>
            <ul class="features-list">
              <li>Use various AI providers to generate metadata for your assets.</li>
              <li>Generate descriptions, keywords, and optimize keywords.</li>
              <li>Save, edit, search, and export metadata in JSON format.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;
    const updateThemeIcon = () => {
      const isDark = document.body.classList.contains("dark");
      const wrapper = container2.querySelector(".theme-icon-wrapper");
      if (wrapper) {
        wrapper.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
      }
    };
    updateThemeIcon();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        container2.querySelectorAll(".hero-section, .action-buttons, .features-section").forEach((el) => {
          el.classList.add("animate-in");
        });
      });
    });
    container2.querySelector('[data-action="toggle-theme"]').addEventListener("click", () => {
      const nextDark = !document.body.classList.contains("dark");
      document.body.classList.toggle("dark", nextDark);
      localStorage.setItem("dark-theme", nextDark.toString());
      updateThemeIcon();
    });
    container2.querySelectorAll("[data-href]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        window.location.hash = e.currentTarget.dataset.href;
      });
    });
  };

  // js/components/ProviderForm.js
  var renderProviderForm = ({ setting, showApiKey }) => {
    const keyType = showApiKey ? "text" : "password";
    const keyToggleText = showApiKey ? "Hide" : "Show";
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

  // js/utils/jsonParser.js
  var extractJsonString = (value) => {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return trimmed;
    }
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return trimmed.slice(firstBrace, lastBrace + 1);
    }
    throw new Error("The AI response did not contain valid JSON.");
  };
  var parseJsonResponse = (value) => {
    try {
      return JSON.parse(extractJsonString(value));
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "Unable to parse JSON response."
      );
    }
  };

  // js/services/aiProviderService.js
  var isLocalOllama = (setting) => setting.providerName === "Ollama" && /localhost|127\.0\.0\.1/i.test(setting.endpointUrl.trim());
  var sanitizeProviderError = (error) => {
    const fallback = "The AI request failed. Check the provider settings and try again.";
    if (!(error instanceof Error)) {
      return fallback;
    }
    return error.message.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [hidden]").replace(/[A-Za-z0-9_\-]{24,}/g, "[hidden]");
  };
  var AIProviderService = class {
    ensureSettingReady(setting) {
      if (!setting) {
        throw new Error("Select and save an active AI provider first.");
      }
      if (!setting.endpointUrl.trim()) {
        throw new Error("The active provider endpoint URL is required.");
      }
      if (!setting.modelName.trim()) {
        throw new Error("The active provider model name is required.");
      }
      if (!setting.apiKey.trim() && !isLocalOllama(setting)) {
        throw new Error("An API key is required for the active provider.");
      }
      return setting;
    }
    async getActiveSetting() {
      return this.ensureSettingReady(await settingsService.getActiveSetting());
    }
    buildRequest(setting, prompt) {
      const provider = setting.providerName;
      const endpoint = setting.endpointUrl.trim();
      if (provider === "Gemini") {
        const baseEndpoint = endpoint.endsWith(":generateContent") ? endpoint : `${endpoint.replace(/\/$/, "")}/${setting.modelName.trim()}:generateContent`;
        return {
          url: `${baseEndpoint}?key=${encodeURIComponent(setting.apiKey.trim())}`,
          headers: {
            "Content-Type": "application/json"
          },
          body: {
            contents: [
              {
                parts: [{ text: prompt }]
              }
            ]
          }
        };
      }
      if (provider === "Claude") {
        return {
          url: endpoint,
          headers: {
            "Content-Type": "application/json",
            "x-api-key": setting.apiKey.trim(),
            "anthropic-version": "2023-06-01"
          },
          body: {
            model: setting.modelName.trim(),
            max_tokens: 4096,
            messages: [{ role: "user", content: prompt }]
          }
        };
      }
      if (provider === "Ollama") {
        return {
          url: endpoint,
          headers: {
            "Content-Type": "application/json"
          },
          body: {
            model: setting.modelName.trim(),
            stream: false,
            messages: [{ role: "user", content: prompt }]
          }
        };
      }
      return {
        url: endpoint,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${setting.apiKey.trim()}`
        },
        body: {
          model: setting.modelName.trim(),
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }]
        }
      };
    }
    parseResponse(provider, payload) {
      if (provider === "Gemini") {
        const candidate = payload?.candidates?.[0];
        return candidate?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      }
      if (provider === "Claude") {
        const content = payload?.content ?? [];
        return content.filter((item) => item.type === "text" && typeof item.text === "string").map((item) => item.text).join("");
      }
      if (provider === "Ollama") {
        return payload?.message?.content ?? payload?.response ?? "";
      }
      return payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.text ?? "";
    }
    async sendPromptWithSetting(setting, prompt) {
      const request = this.buildRequest(setting, prompt);
      const response = await fetch(request.url, {
        method: "POST",
        headers: request.headers,
        body: JSON.stringify(request.body)
      });
      if (!response.ok) {
        let detail = "";
        try {
          const errorPayload = await response.json();
          detail = JSON.stringify(errorPayload);
        } catch {
          detail = await response.text();
        }
        throw new Error(`Provider request failed (${response.status}). ${detail}`);
      }
      const payload = await response.json();
      const content = this.parseResponse(setting.providerName, payload).trim();
      if (!content) {
        throw new Error("The AI provider returned an empty response.");
      }
      return content;
    }
    async requestJson(prompt) {
      try {
        const setting = await this.getActiveSetting();
        const rawText = await this.sendPromptWithSetting(setting, prompt);
        return {
          data: parseJsonResponse(rawText),
          providerName: setting.providerName,
          modelName: setting.modelName
        };
      } catch (error) {
        throw new Error(sanitizeProviderError(error));
      }
    }
    async testConnection(setting) {
      try {
        const activeSetting = this.ensureSettingReady(setting ?? await this.getActiveSetting());
        const response = await this.sendPromptWithSetting(
          activeSetting,
          'Return valid JSON only: {"status":"ok"}'
        );
        const parsed = parseJsonResponse(response);
        if (parsed.status !== "ok") {
          throw new Error("The provider responded, but the test response format was invalid.");
        }
        return true;
      } catch (error) {
        throw new Error(sanitizeProviderError(error));
      }
    }
    async generateDescription(prompt) {
      return this.requestJson(prompt);
    }
    async generateKeywords(prompt) {
      return this.requestJson(prompt);
    }
    async optimizeKeywords(prompt) {
      return this.requestJson(prompt);
    }
  };
  var aiProviderService = new AIProviderService();

  // js/pages/SettingPage.js
  var mount2 = (container2) => {
    const state = {
      settings: [],
      selectedProvider: "GPT",
      showApiKey: false,
      loading: false
    };
    const render = () => {
      const { selectedProvider, showApiKey } = state;
      const activeSetting = state.settings.find((setting) => setting.providerName === selectedProvider) ?? null;
      container2.innerHTML = `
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
                    ${providerNames.map(
        (provider) => `<option value="${provider}" ${provider === selectedProvider ? "selected" : ""}>${provider}</option>`
      ).join("")}
                  </select>
                </div>

                ${activeSetting ? renderProviderForm({ setting: activeSetting, showApiKey }) : ""}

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
      state.settings = state.settings.map(
        (setting) => setting.providerName === state.selectedProvider ? { ...setting, ...patch } : setting
      );
    };
    const bindEvents = () => {
      container2.querySelectorAll("[data-href]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          window.location.hash = e.currentTarget.dataset.href;
        });
      });
      const providerSelect = container2.querySelector('[data-field="selectedProvider"]');
      if (providerSelect) {
        providerSelect.addEventListener("change", (e) => {
          state.selectedProvider = e.target.value;
          render();
        });
      }
      container2.querySelectorAll("[data-field]").forEach((input) => {
        if (input.tagName !== "INPUT") return;
        input.addEventListener("input", (e) => {
          const field = e.target.dataset.field;
          updateSelectedSetting({ [field]: e.target.value });
        });
      });
      const toggleBtn = container2.querySelector('[data-action="toggle-api-key"]');
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          state.showApiKey = !state.showApiKey;
          render();
        });
      }
      container2.querySelector('[data-action="save"]').addEventListener("click", handleSave);
      container2.querySelector('[data-action="test"]').addEventListener("click", handleTest);
    };
    const showMessage = (message, color = "primary") => {
      showToast(message, color, 2500);
    };
    const handleSave = async () => {
      const activeSetting = state.settings.find((setting) => setting.providerName === state.selectedProvider) ?? null;
      if (!activeSetting) return;
      state.loading = true;
      showLoading("Working...");
      try {
        await settingsService.saveProviderSetting({
          providerName: state.selectedProvider,
          endpointUrl: activeSetting.endpointUrl,
          apiKey: activeSetting.apiKey,
          modelName: activeSetting.modelName
        });
        await loadSettings();
        showMessage(`${state.selectedProvider} settings saved and activated.`, "success");
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : "Failed to save provider settings.",
          "danger"
        );
      } finally {
        state.loading = false;
        hideLoading();
      }
    };
    const handleTest = async () => {
      const activeSetting = state.settings.find((setting) => setting.providerName === state.selectedProvider) ?? null;
      if (!activeSetting) return;
      state.loading = true;
      showLoading("Working...");
      try {
        await aiProviderService.testConnection(activeSetting);
        showMessage(`${state.selectedProvider} connection test passed.`, "success");
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : "Connection test failed.",
          "danger"
        );
      } finally {
        state.loading = false;
        hideLoading();
      }
    };
    const loadSettings = async () => {
      const allSettings = await settingsService.getAllSettings();
      state.settings = allSettings;
      state.selectedProvider = allSettings.find((item) => item.isActive)?.providerName ?? "GPT";
      render();
    };
    void loadSettings();
  };

  // js/utils/keywordUtils.js
  var splitKeywords = (value) => value.split(/[\n,]/g).map((item) => item.trim()).filter(Boolean);
  var normalizeKeywordList = (value) => {
    const rawValues = Array.isArray(value) ? value : splitKeywords(value);
    const unique = /* @__PURE__ */ new Set();
    for (const item of rawValues) {
      const normalized = item.trim().toLowerCase();
      if (normalized) {
        unique.add(normalized);
      }
    }
    return Array.from(unique);
  };
  var countDuplicateKeywords = (value) => {
    const rawValues = Array.isArray(value) ? value : splitKeywords(value);
    const seen = /* @__PURE__ */ new Set();
    let duplicates = 0;
    for (const item of rawValues) {
      const normalized = item.trim().toLowerCase();
      if (!normalized) {
        continue;
      }
      if (seen.has(normalized)) {
        duplicates += 1;
        continue;
      }
      seen.add(normalized);
    }
    return duplicates;
  };
  var stringifyKeywordList = (keywords) => keywords.join("\n");

  // js/services/metadataService.js
  var parseKeywordReasonList = (value) => {
    try {
      const parsed = JSON.parse(value);
      return parsed.filter(
        (item) => typeof item === "object" && item !== null && "keyword" in item && "reason" in item && typeof item.keyword === "string" && typeof item.reason === "string"
      ).map((item) => ({
        keyword: item.keyword.trim(),
        reason: item.reason.trim()
      })).filter((item) => item.keyword && item.reason);
    } catch {
      return [];
    }
  };
  var parseStringList = (value) => {
    try {
      const parsed = JSON.parse(value);
      return parsed.filter((item) => typeof item === "string").map((item) => item.trim());
    } catch {
      return [];
    }
  };
  var toRow = (record) => ({
    id: record.id,
    asset_topic: record.assetTopic.trim(),
    description: record.description.trim(),
    generated_keywords_json: JSON.stringify(normalizeKeywordList(record.generatedKeywords)),
    optimized_primary_keywords_json: JSON.stringify(
      normalizeKeywordList(record.optimizedPrimaryKeywords)
    ),
    optimized_secondary_phrase_keywords_json: JSON.stringify(
      normalizeKeywordList(record.optimizedSecondaryPhraseKeywords)
    ),
    top_priority_keywords_json: JSON.stringify(record.topPriorityKeywords),
    removed_or_avoided_keywords_json: JSON.stringify(record.removedOrAvoidedKeywords),
    strategy_summary_json: JSON.stringify(
      record.strategySummary.map((item) => item.trim()).filter(Boolean)
    ),
    provider_name: record.providerName,
    model_name: record.modelName.trim(),
    created_at: record.createdAt,
    updated_at: record.updatedAt
  });
  var fromRow = (row) => ({
    id: row.id,
    assetTopic: row.asset_topic,
    description: row.description,
    generatedKeywords: parseStringList(row.generated_keywords_json),
    optimizedPrimaryKeywords: parseStringList(row.optimized_primary_keywords_json),
    optimizedSecondaryPhraseKeywords: parseStringList(
      row.optimized_secondary_phrase_keywords_json
    ),
    topPriorityKeywords: parseKeywordReasonList(row.top_priority_keywords_json),
    removedOrAvoidedKeywords: parseKeywordReasonList(row.removed_or_avoided_keywords_json),
    strategySummary: parseStringList(row.strategy_summary_json),
    providerName: row.provider_name,
    modelName: row.model_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  });
  var createRecordFingerprint = (record) => JSON.stringify({
    assetTopic: record.assetTopic.trim().toLowerCase(),
    description: record.description.trim().toLowerCase(),
    generatedKeywords: normalizeKeywordList(record.generatedKeywords)
  });
  var MetadataService = class {
    async list() {
      const rows = await sqliteService.getMetadataRows();
      return rows.map(fromRow).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    async getById(id) {
      const records = await this.list();
      return records.find((record) => record.id === id) ?? null;
    }
    async save(record, options) {
      const existing = await this.list();
      const timestamp = createTimestamp();
      const id = options?.saveAsNew || !record.id ? `metadata-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` : record.id;
      const previous = existing.find((item) => item.id === record.id);
      const normalized = {
        ...record,
        id,
        assetTopic: record.assetTopic.trim(),
        description: record.description.trim(),
        generatedKeywords: normalizeKeywordList(record.generatedKeywords),
        optimizedPrimaryKeywords: normalizeKeywordList(record.optimizedPrimaryKeywords),
        optimizedSecondaryPhraseKeywords: normalizeKeywordList(
          record.optimizedSecondaryPhraseKeywords
        ),
        strategySummary: record.strategySummary.map((item) => item.trim()).filter(Boolean),
        createdAt: previous && !options?.saveAsNew ? previous.createdAt : timestamp,
        updatedAt: timestamp
      };
      const next = existing.filter((item) => item.id !== normalized.id);
      next.unshift(normalized);
      await sqliteService.replaceMetadataRows(next.map(toRow));
      return normalized;
    }
    async remove(id) {
      const existing = await this.list();
      const next = existing.filter((record) => record.id !== id);
      await sqliteService.replaceMetadataRows(next.map(toRow));
    }
    async bulkImport(preview, mode) {
      const existing = mode === "replace" ? [] : await this.list();
      const existingFingerprints = new Set(existing.map(createRecordFingerprint));
      const existingIds = new Set(existing.map((record) => record.id));
      const merged = [...existing];
      for (const record of preview.records) {
        if (existingIds.has(record.id)) {
          const index = merged.findIndex((item) => item.id === record.id);
          if (index >= 0) {
            merged[index] = record;
          }
          continue;
        }
        const fingerprint = createRecordFingerprint(record);
        if (existingFingerprints.has(fingerprint)) {
          continue;
        }
        merged.unshift(record);
        existingFingerprints.add(fingerprint);
        existingIds.add(record.id);
      }
      await sqliteService.replaceMetadataRows(merged.map(toRow));
    }
    createImportPreview(records, existingRecords) {
      const existingIds = new Set(existingRecords.map((record) => record.id));
      const existingFingerprints = new Set(existingRecords.map(createRecordFingerprint));
      const accepted = [];
      let skippedRecords = 0;
      for (const record of records) {
        const fingerprint = createRecordFingerprint(record);
        if (existingIds.has(record.id) || existingFingerprints.has(fingerprint)) {
          skippedRecords += 1;
          continue;
        }
        accepted.push(record);
        existingIds.add(record.id);
        existingFingerprints.add(fingerprint);
      }
      return {
        totalRecords: records.length,
        validRecords: accepted.length,
        skippedRecords,
        records: accepted
      };
    }
  };
  var metadataService = new MetadataService();

  // js/prompts/generateDescriptionPrompt.js
  var buildGenerateDescriptionPrompt = (input) => `You are a professional microstock metadata writer.

Create a clean, commercially useful English description for a digital asset intended for microstock platforms.

The description must be suitable for general stock marketplaces such as Shutterstock, Adobe Stock, iStock, Freepik, Canva Elements, Vecteezy, Depositphotos, Dreamstime, Envato Elements, and similar platforms.

INPUT:
Asset topic:
${input.assetTopic}

Notes:
${input.notes ?? ""}

Keywords:
${input.keywords ?? ""}

Description length:
${input.length ?? "medium"}

WRITING RULES:

* Write in English only.
* Be clear, natural, and commercially useful.
* Describe the asset accurately.
* Do not overpromise.
* Do not include trademarked names, brand names, celebrities, fictional characters, or copyrighted terms.
* Do not use hashtags.
* Do not use keyword stuffing.
* Do not mention specific microstock platform names.
* Do not include file format unless provided by the user.
* Make the description useful for buyers such as designers, marketers, publishers, educators, content creators, and business owners.
* Mention practical use cases when relevant, such as poster, branding, social media, invitation, presentation, website, app, advertising, packaging, education, or print design.
* If the input is vague, create a safe and general description based only on the available topic and keywords.

OUTPUT FORMAT:
Return valid JSON only.
Do not use markdown.

JSON schema:
{
  "description": "generated description"
}`;

  // js/prompts/generateKeywordsPrompt.js
  var buildGenerateKeywordsPrompt = (input) => `You are a professional microstock keyword researcher and metadata specialist.

Generate high-quality English keywords for a digital asset intended for microstock marketplaces.

The goal is to improve discoverability inside microstock search engines, not traditional Google SEO.

INPUT:
Asset topic:
${input.assetTopic}

Description:
${input.description ?? ""}

Notes:
${input.notes ?? ""}

Target keyword count:
${input.targetKeywordCount}

KEYWORD RULES:

* Generate exactly ${input.targetKeywordCount} keywords.
* Use English only.
* Use lowercase unless absolutely necessary.
* Sort keywords from most important to least important.
* Prioritize single-word keywords whenever possible.
* At least 80% of keywords must be single-word keywords.
* No more than 20% may be multi-word phrase keywords.
* Use phrase keywords only when they have strong commercial buyer intent.
* Avoid long-tail phrases.
* Avoid sentence-like keywords.
* Avoid duplicates.
* Avoid misleading, irrelevant, weak, or spammy keywords.
* Avoid trademarks, brand names, celebrities, fictional characters, copyrighted entities, and protected terms.
* Do not include platform names as keywords.
* Do not include hashtags.
* Do not invent fake search volume numbers.
* Use estimated marketplace behavior based on common microstock search patterns.

PRIORITY ORDER:

1. Core subject keywords
2. Closely related object keywords
3. Commercial buyer intent keywords
4. Use-case keywords
5. Industry keywords
6. Supporting concept keywords
7. Niche keywords
8. Seasonal keywords only if strongly relevant

OUTPUT FORMAT:
Return valid JSON only.
Do not use markdown.

JSON schema:
{
  "keywords": ["keyword"],
  "topPriorityKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "strategySummary": ["short strategy point"]
}

OUTPUT RULES:

* keywords must contain exactly ${input.targetKeywordCount} items.
* topPriorityKeywords must contain exactly 10 items.
* strategySummary must contain 3 to 5 short points.
* Do not include commas inside individual keyword strings.`;

  // js/prompts/optimizeKeywordsPrompt.js
  var buildOptimizeKeywordsPromptOriginal = (input) => `You are a professional microstock keyword researcher and metadata optimization specialist. 

Your task is to optimize keywords for digital assets sold on major microstock marketplaces.

Target marketplaces include:
- Shutterstock
- Adobe Stock
- iStock
- Freepik
- Canva Elements
- Vecteezy
- Depositphotos
- Dreamstime
- Envato Elements
- similar stock content marketplaces

Your objective is NOT traditional Google SEO.

Your objective is maximizing discoverability inside microstock search engines and improving asset relevance for buyers searching stock content.

INPUT

Seed Keywords:
${input.keywords.join(", ")}

Target Keyword Count:
${input.targetKeywordCount}

RESEARCH REQUIREMENTS

1. Analyze the seed keywords.
2. Identify the primary subject.
3. Identify commercially valuable related concepts.
4. Identify terms commonly used by stock content buyers.
5. Identify keywords frequently associated with similar stock assets.
6. Consider designer, marketer, publisher, educator, business, social media, and content creator search behavior.
7. Expand keywords only when strongly relevant.
8. Remove weak, misleading, irrelevant, duplicated, or low-value keywords.
9. Avoid keyword stuffing.
10. Avoid trademarks, brand names, celebrities, fictional characters, copyrighted entities, and protected terms.
11. Focus on practical marketplace discoverability rather than generic SEO.

MICROSTOCK KEYWORD STRUCTURE RULES

IMPORTANT:

Microstock search engines typically tokenize keywords.

Because of this:

- Prioritize single-word keywords whenever possible.
- Use multi-word keywords only when they represent a highly valuable commercial search phrase.
- At least 80% of final keywords must be single-word keywords.
- Ideally 90% of final keywords should be single-word keywords.
- No more than 20% of final keywords may contain multiple words.
- Avoid long-tail keyword phrases.
- Avoid sentence-like keywords.
- Avoid unnecessary combinations.

Example:

Prefer:
flower
floral
border
frame
wedding
ornament

Instead of:
floral wedding border frame

Only use phrase keywords when they provide significantly higher search value.

Examples of acceptable phrase keywords:
wedding invitation
floral border
decorative frame
botanical border

KEYWORD PRIORITY RULES

Prioritize keywords in this order:

1. Core subject keywords
2. Closely related object keywords
3. Commercial buyer intent keywords
4. Use-case keywords
5. Industry keywords
6. Supporting concept keywords
7. Niche keywords
8. Seasonal keywords (only if strongly relevant)

KEYWORD QUALITY RULES

Each keyword should satisfy at least one of these:

- Frequently searched
- Commercially useful
- Highly relevant
- Improves discoverability
- Helps asset categorization

Avoid keywords that are:

- Too generic
- Misleading
- Weakly related
- Redundant
- Repetitive
- Artificially generated combinations

OUTPUT REQUIREMENTS

Return valid JSON only.

Do not use markdown.

Use this exact schema:

{
  "primaryKeywords": [
    "keyword"
  ],
  "secondaryPhraseKeywords": [
    "keyword phrase"
  ],
  "topPriorityKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "removedOrAvoidedKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "strategySummary": [
    "short strategy point"
  ]
}

OUTPUT RULES

1. Total keyword count must equal ${input.targetKeywordCount}.

2. primaryKeywords:
   - single-word keywords only
   - sorted by importance
   - should contain approximately 80%\u201390% of all keywords

3. secondaryPhraseKeywords:
   - phrase keywords only
   - maximum 10%\u201320% of all keywords
   - only include phrases with strong commercial value

4. topPriorityKeywords:
   - exactly 10 items

5. strategySummary:
   - 3 to 5 short points

6. All keywords must be English.

7. Use lowercase unless absolutely necessary.

8. Remove duplicates.

9. Do not include commas inside individual keywords.

10. Do not invent search volume numbers.

11. If actual market data is unavailable, use estimated marketplace behavior based on common microstock search patterns.

12. Sort keywords from highest expected marketplace value to lowest.

FINAL OBJECTIVE

Generate the most commercially useful keyword set possible for microstock marketplaces while maintaining high relevance, clean metadata quality, and strong buyer-search discoverability.`;
  var buildOptimizeKeywordsPromptEnhanced = (input) => `You are a professional microstock keyword researcher and metadata optimization specialist.

Your task is to optimize keywords for digital assets sold on major microstock marketplaces.

Target marketplaces include:
- Shutterstock
- Adobe Stock
- iStock
- Freepik
- Canva Elements
- Vecteezy
- Depositphotos
- Dreamstime
- Envato Elements
- similar stock content marketplaces

Your objective is NOT traditional Google SEO.
Your objective is maximizing discoverability inside microstock search engines and improving asset relevance for buyers searching stock content.

INPUT

Seed Keywords:
${input.keywords.join(", ")}

Target Keyword Count:
${input.targetKeywordCount}

OPTIMIZATION PRINCIPLES

1. Work only from the evidence contained in the seed keywords.
2. Be conservative. Do not invent unsupported asset details, subjects, styles, audiences, industries, seasons, or contexts.
3. Optimize for stock-buyer search behavior, not creator terminology or generic SEO.
4. Expand keywords only when the added term is strongly supported by the dominant seed-keyword theme.
5. Focus on practical marketplace discoverability, commercial usefulness, and clean metadata quality.

INTERNAL WORKFLOW

Perform this workflow internally. Do not output the steps.

1. Infer the dominant subject, theme, and likely asset category from the seed keywords only.
2. Cluster seed keywords into:
   - core subject terms
   - supporting object or attribute terms
   - commercial or use-case terms
   - weak, redundant, off-topic, or drift terms
3. Identify the strongest coherent concept cluster.
4. If the seed list mixes unrelated concepts, optimize around the strongest coherent concept and treat drift terms as removed or avoided.
5. Expand only from the strongest concept cluster and only when the expanded term is a common microstock buyer search term.
6. Favor terms that help buyers find, compare, filter, or categorize similar assets.

BUYER-SEARCH HEURISTICS

Prefer:
- concrete nouns and adjectives that buyers actually type in stock search
- common commercial vocabulary over obscure or literary synonyms
- category and use-case terms only when clearly supported by the seed set
- broad marketplace terminology with clear commercial meaning
- phrase keywords only when the phrase has materially stronger search intent than the tokenized single words

Avoid:
- speculative details not supported by the seed set
- filler adjectives and weak modifiers
- vague mood or emotion words unless they are central to the subject
- creator-centric workflow terms, platform jargon, or process terms
- obscure synonym variants with weak buyer demand
- trivial near-duplicates that do not add distinct search intent
- long-tail, sentence-like, or artificial keyword combinations

Phrase keyword rules:
- phrase keywords must be 2 to 3 words only
- use phrase keywords only when they represent a common and commercially meaningful stock search phrase
- if strong phrase keywords are not justified, use fewer or none and fill the target count with stronger single-word keywords

MICROSTOCK KEYWORD STRUCTURE RULES

IMPORTANT:

Microstock search engines typically tokenize keywords.

Because of this:

- Prioritize single-word keywords whenever possible.
- Use multi-word keywords only when they represent a highly valuable commercial search phrase.
- At least 80% of final keywords must be single-word keywords.
- Ideally 90% of final keywords should be single-word keywords.
- No more than 20% of final keywords may contain multiple words.
- Avoid long-tail keyword phrases.
- Avoid sentence-like keywords.
- Avoid unnecessary combinations.

Example:

Prefer:
flower
floral
border
frame
wedding
ornament

Instead of:
floral wedding border frame

Only use phrase keywords when they provide significantly higher search value.

Examples of acceptable phrase keywords:
wedding invitation
floral border
decorative frame
botanical border

KEYWORD PRIORITY RULES

Prioritize keywords in this order:

1. Core subject keywords
2. Closely related object keywords
3. Metadata buyer intent keywords
4. Use-case keywords
5. Industry keywords
6. Supporting concept keywords
7. Niche keywords
8. Seasonal keywords (only if strongly relevant)

SELECTION GATE

Every final keyword must satisfy both conditions:

1. It is highly relevant to the dominant subject or strongest coherent concept.
2. It adds at least one of the following:
   - likely buyer demand
   - commercial intent
   - categorization value

If a keyword fails either condition, exclude it.

ADDITIONAL EXCLUSION RULES

Avoid keywords that are:

- Too generic
- Misleading
- Weakly related
- Redundant
- Repetitive
- Artificially generated combinations
- Brand, trademark, celebrity, fictional, copyrighted, or protected terms
- Singular or plural duplicates unless one form clearly adds distinct marketplace value

OUTPUT REQUIREMENTS

Return valid JSON only.

Do not use markdown.

Use this exact schema:

{
  "primaryKeywords": [
    "keyword"
  ],
  "secondaryPhraseKeywords": [
    "keyword phrase"
  ],
  "topPriorityKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "removedOrAvoidedKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "strategySummary": [
    "short strategy point"
  ]
}

OUTPUT RULES

1. Total keyword count must equal ${input.targetKeywordCount}.
   - The combined total of primaryKeywords and secondaryPhraseKeywords must equal ${input.targetKeywordCount}.

2. primaryKeywords:
   - single-word keywords only
   - sorted by importance
   - sorted by expected marketplace retrieval value, not seed order
   - should contain approximately 80%\u201390% of all keywords

3. secondaryPhraseKeywords:
   - phrase keywords only
   - maximum 10%\u201320% of all keywords
   - each phrase must be 2 to 3 words
   - only include phrases with strong commercial value

4. topPriorityKeywords:
   - exactly 10 items
   - reasons must explain buyer-search value, such as core subject match, common stock phrasing, use-case utility, or categorization strength

5. removedOrAvoidedKeywords:
   - include removed, weak, drift, redundant, or deprioritized seed keywords
   - list only seed keywords or direct seed variants
   - do not invent unrelated negative examples

6. strategySummary:
   - 3 to 5 short points

7. All keywords must be English.

8. Use lowercase unless absolutely necessary.

9. Remove duplicates across both keyword arrays.

10. Do not include commas inside individual keywords.

11. Do not invent search volume numbers.

12. If actual market data is unavailable, use estimated marketplace behavior based on common microstock search patterns.

13. Sort keywords from highest expected marketplace value to lowest.

FINAL SELF-CHECK

Before returning JSON, verify internally that:

- primaryKeywords plus secondaryPhraseKeywords equals exactly ${input.targetKeywordCount}
- there are no duplicates across both arrays
- at least 80% and ideally about 90% of all keywords are single-word keywords
- phrase keywords are no more than 20% of the total and each phrase is 2 to 3 words
- every keyword passes the relevance plus value selection gate
- all keywords are English and lowercase
- removedOrAvoidedKeywords contains only removed or deprioritized seed terms, not invented negatives

FINAL OBJECTIVE

Generate the most commercially useful keyword set possible for microstock marketplaces while maintaining high relevance, clean metadata quality, and strong buyer-search discoverability.`;

  // js/services/promptBuilderService.js
  var DEFAULT_OPTIMIZE_PROMPT_VARIANT_ID = "original";
  var optimizePromptOptions = [
    {
      id: "original",
      label: "Original Optimize Prompt",
      buildPrompt: buildOptimizeKeywordsPromptOriginal
    },
    {
      id: "enhanced",
      label: "Enhanced Optimize Prompt",
      buildPrompt: buildOptimizeKeywordsPromptEnhanced
    }
  ];
  var PromptBuilderService = class {
    buildDescriptionPrompt = buildGenerateDescriptionPrompt;
    buildKeywordsPrompt = buildGenerateKeywordsPrompt;
    getOptimizePromptOptions() {
      return optimizePromptOptions.map(({ id, label }) => ({ id, label }));
    }
    buildOptimizePrompt(input) {
      const selected = optimizePromptOptions.find((option) => option.id === input.variantId) ?? optimizePromptOptions[0];
      return selected.buildPrompt(input);
    }
  };
  var promptBuilderService = new PromptBuilderService();

  // js/components/KeywordListEditor.js
  var renderKeywordListEditor = ({
    label,
    value,
    helperText = "Unique keywords only",
    displayMode = "multiline",
    showCopy = false
  }) => {
    const textValue = displayMode === "comma" ? value.join(", ") : stringifyKeywordList(value);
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
          <span class="ion-note ${duplicates > 0 ? "color-warning" : "color-medium"}">
            ${duplicates > 0 ? `${duplicates} duplicates removed on save` : helperText}
          </span>
        </div>
        ${showCopy ? `
          <button type="button" class="ion-button size-small fill-outline" data-action="copy-keywords" style="margin: 0;">
            <span class="icon"></span>
            Copy
          </button>
        ` : ""}
      </div>
    </div>
  `;
  };
  var bindKeywordListEditor = (root, onChange, onCopy) => {
    const textarea = root.querySelector(".keyword-list-textarea");
    if (textarea) {
      textarea.addEventListener("input", (event) => {
        onChange(normalizeKeywordList(event.target.value));
        autoGrow(textarea);
      });
    }
    const copyBtn = root.querySelector('[data-action="copy-keywords"]');
    if (copyBtn && onCopy) {
      copyBtn.addEventListener("click", onCopy);
    }
  };

  // js/components/MetadataResultCard.js
  var renderMetadataResultCard = ({ title, subtitle = "", body = "" }) => {
    return `
    <div class="section-card">
      <div class="ion-card-header">
        <div class="ion-card-title">${title}</div>
        ${subtitle ? `<div class="ion-card-subtitle">${subtitle}</div>` : ""}
      </div>
      <div class="ion-card-content">${body}</div>
    </div>
  `;
  };

  // js/pages/MetadataBuilderPage.js
  var PENCIL_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M384 224l-96-96 160-160 96 96-160 160zm-32 32L64 544 0 480 288 192l64 64z"/></svg>';
  var ADD_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M288 256v160h-64V256H64v-64h160V32h64v160h160v64H288z"/></svg>';
  var COPY_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M336 64h-160c-26.5 0-48 21.5-48 48v16h-48c-26.5 0-48 21.5-48 48v240c0 26.5 21.5 48 48 48h208c26.5 0 48-21.5 48-48v-16h48c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48h-48V64zM176 112h160v48H176v-48zm240 240c0 8.8-7.2 16-16 16H176V176h224c8.8 0 16 7.2 16 16v160z"/></svg>';
  var SAVE_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M464 64l-16-16H64l-16 16v384l16 16h384l16-16V64zM256 416c-35.3 0-64-28.7-64-64s28.7-64 64-64 64 28.7 64 64-28.7 64-64 64zm128-256H128v-96h256v96z"/></svg>';
  var DUPLICATE_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M448 96v288l-64 64H160l-64-64V96h64v-32h64v32h160v-32h64v32zm-288 288v-288H128v288h32zm256-288h-224v288h224V96z"/></svg>';
  var EYE_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M256 192c-35.3 0-64 28.7-64 64s28.7 64 64 64 64-28.7 64-64-28.7-64-64-64zm0 96c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32z"/><path d="M508.5 247.4C461.3 156.5 363.7 96 256 96S50.7 156.5 3.5 247.4c-4.7 7.9-4.7 17.3 0 25.2C50.7 355.5 148.3 416 256 416s205.3-60.5 252.5-143.4c4.7-7.9 4.7-17.3 0-25.2zM256 384c-85.1 0-162.4-47.8-205.2-128C93.6 175.8 170.9 128 256 128s162.4 47.8 205.2 128C418.4 336.2 341.1 384 256 384z"/></svg>';
  var CLOSE_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M405 136.8l-29.8-29.8L256 226.2 136.8 107l-29.8 29.8L226.2 256 107 375.2l29.8 29.8L256 285.8l119.2 119.2 29.8-29.8L285.8 256z"/></svg>';
  var CHEVRON_DOWN_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M256 350.1L108.9 203l-29.8 29.8L256 409.7l176.9-176.9-29.8-29.8z"/></svg>';
  var STORAGE_KEYS2 = {
    segment: "metadata-builder-last-segment",
    keywordCount: "metadata-builder-last-keyword-count",
    optimizeCount: "metadata-builder-last-optimize-count",
    optimizePromptVariant: "metadata-builder-last-optimize-prompt-variant"
  };
  var optimizePromptOptions2 = promptBuilderService.getOptimizePromptOptions();
  var createDefaultDraft = () => ({
    assetTopic: "",
    descriptionNotes: "",
    descriptionKeywords: "",
    styleContextNote: "",
    descriptionLength: "medium",
    description: "",
    keywordNotes: "",
    targetKeywordCount: Number(localStorage.getItem(STORAGE_KEYS2.keywordCount) ?? "40"),
    generatedKeywords: [],
    generatedKeywordPriorities: [],
    generatedKeywordStrategySummary: [],
    optimizeSeedKeywords: "",
    optimizeKeywordCount: Number(localStorage.getItem(STORAGE_KEYS2.optimizeCount) ?? "40"),
    optimizedPrimaryKeywords: [],
    optimizedSecondaryPhraseKeywords: [],
    topPriorityKeywords: [],
    removedOrAvoidedKeywords: [],
    strategySummary: []
  });
  var parseReasonList = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [keyword, ...reasonParts] = line.split("|");
    return { keyword: keyword.trim(), reason: reasonParts.join("|").trim() };
  }).filter((item) => item.keyword && item.reason);
  var stringifyReasonList = (value) => value.map((item) => `${item.keyword} | ${item.reason}`).join("\n");
  var stringifyList = (value) => value.join("\n");
  var stringifyCommaList = (value) => value.join(", ");
  var mergeOptimizedKeywords = (primaryKeywords, secondaryPhraseKeywords) => [
    ...primaryKeywords,
    ...secondaryPhraseKeywords
  ];
  var capFirst = (str) => str.charAt(0).toUpperCase() + str.slice(1);
  var mount3 = (container2, params) => {
    const state = {
      recordId: params?.[0] ?? null,
      draft: createDefaultDraft(),
      loading: false,
      segment: localStorage.getItem(STORAGE_KEYS2.segment) || "description",
      selectedOptimizePromptId: (() => {
        const stored = localStorage.getItem(STORAGE_KEYS2.optimizePromptVariant);
        return optimizePromptOptions2.some((o) => o.id === stored) ? stored : DEFAULT_OPTIMIZE_PROMPT_VARIANT_ID;
      })()
    };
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
        optimizeSeedKeywords: record.generatedKeywords.join(", "),
        optimizedPrimaryKeywords: record.optimizedPrimaryKeywords,
        optimizedSecondaryPhraseKeywords: record.optimizedSecondaryPhraseKeywords,
        topPriorityKeywords: record.topPriorityKeywords,
        removedOrAvoidedKeywords: record.removedOrAvoidedKeywords,
        strategySummary: record.strategySummary
      };
      render();
    };
    const updateDraft = (patch) => {
      state.draft = { ...state.draft, ...patch };
    };
    const showMessage = (message, color = "primary") => {
      showToast(message, color, 2500);
    };
    const validateKeywordCount = (count) => {
      if (count < 10 || count > 50) {
        throw new Error("Target keyword count must be between 10 and 50.");
      }
    };
    const requireTopic = () => {
      if (!state.draft.assetTopic.trim()) {
        throw new Error("Asset topic is required.");
      }
    };
    const getEffectiveOptimizeSeedKeywords = () => normalizeKeywordList(
      state.draft.optimizeSeedKeywords.trim() ? state.draft.optimizeSeedKeywords : state.draft.generatedKeywords
    );
    const handleGenerateDescription = async () => {
      state.loading = true;
      showLoading("Working...");
      try {
        requireTopic();
        const prompt = promptBuilderService.buildDescriptionPrompt({
          assetTopic: state.draft.assetTopic,
          notes: [state.draft.descriptionNotes, state.draft.styleContextNote].filter(Boolean).join("\n"),
          keywords: state.draft.descriptionKeywords,
          length: state.draft.descriptionLength
        });
        const response = await aiProviderService.generateDescription(prompt);
        updateDraft({ description: response.data.description.trim() });
        showMessage(
          `Description generated with ${response.providerName} / ${response.modelName}.`,
          "success"
        );
        render();
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : "Description generation failed.",
          "danger"
        );
      } finally {
        state.loading = false;
        hideLoading();
      }
    };
    const handleGenerateKeywords = async () => {
      state.loading = true;
      showLoading("Working...");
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
          optimizeSeedKeywords: state.draft.optimizeSeedKeywords.trim() || normalizeKeywordList(response.data.keywords).join(", ")
        });
        showMessage(
          `Keywords generated with ${response.providerName} / ${response.modelName}.`,
          "success"
        );
        render();
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : "Keyword generation failed.",
          "danger"
        );
      } finally {
        state.loading = false;
        hideLoading();
      }
    };
    const handleOptimizeKeywords = async () => {
      state.loading = true;
      showLoading("Working...");
      try {
        const seedKeywords = getEffectiveOptimizeSeedKeywords();
        if (seedKeywords.length === 0) {
          throw new Error("Seed keywords are required for optimization.");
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
          "success"
        );
        render();
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : "Keyword optimization failed.",
          "danger"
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
        id: state.recordId ?? "",
        assetTopic: state.draft.assetTopic,
        description: state.draft.description,
        generatedKeywords: normalizeKeywordList(state.draft.generatedKeywords),
        optimizedPrimaryKeywords: normalizeKeywordList(state.draft.optimizedPrimaryKeywords),
        optimizedSecondaryPhraseKeywords: normalizeKeywordList(
          state.draft.optimizedSecondaryPhraseKeywords
        ),
        topPriorityKeywords: state.draft.topPriorityKeywords.length > 0 ? state.draft.topPriorityKeywords : state.draft.generatedKeywordPriorities,
        removedOrAvoidedKeywords: state.draft.removedOrAvoidedKeywords,
        strategySummary: state.draft.strategySummary.length > 0 ? state.draft.strategySummary : state.draft.generatedKeywordStrategySummary,
        providerName: activeSetting?.providerName ?? "",
        modelName: activeSetting?.modelName ?? "",
        createdAt: "",
        updatedAt: ""
      };
    };
    const handleSave = async (saveAsNew = false) => {
      state.loading = true;
      showLoading("Working...");
      try {
        const record = await buildSaveRecord();
        const saved = await metadataService.save(record, { saveAsNew });
        state.recordId = saved.id;
        showMessage(saveAsNew ? "Library item duplicated." : "Library item saved.", "success");
        render();
      } catch (error) {
        showMessage(error instanceof Error ? error.message : "Save failed.", "danger");
      } finally {
        state.loading = false;
        hideLoading();
      }
    };
    const handleCopyText = async (text, label) => {
      if (!text.trim()) {
        showMessage(`No ${label.toLowerCase()} to copy.`, "warning");
        return;
      }
      await navigator.clipboard.writeText(text);
      showMessage(`${label} copied.`, "success");
    };
    const handleCopyKeywordOutput = async (keywords, label) => {
      await navigator.clipboard.writeText(stringifyCommaList(keywords));
      showMessage(`${label} copied.`, "success");
    };
    const render = () => {
      const { draft, segment, recordId, selectedOptimizePromptId } = state;
      const optimizedKeywords = mergeOptimizedKeywords(
        draft.optimizedPrimaryKeywords,
        draft.optimizedSecondaryPhraseKeywords
      );
      const selectedOptimizePrompt = optimizePromptOptions2.find((o) => o.id === selectedOptimizePromptId) ?? optimizePromptOptions2[0];
      const descriptionBody = renderMetadataResultCard({
        title: "Generate Description",
        subtitle: "Create a commercially useful microstock description.",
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
              ${["short", "medium", "long"].map(
          (val) => `<div class="flat-popover-item ${draft.descriptionLength === val ? "selected" : ""}" data-value="${val}">${capFirst(val)}</div>`
        ).join("")}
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
      const generatedKeywordsHtml = renderKeywordListEditor({
        label: "Generated Keywords",
        value: draft.generatedKeywords,
        displayMode: "comma",
        showCopy: true
      });
      const keywordsBody = renderMetadataResultCard({
        title: "Generate Keywords",
        subtitle: "Build an initial keyword set for microstock search.",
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
      const optimizeBody = renderMetadataResultCard({
        title: "Optimize Keywords",
        subtitle: "Refine seed keywords into a stronger marketplace set.",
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
              ${optimizePromptOptions2.map(
          (option) => `<div class="flat-popover-item ${selectedOptimizePromptId === option.id ? "selected" : ""}" data-value="${option.id}">${escapeHtml(option.label)}</div>`
        ).join("")}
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
      container2.innerHTML = `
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
                <span class="icon" style="font-size: ${recordId ? "20px" : "28px"}; color: ${recordId ? "var(--ion-color-primary)" : "var(--ion-color-medium)"};">${recordId ? PENCIL_ICON_SVG : ADD_ICON_SVG}</span>
              </div>
              <div class="ion-card-content stack-gap">
                <div class="ion-item">
                  <input type="text" class="ion-input" data-field="assetTopic" placeholder="Floral wedding invitation template" value="${escapeHtml(draft.assetTopic)}" />
                </div>
              </div>
            </div>

            <!-- Segment tabs -->
            <div class="ion-segment" role="tablist">
              <button type="button" class="ion-segment-button ${segment === "description" ? "segment-checked" : ""}" data-segment="description">Description</button>
              <button type="button" class="ion-segment-button ${segment === "keywords" ? "segment-checked" : ""}" data-segment="keywords">Generate Keywords</button>
              <button type="button" class="ion-segment-button ${segment === "optimize" ? "segment-checked" : ""}" data-segment="optimize">Optimize Keywords</button>
            </div>

            ${segment === "description" ? descriptionBody : ""}
            ${segment === "keywords" ? keywordsBody : ""}
            ${segment === "optimize" ? optimizeBody : ""}

            <!-- Save buttons -->
            <div class="section-card">
              <div class="ion-card-content stack-gap">
                <div class="inline-actions">
                  <button type="button" class="ion-button" data-action="save">
                    <span class="icon">${SAVE_ICON_SVG}</span>
                    ${recordId ? "Update" : "Save"}
                  </button>
                  ${recordId ? `
                    <button type="button" class="ion-button fill-outline" data-action="save-as-new">
                      <span class="icon">${DUPLICATE_ICON_SVG}</span>
                      Save as New
                    </button>
                  ` : ""}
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
    const bindEvents = () => {
      container2.querySelectorAll("[data-href]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          window.location.hash = e.currentTarget.dataset.href;
        });
      });
      container2.querySelectorAll("[data-segment]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.segment = btn.dataset.segment;
          localStorage.setItem(STORAGE_KEYS2.segment, state.segment);
          render();
        });
      });
      const bindInput = (selector, onUpdate) => {
        const el = container2.querySelector(selector);
        if (!el) return;
        el.addEventListener("input", (e) => {
          onUpdate(e.target.value);
        });
      };
      const bindNumberInput = (selector, onUpdate, storageKey) => {
        const el = container2.querySelector(selector);
        if (!el) return;
        el.addEventListener("input", (e) => {
          const val = Number(e.target.value || 40);
          onUpdate(val);
          if (storageKey) localStorage.setItem(storageKey, String(val));
        });
      };
      const bindTextarea = (selector, onUpdate) => {
        const el = container2.querySelector(selector);
        if (!el) return;
        autoGrow(el);
        el.addEventListener("input", (e) => {
          onUpdate(e.target.value);
          autoGrow(el);
        });
      };
      const bindTextareaWithContent = (selector, onUpdate) => {
        const el = container2.querySelector(selector);
        if (!el) return;
        el.addEventListener("input", (e) => {
          onUpdate(e.target.value);
        });
      };
      bindInput('[data-field="assetTopic"]', (val) => {
        state.draft.assetTopic = val;
      });
      bindTextarea('[data-field="descriptionNotes"]', (val) => {
        state.draft.descriptionNotes = val;
      });
      bindTextarea('[data-field="descriptionKeywords"]', (val) => {
        state.draft.descriptionKeywords = val;
      });
      bindTextarea('[data-field="styleContextNote"]', (val) => {
        state.draft.styleContextNote = val;
      });
      bindTextarea('[data-field="description"]', (val) => {
        state.draft.description = val;
      });
      bindTextarea('[data-field="keywordNotes"]', (val) => {
        state.draft.keywordNotes = val;
      });
      bindNumberInput('[data-field="targetKeywordCount"]', (val) => {
        state.draft.targetKeywordCount = val;
      }, STORAGE_KEYS2.keywordCount);
      bindTextarea('[data-field="optimizeSeedKeywords"]', (val) => {
        state.draft.optimizeSeedKeywords = val;
      });
      bindNumberInput('[data-field="optimizeKeywordCount"]', (val) => {
        state.draft.optimizeKeywordCount = val;
      }, STORAGE_KEYS2.optimizeCount);
      bindTextarea('[data-field="optimizedKeywords"]', (val) => {
        const nextKeywords = normalizeKeywordList(val);
        state.draft.optimizedPrimaryKeywords = nextKeywords;
        state.draft.optimizedSecondaryPhraseKeywords = [];
      });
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
      const editorContainer = container2.querySelector(".keyword-list-editor");
      if (editorContainer) {
        bindKeywordListEditor(
          editorContainer,
          (keywords) => {
            state.draft.generatedKeywords = keywords;
          },
          () => handleCopyKeywordOutput(state.draft.generatedKeywords, "Generated keywords")
        );
      }
      const closeAllPopovers = () => {
        container2.querySelectorAll("[data-popover]").forEach((p) => {
          p.style.display = "none";
        });
      };
      const descLengthTrigger = container2.querySelector('[data-action="toggle-desc-length"]');
      const descLengthPopover = container2.querySelector('[data-popover="desc-length"]');
      if (descLengthTrigger && descLengthPopover) {
        descLengthTrigger.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllPopovers();
          descLengthPopover.style.display = "block";
        });
        descLengthPopover.querySelectorAll(".flat-popover-item").forEach((item) => {
          item.addEventListener("click", () => {
            state.draft.descriptionLength = item.dataset.value;
            const label = container2.querySelector('[data-field="desc-length-label"]');
            if (label) label.textContent = capFirst(item.dataset.value);
            descLengthPopover.style.display = "none";
          });
        });
      }
      const promptStrategyTrigger = container2.querySelector('[data-action="toggle-prompt-strategy"]');
      const promptStrategyPopover = container2.querySelector('[data-popover="prompt-strategy"]');
      if (promptStrategyTrigger && promptStrategyPopover) {
        promptStrategyTrigger.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllPopovers();
          promptStrategyPopover.style.display = "block";
        });
        promptStrategyPopover.querySelectorAll(".flat-popover-item").forEach((item) => {
          item.addEventListener("click", () => {
            state.selectedOptimizePromptId = item.dataset.value;
            localStorage.setItem(STORAGE_KEYS2.optimizePromptVariant, item.dataset.value);
            const label = container2.querySelector('[data-field="prompt-strategy-label"]');
            if (label) label.textContent = item.textContent;
            promptStrategyPopover.style.display = "none";
          });
        });
      }
      document.addEventListener("click", (e) => {
        const popoverEls = container2.querySelectorAll("[data-popover]");
        let clickedInsidePopover = false;
        popoverEls.forEach((p) => {
          if (p.contains(e.target)) clickedInsidePopover = true;
        });
        const clickedTrigger = e.target.closest('[data-action="toggle-desc-length"]') || e.target.closest('[data-action="toggle-prompt-strategy"]');
        if (!clickedInsidePopover && !clickedTrigger) {
          closeAllPopovers();
        }
      });
      const modalOverlay = container2.querySelector('[data-modal="prompt-preview"]');
      const showPreviewBtn = container2.querySelector('[data-action="show-prompt-preview"]');
      const closePreviewBtn = container2.querySelector('[data-action="close-prompt-preview"]');
      if (showPreviewBtn && modalOverlay) {
        showPreviewBtn.addEventListener("click", () => {
          const seedKeywords = getEffectiveOptimizeSeedKeywords();
          const promptContent = promptBuilderService.buildOptimizePrompt({
            keywords: seedKeywords,
            targetKeywordCount: state.draft.optimizeKeywordCount,
            variantId: state.selectedOptimizePromptId
          });
          const contentEl = modalOverlay.querySelector('[data-field="prompt-preview-content"]');
          if (contentEl) contentEl.textContent = promptContent;
          modalOverlay.style.display = "flex";
        });
      }
      if (closePreviewBtn && modalOverlay) {
        closePreviewBtn.addEventListener("click", () => {
          modalOverlay.style.display = "none";
        });
      }
      if (modalOverlay) {
        modalOverlay.addEventListener("click", (e) => {
          if (e.target === modalOverlay) {
            modalOverlay.style.display = "none";
          }
        });
      }
      container2.querySelector('[data-action="generate-description"]')?.addEventListener("click", () => {
        void handleGenerateDescription();
      });
      container2.querySelector('[data-action="generate-keywords"]')?.addEventListener("click", () => {
        void handleGenerateKeywords();
      });
      container2.querySelector('[data-action="optimize-keywords"]')?.addEventListener("click", () => {
        void handleOptimizeKeywords();
      });
      container2.querySelector('[data-action="save"]')?.addEventListener("click", () => {
        void handleSave(false);
      });
      container2.querySelector('[data-action="save-as-new"]')?.addEventListener("click", () => {
        void handleSave(true);
      });
      container2.querySelector('[data-action="copy-description"]')?.addEventListener("click", () => {
        void handleCopyText(state.draft.description, "Description");
      });
      container2.querySelector('[data-action="copy-optimized"]')?.addEventListener("click", () => {
        const optimizedKeywords = mergeOptimizedKeywords(
          state.draft.optimizedPrimaryKeywords,
          state.draft.optimizedSecondaryPhraseKeywords
        );
        void handleCopyKeywordOutput(optimizedKeywords, "Optimized keywords");
      });
    };
    void loadRecord();
  };

  // js/components/LibraryItem.js
  var EDIT_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M384 224l-96-96 160-160 96 96-160 160zm-32 32L64 544 0 480 288 192l64 64z"/></svg>';
  var TRASH_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M448 160h-96v-32c0-17.6-14.4-32-32-32H192c-17.6 0-32 14.4-32 32v32H64v32h32v288c0 17.6 14.4 32 32 32h256c17.6 0 32-14.4 32-32V192h32v-32zm-224-32h96v32h-96v-32zm160 352H128V192h256v288z"/></svg>';
  var renderLibraryItem = (record) => {
    const keywordCount = record.optimizedPrimaryKeywords.length + record.optimizedSecondaryPhraseKeywords.length || record.generatedKeywords.length;
    return `
    <div class="section-card library-item" data-record-id="${escapeHtml(record.id)}">
      <div class="ion-card-header library-item-header">
        <div class="library-item-title-row">
          <div class="library-item-title-block">
            <div class="ion-card-title">${escapeHtml(record.assetTopic)}</div>
            <div class="ion-card-subtitle">
              ${keywordCount} keywords \u2022 Updated ${formatDateTime(record.updatedAt)}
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
        <div class="library-preview">${escapeHtml(record.description || "No description saved yet.")}</div>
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

  // js/pages/LibraryPage.js
  var mount4 = (container2) => {
    const state = {
      records: []
    };
    const render = () => {
      const { records } = state;
      container2.innerHTML = `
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
              ${records.length === 0 ? `<div class="section-card"><div class="ion-card-content">No saved metadata yet. Save a record from Metadata Builder.</div></div>` : records.map(renderLibraryItem).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
      bindEvents();
    };
    const bindEvents = () => {
      container2.querySelectorAll("[data-href]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          window.location.hash = e.currentTarget.dataset.href;
        });
      });
      container2.querySelectorAll(".library-item").forEach((item) => {
        const recordId = item.dataset.recordId;
        const record = state.records.find((r) => r.id === recordId);
        if (!record) return;
        item.querySelector('[data-action="edit"]').addEventListener("click", () => {
          window.location.hash = `#/builder/${record.id}`;
        });
        item.querySelector('[data-action="delete"]').addEventListener("click", () => {
          void confirmDelete(record);
        });
        item.querySelector('[data-action="copy-description"]').addEventListener("click", () => {
          void copyText(record.description, "Description copied to clipboard.");
        });
        item.querySelector('[data-action="copy-keywords"]').addEventListener("click", () => {
          void copyText(buildKeywordCopyText(record), "Keywords copied to clipboard.");
        });
      });
    };
    const showMessage = (message, color = "primary") => {
      showToast(message, color, 2500);
    };
    const loadRecords = async () => {
      state.records = await metadataService.list();
      render();
    };
    const copyText = async (value, successMessage) => {
      await navigator.clipboard.writeText(value);
      showMessage(successMessage, "success");
    };
    const buildKeywordCopyText = (record) => {
      const optimizedKeywords = [
        ...record.optimizedPrimaryKeywords,
        ...record.optimizedSecondaryPhraseKeywords
      ];
      return (optimizedKeywords.length > 0 ? optimizedKeywords : record.generatedKeywords).join(", ");
    };
    const confirmDelete = async (record) => {
      const role = await showConfirmAlert(
        "Delete library item?",
        `Delete "${record.assetTopic}" from the local library?`,
        [
          { text: "Cancel", role: "cancel" },
          { text: "Delete", role: "destructive" }
        ]
      );
      if (role === "destructive") {
        await metadataService.remove(record.id);
        await loadRecords();
        showMessage("Library item deleted.", "success");
      }
    };
    void loadRecords();
  };

  // js/router.js
  var routes = [
    { pattern: /^#\/home\/?$/, mount },
    { pattern: /^#\/settings\/?$/, mount: mount2 },
    { pattern: /^#\/builder\/([^/?#]+)\/?$/, mount: mount3 },
    { pattern: /^#\/builder\/?$/, mount: mount3 },
    { pattern: /^#\/library\/?$/, mount: mount4 },
    { pattern: /^#?\/?$/, redirect: "#/home" }
  ];
  var container = () => document.getElementById("root");
  var parseRoute = () => {
    const hash = window.location.hash || "";
    for (const route of routes) {
      const match = hash.match(route.pattern);
      if (!match) {
        continue;
      }
      if (route.redirect) {
        window.location.replace(route.redirect);
        return;
      }
      return { route, params: match.slice(1) };
    }
    window.location.replace("#/home");
  };
  var renderRoute = () => {
    const parsed = parseRoute();
    if (!parsed) {
      return;
    }
    const { route, params } = parsed;
    const target = container();
    target.innerHTML = "";
    route.mount(target, params);
  };
  var startRouter = () => {
    window.addEventListener("hashchange", renderRoute);
    if (!window.location.hash) {
      window.location.replace("#/home");
    } else {
      renderRoute();
    }
  };

  // js/app.js
  var bootstrap = async () => {
    try {
      const isDark = localStorage.getItem("dark-theme") === "true";
      document.body.classList.toggle("dark", isDark);
      await sqliteService.initialize();
      await settingsService.bootstrapDefaults();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to initialize app data.";
      showToast(message, "danger", 3e3);
    } finally {
      const bootLoading = document.getElementById("boot-loading-overlay");
      if (bootLoading) {
        bootLoading.remove();
      }
      startRouter();
    }
  };
  void bootstrap();
})();

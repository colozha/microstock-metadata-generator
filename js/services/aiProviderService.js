import { parseJsonResponse } from '../utils/jsonParser.js';
import { settingsService } from './settingsService.js';

const isLocalOllama = (setting) =>
  setting.providerName === 'Ollama' &&
  /localhost|127\.0\.0\.1/i.test(setting.endpointUrl.trim());

const sanitizeProviderError = (error) => {
  const fallback = 'The AI request failed. Check the provider settings and try again.';

  if (!(error instanceof Error)) {
    return fallback;
  }

  return error.message
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [hidden]')
    .replace(/[A-Za-z0-9_\-]{24,}/g, '[hidden]');
};

class AIProviderService {
  ensureSettingReady(setting) {
    if (!setting) {
      throw new Error('Select and save an active AI provider first.');
    }

    if (!setting.endpointUrl.trim()) {
      throw new Error('The active provider endpoint URL is required.');
    }

    if (!setting.modelName.trim()) {
      throw new Error('The active provider model name is required.');
    }

    if (!setting.apiKey.trim() && !isLocalOllama(setting)) {
      throw new Error('An API key is required for the active provider.');
    }

    return setting;
  }

  async getActiveSetting() {
    return this.ensureSettingReady(await settingsService.getActiveSetting());
  }

  buildRequest(setting, prompt) {
    const provider = setting.providerName;
    const endpoint = setting.endpointUrl.trim();

    if (provider === 'Gemini') {
      const baseEndpoint = endpoint.endsWith(':generateContent')
        ? endpoint
        : `${endpoint.replace(/\/$/, '')}/${setting.modelName.trim()}:generateContent`;

      return {
        url: `${baseEndpoint}?key=${encodeURIComponent(setting.apiKey.trim())}`,
        headers: {
          'Content-Type': 'application/json'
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

    if (provider === 'Claude') {
      return {
        url: endpoint,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': setting.apiKey.trim(),
          'anthropic-version': '2023-06-01'
        },
        body: {
          model: setting.modelName.trim(),
          max_tokens: 4096,
          messages: [{ role: 'user', content: prompt }]
        }
      };
    }

    if (provider === 'Ollama') {
      return {
        url: endpoint,
        headers: {
          'Content-Type': 'application/json'
        },
        body: {
          model: setting.modelName.trim(),
          stream: false,
          messages: [{ role: 'user', content: prompt }]
        }
      };
    }

    // OpenAI-compatible request shape for GPT, DeepSeek, Databytes, and most Custom setups.
    return {
      url: endpoint,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${setting.apiKey.trim()}`
      },
      body: {
        model: setting.modelName.trim(),
        temperature: 0.3,
        messages: [{ role: 'user', content: prompt }]
      }
    };
  }

  parseResponse(provider, payload) {
    if (provider === 'Gemini') {
      const candidate = payload?.candidates?.[0];
      return candidate?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
    }

    if (provider === 'Claude') {
      const content = payload?.content ?? [];
      return content
        .filter((item) => item.type === 'text' && typeof item.text === 'string')
        .map((item) => item.text)
        .join('');
    }

    if (provider === 'Ollama') {
      return payload?.message?.content ?? payload?.response ?? '';
    }

    return (
      payload?.choices?.[0]?.message?.content ??
      payload?.choices?.[0]?.text ??
      ''
    );
  }

  async sendPromptWithSetting(setting, prompt) {
    const request = this.buildRequest(setting, prompt);
    const response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.body)
    });

    if (!response.ok) {
      let detail = '';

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
      throw new Error('The AI provider returned an empty response.');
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
      const activeSetting = this.ensureSettingReady(setting ?? (await this.getActiveSetting()));
      const response = await this.sendPromptWithSetting(
        activeSetting,
        'Return valid JSON only: {"status":"ok"}'
      );

      const parsed = parseJsonResponse(response);
      if (parsed.status !== 'ok') {
        throw new Error('The provider responded, but the test response format was invalid.');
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
}

export const aiProviderService = new AIProviderService();

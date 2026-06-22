import { providerNames } from '../types/aiProviderTypes.js';
import { createTimestamp } from '../utils/dateUtils.js';
import { sqliteService } from './sqliteService.js';

const DEFAULT_PROVIDER_CONFIG = {
  GPT: {
    endpointUrl: 'https://api.openai.com/v1/chat/completions',
    modelName: 'gpt-5.5'
  },
  Gemini: {
    endpointUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    modelName: 'gemini-2.5-flash'
  },
  Claude: {
    endpointUrl: 'https://api.anthropic.com/v1/messages',
    modelName: 'claude-sonnet-4.5'
  },
  Groq: {
    endpointUrl: 'https://api.groq.com/openai/v1/chat/completions',
    modelName: 'llama-3.3-70b-versatile'
  },
  DeepSeek: {
    endpointUrl: 'https://api.deepseek.com/chat/completions',
    modelName: 'deepseek-chat'
  },
  Ollama: {
    endpointUrl: 'http://localhost:11434/api/chat',
    modelName: 'llama3.1'
  },
  Databytes: {
    endpointUrl: 'https://ai.databyte.co.id/v1/chat/completions',
    modelName: 'databyte-m1'
  },
  Custom: {
    endpointUrl: '',
    modelName: ''
  }
};

const createDefaultSetting = (providerName, overrides) => {
  const timestamp = createTimestamp();

  return {
    id: overrides?.id ?? providerName.toLowerCase(),
    providerName,
    endpointUrl: overrides?.endpointUrl ?? DEFAULT_PROVIDER_CONFIG[providerName].endpointUrl,
    apiKey: overrides?.apiKey ?? '',
    modelName: overrides?.modelName ?? DEFAULT_PROVIDER_CONFIG[providerName].modelName,
    isActive: overrides?.isActive ?? providerName === 'GPT',
    createdAt: overrides?.createdAt ?? timestamp,
    updatedAt: overrides?.updatedAt ?? timestamp
  };
};

class SettingsService {
  async bootstrapDefaults() {
    const existing = await sqliteService.getAiSettingRows();
    const byProvider = new Map(existing.map((setting) => [setting.providerName, setting]));

    const merged = providerNames.map((providerName) =>
      createDefaultSetting(providerName, byProvider.get(providerName))
    );

    const activeSettings = merged.filter((setting) => setting.isActive);
    const normalized = merged.map((setting) => ({
      ...setting,
      isActive: activeSettings.length === 0 ? setting.providerName === 'GPT' : activeSettings[0] === setting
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

    const updated = settings.map((setting) =>
      setting.providerName === input.providerName
        ? {
          ...setting,
          endpointUrl: input.endpointUrl.trim(),
          apiKey: input.apiKey.trim(),
          modelName: input.modelName.trim(),
          isActive: true,
          updatedAt: timestamp
        }
        : {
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
}

export const settingsService = new SettingsService();

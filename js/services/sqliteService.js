const DATABASE_NAME = 'metadata_builder';
const STORAGE_KEYS = {
  settings: 'metadata-builder-settings',
  library: 'metadata-builder-library'
};

class SQLiteService {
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
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) ?? '[]');
  }

  async replaceAiSettingRows(rows) {
    await this.initialize();
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(rows));
  }

  async getMetadataRows() {
    await this.initialize();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.library) ?? '[]');
  }

  async replaceMetadataRows(rows) {
    await this.initialize();
    localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(rows));
  }
}

export const sqliteService = new SQLiteService();

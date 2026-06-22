/**
 * app.js — Application bootstrap.
 * Merges src/App.tsx + src/main.tsx.
 * - Initializes SQLite/localStorage.
 * - Bootstraps default settings.
 * - Starts the hash router.
 */
import { settingsService } from './services/settingsService.js';
import { sqliteService } from './services/sqliteService.js';
import { showToast } from './utils/uiHelpers.js';
import { startRouter } from './router.js';

const bootstrap = async () => {
  try {
    const isDark = localStorage.getItem('dark-theme') === 'true';
    document.body.classList.toggle('dark', isDark);

    await sqliteService.initialize();
    await settingsService.bootstrapDefaults();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to initialize app data.';
    showToast(message, 'danger', 3000);
  } finally {
    const bootLoading = document.getElementById('boot-loading-overlay');
    if (bootLoading) {
      bootLoading.remove();
    }
    startRouter();
  }
};

void bootstrap();

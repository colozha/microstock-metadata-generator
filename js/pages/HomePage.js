/**
 * HomePage.js — Mount function (replaces HomePage.tsx).
 */
const MOON_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M264 480A232 232 0 0132 248c0-94 54-178.28 137.61-214.67a16 16 0 0121.06 21.06C181.07 76.43 176 104.66 176 136c0 110.28 89.72 200 200 200 31.34 0 59.57-5.07 81.61-14.67a16 16 0 0121.06 21.06C442.28 426 358 480 264 480z"/></svg>';
const SUN_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><circle cx="256" cy="256" r="96"/><path d="M256 48v32m0 352v32M48 256h32m352 0h32M108.9 108.9l22.6 22.6m272.8 272.8l22.6 22.6M403.1 108.9l-22.6 22.6M107.7 404.3l-22.6 22.6" stroke="currentColor" stroke-width="32" stroke-linecap="round" fill="none"/></svg>';
const SETTINGS_ICON_SVG = '<svg viewBox="0 0 512 512" fill="currentColor"><path d="M487.4 315.7l-42.6-24.6c4.3-23.2 4.3-47 0-70.2l42.6-24.6c4.9-2.8 7.1-8.6 5.5-14-11.1-35.6-30-67.8-54.7-94.6-3.8-4.1-10-5.1-14.8-2.3L380.8 110c-17.9-15.4-38.5-27.3-60.8-35.1V25.8c0-5.6-3.9-10.5-9.4-11.7-36.7-8.2-74.3-7.8-109.2 0-5.5 1.2-9.4 6.1-9.4 11.7V75c-22.3 7.8-42.9 19.7-60.8 35.1L88.7 85.1c-4.9-2.8-11-1.8-14.8 2.3-24.7 26.8-43.6 59-54.7 94.6-1.6 5.4.6 11.2 5.5 14l42.6 24.6c-4.3 23.2-4.3 47 0 70.2l-42.6 24.6c-4.9 2.8-7.1 8.6-5.5 14 11.1 35.6 30 67.8 54.7 94.6 3.8 4.1 10 5.1 14.8 2.3l42.6-24.6c17.9 15.4 38.5 27.3 60.8 35.1v49.2c0 5.6 3.9 10.5 9.4 11.7 36.7 8.2 74.3 7.8 109.2 0 5.5-1.2 9.4-6.1 9.4-11.7v-49.2c22.3-7.8 42.9-19.7 60.8-35.1l42.6 24.6c4.9 2.8 11 1.8 14.8-2.3 24.7-26.8 43.6-59 54.7-94.6 1.6-5.4-.6-11.2-5.5-14zM256 336c-44.1 0-80-35.9-80-80s35.9-80 80-80 80 35.9 80 80-35.9 80-80 80z"/></svg>';

export const mount = (container) => {
  container.innerHTML = `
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
    const isDark = document.body.classList.contains('dark');
    const wrapper = container.querySelector('.theme-icon-wrapper');
    if (wrapper) {
      wrapper.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
    }
  };

  updateThemeIcon();

  // Trigger entrance animations after initial layout to avoid stutter.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      container.querySelectorAll('.hero-section, .action-buttons, .features-section').forEach((el) => {
        el.classList.add('animate-in');
      });
    });
  });

  container.querySelector('[data-action="toggle-theme"]').addEventListener('click', () => {
    const nextDark = !document.body.classList.contains('dark');
    document.body.classList.toggle('dark', nextDark);
    localStorage.setItem('dark-theme', nextDark.toString());
    updateThemeIcon();
  });

  container.querySelectorAll('[data-href]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      window.location.hash = e.currentTarget.dataset.href;
    });
  });
};

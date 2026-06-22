/**
 * UI helpers: toast, alert, loading overlays (replaces Ionic controllers).
 */

export const showToast = (message, color = 'primary', duration = 2500) => {
  let container = document.querySelector('.ion-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'ion-toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `ion-toast color-${color}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
};

export const showLoading = (message = 'Working...') => {
  hideLoading();
  const overlay = document.createElement('div');
  overlay.className = 'ion-loading-overlay';
  overlay.id = 'ion-loading-overlay';
  overlay.innerHTML = `
    <div class="ion-loading-box">
      <div class="ion-loading-spinner"></div>
      <div class="ion-loading-message">${escapeHtml(message)}</div>
    </div>
  `;
  document.body.appendChild(overlay);
};

export const hideLoading = () => {
  const existing = document.getElementById('ion-loading-overlay');
  if (existing) {
    existing.remove();
  }
};

export const showConfirmAlert = (header, message, buttons) => {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'ion-alert-overlay';

    const buttonsHtml = (buttons ?? [
      { text: 'Cancel', role: 'cancel' },
      { text: 'OK', role: 'confirm' }
    ])
      .map((btn, index) => {
        const roleClass = btn.role === 'destructive' ? 'role-destructive' : '';
        return `<button type="button" class="ion-alert-button ${roleClass}" data-index="${index}">${escapeHtml(btn.text)}</button>`;
      })
      .join('');

    overlay.innerHTML = `
      <div class="ion-alert-box">
        ${header ? `<div class="ion-alert-header">${escapeHtml(header)}</div>` : ''}
        <div class="ion-alert-message">${escapeHtml(message ?? '')}</div>
        <div class="ion-alert-buttons">${buttonsHtml}</div>
      </div>
    `;

    document.body.appendChild(overlay);

    const close = (result) => {
      overlay.remove();
      resolve(result);
    };

    const btnElements = overlay.querySelectorAll('.ion-alert-button');
    const btnList = buttons ?? [
      { text: 'Cancel', role: 'cancel' },
      { text: 'OK', role: 'confirm' }
    ];
    btnElements.forEach((btnEl) => {
      btnEl.addEventListener('click', () => {
        const index = Number(btnEl.dataset.index);
        const clicked = btnList[index];
        close(clicked?.role ?? 'cancel');
      });
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        close('cancel');
      }
    });
  });
};

export const escapeHtml = (text) => {
  if (text == null) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * Auto-grow a textarea to fit content.
 */
export const autoGrow = (textarea) => {
  if (!textarea) return;
  textarea.style.height = 'auto';
  textarea.style.height = `${textarea.scrollHeight}px`;
};

/**
 * Escape attribute value for safe insertion into HTML attributes.
 */
export const escapeAttr = (text) => escapeHtml(text);

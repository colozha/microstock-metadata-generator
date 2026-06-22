/**
 * MetadataResultCard.js — Pure template function (replaces MetadataResultCard.tsx).
 * Returns an HTML string for a result card.
 */

export const renderMetadataResultCard = ({ title, subtitle = '', body = '' }) => {
  return `
    <div class="section-card">
      <div class="ion-card-header">
        <div class="ion-card-title">${title}</div>
        ${subtitle ? `<div class="ion-card-subtitle">${subtitle}</div>` : ''}
      </div>
      <div class="ion-card-content">${body}</div>
    </div>
  `;
};

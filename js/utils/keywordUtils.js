export const splitKeywords = (value) =>
  value
    .split(/[\n,]/g)
    .map((item) => item.trim())
    .filter(Boolean);

export const normalizeKeywordList = (value) => {
  const rawValues = Array.isArray(value) ? value : splitKeywords(value);
  const unique = new Set();

  for (const item of rawValues) {
    const normalized = item.trim().toLowerCase();
    if (normalized) {
      unique.add(normalized);
    }
  }

  return Array.from(unique);
};

export const countDuplicateKeywords = (value) => {
  const rawValues = Array.isArray(value) ? value : splitKeywords(value);
  const seen = new Set();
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

export const stringifyKeywordList = (keywords) => keywords.join('\n');

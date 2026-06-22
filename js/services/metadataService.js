import { createTimestamp } from '../utils/dateUtils.js';
import { normalizeKeywordList } from '../utils/keywordUtils.js';
import { sqliteService } from './sqliteService.js';

const parseKeywordReasonList = (value) => {
  try {
    const parsed = JSON.parse(value);
    return parsed
      .filter(
        (item) =>
          typeof item === 'object' &&
          item !== null &&
          'keyword' in item &&
          'reason' in item &&
          typeof item.keyword === 'string' &&
          typeof item.reason === 'string'
      )
      .map((item) => ({
        keyword: item.keyword.trim(),
        reason: item.reason.trim()
      }))
      .filter((item) => item.keyword && item.reason);
  } catch {
    return [];
  }
};

const parseStringList = (value) => {
  try {
    const parsed = JSON.parse(value);
    return parsed.filter((item) => typeof item === 'string').map((item) => item.trim());
  } catch {
    return [];
  }
};

const toRow = (record) => ({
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

const fromRow = (row) => ({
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

const createRecordFingerprint = (record) =>
  JSON.stringify({
    assetTopic: record.assetTopic.trim().toLowerCase(),
    description: record.description.trim().toLowerCase(),
    generatedKeywords: normalizeKeywordList(record.generatedKeywords)
  });

class MetadataService {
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
    const id =
      options?.saveAsNew || !record.id
        ? `metadata-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        : record.id;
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
    const existing = mode === 'replace' ? [] : await this.list();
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
}

export const metadataService = new MetadataService();

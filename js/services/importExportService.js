import { buildExportFileName, createTimestamp } from '../utils/dateUtils.js';
import { normalizeKeywordList } from '../utils/keywordUtils.js';

const isKeywordReasonArray = (value) =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.keyword === 'string' &&
      typeof item.reason === 'string'
  );

const isStringArray = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

class ImportExportService {
  buildExportJson(records) {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: createTimestamp(),
        records
      },
      null,
      2
    );
  }

  async exportLibrary(records) {
    const filename = buildExportFileName();
    const content = this.buildExportJson(records);

    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    return filename;
  }

  async readImportFile(file) {
    return file.text();
  }

  parseImportJson(text) {
    const parsed = JSON.parse(text);
    const rawRecords = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray(parsed.records)
        ? parsed.records
        : null;

    if (!rawRecords) {
      throw new Error('Invalid import file. Expected a JSON array or an export object with records.');
    }

    const records = rawRecords
      .map((item, index) => this.validateRecord(item, index))
      .filter((record) => record !== null);

    return {
      totalRecords: rawRecords.length,
      validRecords: records.length,
      skippedRecords: rawRecords.length - records.length,
      records
    };
  }

  validateRecord(value, index) {
    if (typeof value !== 'object' || value === null) {
      return null;
    }

    const record = value;
    if (typeof record.assetTopic !== 'string' || !record.assetTopic.trim()) {
      return null;
    }

    const timestamp = createTimestamp();

    return {
      id:
        typeof record.id === 'string' && record.id.trim()
          ? record.id
          : `imported-${Date.now()}-${index}`,
      assetTopic: record.assetTopic.trim(),
      description: typeof record.description === 'string' ? record.description.trim() : '',
      generatedKeywords: normalizeKeywordList(
        isStringArray(record.generatedKeywords) ? record.generatedKeywords : []
      ),
      optimizedPrimaryKeywords: normalizeKeywordList(
        isStringArray(record.optimizedPrimaryKeywords) ? record.optimizedPrimaryKeywords : []
      ),
      optimizedSecondaryPhraseKeywords: normalizeKeywordList(
        isStringArray(record.optimizedSecondaryPhraseKeywords)
          ? record.optimizedSecondaryPhraseKeywords
          : []
      ),
      topPriorityKeywords: isKeywordReasonArray(record.topPriorityKeywords)
        ? record.topPriorityKeywords
        : [],
      removedOrAvoidedKeywords: isKeywordReasonArray(record.removedOrAvoidedKeywords)
        ? record.removedOrAvoidedKeywords
        : [],
      strategySummary: isStringArray(record.strategySummary)
        ? record.strategySummary.map((item) => item.trim()).filter(Boolean)
        : [],
      providerName:
        typeof record.providerName === 'string' ? record.providerName : '',
      modelName: typeof record.modelName === 'string' ? record.modelName.trim() : '',
      createdAt:
        typeof record.createdAt === 'string' && record.createdAt
          ? record.createdAt
          : timestamp,
      updatedAt:
        typeof record.updatedAt === 'string' && record.updatedAt
          ? record.updatedAt
          : timestamp
    };
  }
}

export const importExportService = new ImportExportService();

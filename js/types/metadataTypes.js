/**
 * @typedef {Object} MetadataRecord
 * @property {string} id
 * @property {string} assetTopic
 * @property {string} description
 * @property {string[]} generatedKeywords
 * @property {string[]} optimizedPrimaryKeywords
 * @property {string[]} optimizedSecondaryPhraseKeywords
 * @property {import('./aiProviderTypes.js').KeywordReason[]} topPriorityKeywords
 * @property {import('./aiProviderTypes.js').KeywordReason[]} removedOrAvoidedKeywords
 * @property {string[]} strategySummary
 * @property {string|''} providerName
 * @property {string} modelName
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} MetadataRecordRow
 * @property {string} id
 * @property {string} asset_topic
 * @property {string} description
 * @property {string} generated_keywords_json
 * @property {string} optimized_primary_keywords_json
 * @property {string} optimized_secondary_phrase_keywords_json
 * @property {string} top_priority_keywords_json
 * @property {string} removed_or_avoided_keywords_json
 * @property {string} strategy_summary_json
 * @property {string} provider_name
 * @property {string} model_name
 * @property {string} created_at
 * @property {string} updated_at
 */

/**
 * @typedef {Object} BuilderDraft
 * @property {string} assetTopic
 * @property {string} descriptionNotes
 * @property {string} descriptionKeywords
 * @property {string} styleContextNote
 * @property {'short'|'medium'|'long'} descriptionLength
 * @property {string} description
 * @property {string} keywordNotes
 * @property {number} targetKeywordCount
 * @property {string[]} generatedKeywords
 * @property {import('./aiProviderTypes.js').KeywordReason[]} generatedKeywordPriorities
 * @property {string[]} generatedKeywordStrategySummary
 * @property {string} optimizeSeedKeywords
 * @property {number} optimizeKeywordCount
 * @property {string[]} optimizedPrimaryKeywords
 * @property {string[]} optimizedSecondaryPhraseKeywords
 * @property {import('./aiProviderTypes.js').KeywordReason[]} topPriorityKeywords
 * @property {import('./aiProviderTypes.js').KeywordReason[]} removedOrAvoidedKeywords
 * @property {string[]} strategySummary
 */

/**
 * @typedef {Object} ImportPreview
 * @property {number} totalRecords
 * @property {number} validRecords
 * @property {number} skippedRecords
 * @property {MetadataRecord[]} records
 */

export {};

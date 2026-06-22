/**
 * @typedef {Object} ProviderSetting
 * @property {string} id
 * @property {string} providerName
 * @property {string} endpointUrl
 * @property {string} apiKey
 * @property {string} modelName
 * @property {boolean} isActive
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} ProviderDefaults
 * @property {string} endpointUrl
 * @property {string} modelName
 */

/**
 * @typedef {Object} KeywordReason
 * @property {string} keyword
 * @property {string} reason
 */

/**
 * @typedef {Object} GenerateDescriptionResponse
 * @property {string} description
 */

/**
 * @typedef {Object} GenerateKeywordsResponse
 * @property {string[]} keywords
 * @property {KeywordReason[]} topPriorityKeywords
 * @property {string[]} strategySummary
 */

/**
 * @typedef {Object} OptimizeKeywordsResponse
 * @property {string[]} primaryKeywords
 * @property {string[]} secondaryPhraseKeywords
 * @property {KeywordReason[]} topPriorityKeywords
 * @property {KeywordReason[]} removedOrAvoidedKeywords
 * @property {string[]} strategySummary
 */

/** @type {string[]} */
export const providerNames = [
  'GPT',
  'Gemini',
  'Claude',
  'Groq',
  'DeepSeek',
  'Ollama',
  'Databytes',
  'Custom'
];

import { buildGenerateDescriptionPrompt } from '../prompts/generateDescriptionPrompt.js';
import { buildGenerateKeywordsPrompt } from '../prompts/generateKeywordsPrompt.js';
import {
  buildOptimizeKeywordsPromptEnhanced,
  buildOptimizeKeywordsPromptOriginal
} from '../prompts/optimizeKeywordsPrompt.js';

export const DEFAULT_OPTIMIZE_PROMPT_VARIANT_ID = 'original';

const optimizePromptOptions = [
  {
    id: 'original',
    label: 'Original Optimize Prompt',
    buildPrompt: buildOptimizeKeywordsPromptOriginal
  },
  {
    id: 'enhanced',
    label: 'Enhanced Optimize Prompt',
    buildPrompt: buildOptimizeKeywordsPromptEnhanced
  }
];

class PromptBuilderService {
  buildDescriptionPrompt = buildGenerateDescriptionPrompt;
  buildKeywordsPrompt = buildGenerateKeywordsPrompt;

  getOptimizePromptOptions() {
    return optimizePromptOptions.map(({ id, label }) => ({ id, label }));
  }

  buildOptimizePrompt(input) {
    const selected =
      optimizePromptOptions.find((option) => option.id === input.variantId) ??
      optimizePromptOptions[0];

    return selected.buildPrompt(input);
  }
}

export const promptBuilderService = new PromptBuilderService();

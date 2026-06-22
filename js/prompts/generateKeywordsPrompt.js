export const buildGenerateKeywordsPrompt = (input) => `You are a professional microstock keyword researcher and metadata specialist.

Generate high-quality English keywords for a digital asset intended for microstock marketplaces.

The goal is to improve discoverability inside microstock search engines, not traditional Google SEO.

INPUT:
Asset topic:
${input.assetTopic}

Description:
${input.description ?? ''}

Notes:
${input.notes ?? ''}

Target keyword count:
${input.targetKeywordCount}

KEYWORD RULES:

* Generate exactly ${input.targetKeywordCount} keywords.
* Use English only.
* Use lowercase unless absolutely necessary.
* Sort keywords from most important to least important.
* Prioritize single-word keywords whenever possible.
* At least 80% of keywords must be single-word keywords.
* No more than 20% may be multi-word phrase keywords.
* Use phrase keywords only when they have strong commercial buyer intent.
* Avoid long-tail phrases.
* Avoid sentence-like keywords.
* Avoid duplicates.
* Avoid misleading, irrelevant, weak, or spammy keywords.
* Avoid trademarks, brand names, celebrities, fictional characters, copyrighted entities, and protected terms.
* Do not include platform names as keywords.
* Do not include hashtags.
* Do not invent fake search volume numbers.
* Use estimated marketplace behavior based on common microstock search patterns.

PRIORITY ORDER:

1. Core subject keywords
2. Closely related object keywords
3. Commercial buyer intent keywords
4. Use-case keywords
5. Industry keywords
6. Supporting concept keywords
7. Niche keywords
8. Seasonal keywords only if strongly relevant

OUTPUT FORMAT:
Return valid JSON only.
Do not use markdown.

JSON schema:
{
  "keywords": ["keyword"],
  "topPriorityKeywords": [
    {
      "keyword": "keyword",
      "reason": "short explanation"
    }
  ],
  "strategySummary": ["short strategy point"]
}

OUTPUT RULES:

* keywords must contain exactly ${input.targetKeywordCount} items.
* topPriorityKeywords must contain exactly 10 items.
* strategySummary must contain 3 to 5 short points.
* Do not include commas inside individual keyword strings.`;

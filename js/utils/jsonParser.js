export const extractJsonString = (value) => {
  const trimmed = value.trim();

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return trimmed;
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  throw new Error('The AI response did not contain valid JSON.');
};

export const parseJsonResponse = (value) => {
  try {
    return JSON.parse(extractJsonString(value));
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : 'Unable to parse JSON response.'
    );
  }
};

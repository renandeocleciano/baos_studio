export function isGptImageModel(model: string): boolean {
  return model.toLowerCase().startsWith('gpt-image');
}

export function supportsOpenAiResponseFormat(model: string): boolean {
  const normalized = model.toLowerCase();
  return normalized.startsWith('dall-e-');
}

export function buildOpenAiImageRequestBody(
  model: string,
  prompt: string,
): Record<string, unknown> {
  if (isGptImageModel(model)) {
    return {
      model,
      prompt,
      n: 1,
      size: '1024x1536',
      quality: 'high',
      output_format: 'png',
    };
  }

  if (model.toLowerCase().startsWith('dall-e-3')) {
    return {
      model,
      prompt,
      n: 1,
      size: '1024x1792',
      response_format: 'b64_json',
    };
  }

  if (model.toLowerCase().startsWith('dall-e-2')) {
    return {
      model,
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    };
  }

  // Unknown/new models: omit response_format (gpt-image style defaults).
  return {
    model,
    prompt,
    n: 1,
    size: '1024x1536',
    quality: 'high',
    output_format: 'png',
  };
}

export function buildOpenAiImageRequestBodyWithoutResponseFormat(
  model: string,
  prompt: string,
): Record<string, unknown> {
  const body = buildOpenAiImageRequestBody(model, prompt);
  const { response_format: _removed, ...rest } = body;
  return rest;
}

export function isOpenAiResponseFormatError(payload: {
  error?: { param?: string; code?: string; message?: string };
}): boolean {
  const param = payload.error?.param;
  const message = payload.error?.message ?? '';
  return (
    param === 'response_format' ||
    message.includes("Unknown parameter: 'response_format'") ||
    message.includes('Unknown parameter: "response_format"')
  );
}

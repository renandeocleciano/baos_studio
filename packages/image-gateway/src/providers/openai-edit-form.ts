import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { isGptImageModel } from './openai-image-request';

function mimeTypeForPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function buildOpenAiEditFormData(input: {
  model: string;
  prompt: string;
  referencePaths: string[];
  size?: string;
}): Promise<FormData> {
  const form = new FormData();
  form.append('model', input.model);
  form.append('prompt', input.prompt);
  form.append('size', input.size ?? '1024x1536');
  if (isGptImageModel(input.model)) {
    form.append('quality', 'high');
  }

  for (const referencePath of input.referencePaths.slice(0, 10)) {
    const buffer = await readFile(referencePath);
    const blob = new Blob([buffer], { type: mimeTypeForPath(referencePath) });
    form.append('image[]', blob, basename(referencePath));
  }

  return form;
}

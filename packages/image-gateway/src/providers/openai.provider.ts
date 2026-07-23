import { basename } from 'node:path';
import type { ImageGenerationInput, ImageGenerationProvider, ImageGenerationResult } from '../image-provider';
import { resolveReferenceImages } from '../image-provider';
import { resolveProviderImage } from '../resolve-image-buffer';
import { summarizeOpenAiImageResponse } from '../safe-response-log';
import {
  buildOpenAiImageRequestBody,
  buildOpenAiImageRequestBodyWithoutResponseFormat,
  isGptImageModel,
  isOpenAiResponseFormatError,
} from './openai-image-request';
import { buildOpenAiEditFormData } from './openai-edit-form';

interface OpenAiImageResponse {
  created?: number;
  data?: Array<{ b64_json?: string; url?: string; revised_prompt?: string }>;
  error?: { message?: string; type?: string; code?: string; param?: string };
}

export class OpenAiImageProvider implements ImageGenerationProvider {
  readonly name = 'openai';

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult> {
    const references = resolveReferenceImages(input);
    const prompt = input.negativePrompt
      ? `${input.prompt}\n\nAvoid: ${input.negativePrompt}`
      : input.prompt;

    if (references.length > 0 && isGptImageModel(this.model)) {
      return this.generateWithReferences(prompt, references.map((ref) => ref.path));
    }

    return this.generateFromPrompt(prompt, references.length);
  }

  private async generateWithReferences(
    prompt: string,
    referencePaths: string[],
  ): Promise<ImageGenerationResult> {
    const form = await buildOpenAiEditFormData({
      model: this.model,
      prompt,
      referencePaths,
      size: '1024x1536',
    });

    const response = await this.fetchImpl('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: form,
    });

    const payload = (await response.json()) as OpenAiImageResponse;
    const safeResponseSummary = {
      ...summarizeOpenAiImageResponse(payload),
      requestModel: this.model,
      requestEndpoint: 'images/edits',
      referenceImagesSent: referencePaths.length,
      referenceImagePaths: referencePaths.map((path) => basename(path)),
    };

    if (!response.ok) {
      throw new Error(payload.error?.message ?? `OpenAI image edit failed (${response.status})`);
    }

    return this.toResult(payload, prompt, safeResponseSummary, 'base64');
  }

  private async generateFromPrompt(
    prompt: string,
    referenceCount: number,
  ): Promise<ImageGenerationResult> {
    let requestBody = buildOpenAiImageRequestBody(this.model, prompt);
    let response = await this.postGeneration(requestBody);
    let payload = (await response.json()) as OpenAiImageResponse;

    if (!response.ok && isOpenAiResponseFormatError(payload)) {
      requestBody = buildOpenAiImageRequestBodyWithoutResponseFormat(this.model, prompt);
      response = await this.postGeneration(requestBody);
      payload = (await response.json()) as OpenAiImageResponse;
    }

    const safeResponseSummary = {
      ...summarizeOpenAiImageResponse(payload),
      requestModel: this.model,
      requestSize: requestBody.size,
      requestUsesResponseFormat: 'response_format' in requestBody,
      requestEndpoint: 'images/generations',
      referenceImagesSent: referenceCount,
    };

    if (!response.ok) {
      throw new Error(payload.error?.message ?? `OpenAI image generation failed (${response.status})`);
    }

    return this.toResult(payload, prompt, safeResponseSummary, 'base64');
  }

  private async toResult(
    payload: OpenAiImageResponse,
    prompt: string,
    safeResponseSummary: Record<string, unknown>,
    providerResponseType: 'base64' | 'url',
  ): Promise<ImageGenerationResult> {
    const first = payload.data?.[0];
    if (!first) {
      throw new Error('OpenAI image generation returned no image entries');
    }

    const resolved = await resolveProviderImage({
      base64: first.b64_json,
      url: first.url,
      safeResponseSummary,
      fetchImpl: this.fetchImpl,
    });

    return {
      imageBuffer: resolved.imageBuffer,
      mimeType: 'application/octet-stream',
      provider: this.name,
      model: this.model,
      revisedPrompt: first.revised_prompt ?? prompt,
      providerResponseType: resolved.providerResponseType ?? providerResponseType,
      safeResponseSummary: resolved.safeResponseSummary,
    };
  }

  private postGeneration(body: Record<string, unknown>): Promise<Response> {
    return this.fetchImpl('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }
}

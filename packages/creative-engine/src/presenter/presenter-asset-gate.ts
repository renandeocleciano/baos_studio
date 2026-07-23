import { access, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  generateValidatedImage,
  validateImageBuffer,
  type ImageGenerationProvider,
} from '@baos/image-gateway';
import type { PresenterDataset } from './presenter-dataset-loader';

/** @deprecated use visual memory path under presenter storageDir */
export const PRESENTER_GENERATED_SUBDIR = 'memory/generated';

export class PresenterAssetGateError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = 'PresenterAssetGateError';
  }
}

export interface PresenterAssetGateResult {
  presenterEnabled: true;
  presenterAssetPath: string;
  presenterGenerated: boolean;
  presenterReused: boolean;
  presenterGenerationTime: string | null;
}

export type PresenterAssetGateLogger = (
  message: string,
  context?: Record<string, unknown>,
) => void;

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function presenterMemoryDirs(dataset: PresenterDataset): {
  generatedDir: string;
  approvedDir: string;
} {
  const memory = dataset.profile.visualMemory;
  return {
    generatedDir: join(dataset.storageDir, memory.generatedPath),
    approvedDir: join(dataset.storageDir, memory.approvedPath),
  };
}

async function listGeneratedAssets(...directories: string[]): Promise<string[]> {
  const paths: string[] = [];

  for (const directory of directories) {
    try {
      const entries = await readdir(directory, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const extension = entry.name.toLowerCase().slice(entry.name.lastIndexOf('.'));
        if (IMAGE_EXTENSIONS.has(extension)) {
          paths.push(join(directory, entry.name));
        }
      }
    } catch {
      // directory may not exist yet
    }
  }

  return paths;
}

async function validateAssetFile(absolutePath: string): Promise<void> {
  try {
    await access(absolutePath);
  } catch {
    throw new PresenterAssetGateError(
      `Presenter asset file not found after save: ${absolutePath}`,
      'PRESENTER_ASSET_NOT_WRITTEN',
    );
  }

  const fileBuffer = await readFile(absolutePath);
  const validation = validateImageBuffer(fileBuffer);
  if (validation.validationStatus !== 'passed') {
    throw new PresenterAssetGateError(
      validation.validationError ?? 'Presenter asset failed image validation',
      'PRESENTER_ASSET_INVALID',
    );
  }
}

function buildPresenterAssetPrompt(dataset: PresenterDataset): string {
  const defaults = dataset.profile.defaults;
  return [
    'Editorial influencer cutout for Box Aberto motorsport media compositing.',
    `Subject: ${dataset.profile.displayName} — Brazilian motorsport creator who shares analysis on social media.`,
    'Use the provided official identity reference images with maximum facial fidelity.',
    `Expression: ${defaults.expression}. Pose: ${defaults.pose}. Outfit: ${defaults.outfit}.`,
    `Environment: ${defaults.environment}, clean neutral background for compositing.`,
    'Medium shot, person only, generous negative space for editorial layout.',
    'Authentic creator energy — not a TV news anchor, not a corporate presenter.',
    'No text, no logo, no watermark, no captions.',
    'Photorealistic, premium editorial quality, ready for carousel compositing.',
  ].join('\n');
}

export async function ensurePresenterEditorialAsset(input: {
  dataset: PresenterDataset;
  imageProvider: ImageGenerationProvider;
  log?: PresenterAssetGateLogger;
}): Promise<PresenterAssetGateResult> {
  const log = input.log ?? (() => undefined);
  const { generatedDir, approvedDir } = presenterMemoryDirs(input.dataset);

  await mkdir(generatedDir, { recursive: true });
  await mkdir(approvedDir, { recursive: true });

  log('procurando asset existente…', { generatedDir, approvedDir });

  const reuseDirs =
    input.dataset.profile.visualMemory.useApprovedAsFutureReferences
      ? [approvedDir, generatedDir]
      : [generatedDir];

  const existing = await listGeneratedAssets(...reuseDirs);
  if (existing.length > 0) {
    const sorted = await Promise.all(
      existing.map(async (path) => ({
        path,
        mtime: (await stat(path)).mtimeMs,
      })),
    );
    sorted.sort((left, right) => right.mtime - left.mtime);
    const candidate = sorted[0]!.path;

    try {
      await validateAssetFile(candidate);
      log('asset encontrado', { path: candidate });
      return {
        presenterEnabled: true,
        presenterAssetPath: candidate,
        presenterGenerated: false,
        presenterReused: true,
        presenterGenerationTime: null,
      };
    } catch (error) {
      log('asset existente inválido, gerando novo', {
        path: candidate,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (input.dataset.identityReferencePaths.length === 0) {
    throw new PresenterAssetGateError(
      'Cannot generate presenter asset without official identity references',
      'PRESENTER_IDENTITY_REFS_MISSING',
    );
  }

  log('gerando novo asset', {
    provider: input.imageProvider.name,
    identityReferences: input.dataset.identityReferencePaths.length,
    targetDir: generatedDir,
  });

  const generationStarted = Date.now();
  let generation;
  try {
    generation = await generateValidatedImage(input.imageProvider, {
      prompt: buildPresenterAssetPrompt(input.dataset),
      negativePrompt:
        'text, logo, watermark, wrong person, inconsistent face, blurry, low quality, cartoon, news anchor, TV studio desk',
      aspectRatio: '4:5',
      referenceImages: input.dataset.identityReferencePaths.map((path) => ({
        path,
        role: 'presenter_identity',
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PresenterAssetGateError(
      `Presenter asset generation failed: ${message}`,
      'PRESENTER_ASSET_GENERATION_FAILED',
    );
  }

  const fileName = `maya-editorial-asset-${generationStarted}.png`;
  const absolutePath = join(generatedDir, fileName);

  log('salvando asset', { path: absolutePath });
  await writeFile(absolutePath, generation.imageBuffer);
  await validateAssetFile(absolutePath);

  const presenterGenerationTime = new Date().toISOString();
  log('asset salvo com sucesso', {
    path: absolutePath,
    width: generation.width,
    height: generation.height,
    bytes: generation.fileSizeBytes,
  });

  return {
    presenterEnabled: true,
    presenterAssetPath: absolutePath,
    presenterGenerated: true,
    presenterReused: false,
    presenterGenerationTime,
  };
}

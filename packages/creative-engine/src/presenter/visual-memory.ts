import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { PresenterStrategy } from '@baos/domain';
import type { PresenterVisualMemory } from '../presenter/presenter-dataset-loader';

export interface VisualMemoryEntry {
  imageId: string;
  slideIndex: number;
  editorialPackageId: string;
  prompt: string;
  provider: string;
  sourceReferences: string[];
  presenterReferences: string[];
  referenceImages: string[];
  presenterStrategy: PresenterStrategy;
  expression: string | null;
  pose: string | null;
  placement: string | null;
  generatedImagePath: string;
  createdAt: string;
  status: 'generated' | 'approved' | 'rejected';
  relativePath: string;
}

export async function savePresenterVisualMemory(input: {
  storageDir: string;
  visualMemory: PresenterVisualMemory;
  imageBuffer: Buffer;
  slideIndex: number;
  editorialPackageId: string;
  prompt: string;
  provider: string;
  sourceReferences: string[];
  presenterReferences: string[];
  presenterStrategy: PresenterStrategy;
  referenceImages: string[];
}): Promise<{ imageId: string; relativePath: string; metadataPath: string }> {
  const imageId = randomUUID();
  const generatedDir = join(input.storageDir, input.visualMemory.generatedPath);
  const metadataDir = join(input.storageDir, input.visualMemory.metadataPath);
  await mkdir(generatedDir, { recursive: true });
  await mkdir(metadataDir, { recursive: true });

  const fileName = `${input.editorialPackageId}-slide-${input.slideIndex}-${imageId}.png`;
  const absoluteImagePath = join(generatedDir, fileName);
  await writeFile(absoluteImagePath, input.imageBuffer);

  const relativePath = join(input.visualMemory.generatedPath, fileName);

  const entry: VisualMemoryEntry = {
    imageId,
    slideIndex: input.slideIndex,
    editorialPackageId: input.editorialPackageId,
    prompt: input.prompt,
    provider: input.provider,
    sourceReferences: input.sourceReferences,
    presenterReferences: input.presenterReferences,
    referenceImages: input.referenceImages,
    presenterStrategy: input.presenterStrategy,
    expression: input.presenterStrategy.expression,
    pose: input.presenterStrategy.pose,
    placement: input.presenterStrategy.placement,
    generatedImagePath: relativePath,
    createdAt: new Date().toISOString(),
    status: 'generated',
    relativePath,
  };

  const metadataPath = join(metadataDir, `${imageId}.json`);
  await writeFile(metadataPath, JSON.stringify(entry, null, 2), 'utf8');

  return {
    imageId,
    relativePath,
    metadataPath,
  };
}

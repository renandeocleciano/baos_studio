import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { validateImageBuffer } from '@baos/image-gateway';
import { buildFinalSlideRelativePath, CAROUSEL_HEIGHT, CAROUSEL_WIDTH } from '../paths';

export interface PassthroughSlideInput {
  packageId: string;
  slideIndex: number;
  storageRoot: string;
  sourceAbsolutePath: string;
}

export async function passthroughFinalSlide(input: PassthroughSlideInput): Promise<{
  relativePath: string;
  width: number;
  height: number;
}> {
  const relativePath = buildFinalSlideRelativePath(input.packageId, input.slideIndex);
  const absolutePath = join(input.storageRoot, relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });

  const resized = await sharp(input.sourceAbsolutePath)
    .resize(CAROUSEL_WIDTH, CAROUSEL_HEIGHT, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();

  const validation = validateImageBuffer(resized);
  if (validation.validationStatus !== 'passed') {
    throw new Error(validation.validationError ?? 'Passthrough slide failed validation');
  }

  await writeFile(absolutePath, resized);

  return {
    relativePath,
    width: validation.width ?? CAROUSEL_WIDTH,
    height: validation.height ?? CAROUSEL_HEIGHT,
  };
}

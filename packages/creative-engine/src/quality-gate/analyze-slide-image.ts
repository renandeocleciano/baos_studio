import sharp from 'sharp';
import type { PresenterPlacement } from '@baos/domain';

/** Heuristic scan for Box Aberto red (#E10600) in image buffers without full decode. */
export function detectRedPresenceInImage(
  buffer: Buffer,
  primaryColor = '#E10600',
): { detected: boolean; redPixelHits: number } {
  const target = parseHexColor(primaryColor);
  let hits = 0;

  for (let index = 0; index < buffer.length - 2; index += 3) {
    const red = buffer[index]!;
    const green = buffer[index + 1]!;
    const blue = buffer[index + 2]!;

    if (isBoxAbertoRed(red, green, blue, target)) {
      hits += 1;
      if (hits > 80) {
        return { detected: true, redPixelHits: hits };
      }
    }
  }

  return { detected: hits > 40, redPixelHits: hits };
}

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace('#', '');
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function isBoxAbertoRed(
  red: number,
  green: number,
  blue: number,
  target: { r: number; g: number; b: number },
): boolean {
  if (red < 160 || green > 90 || blue > 90) return false;

  const distance =
    Math.abs(red - target.r) + Math.abs(green - target.g) + Math.abs(blue - target.b);

  return distance < 120 || (red > 200 && green < 50 && blue < 50);
}

function isSkinTone(red: number, green: number, blue: number): boolean {
  if (red < 60 || green < 40 || blue < 20) return false;
  if (red <= green || red <= blue) return false;
  const rg = red - green;
  const rb = red - blue;
  return rg > 15 && rb > 15 && red < 245 && green < 220;
}

function presenterRegion(
  width: number,
  height: number,
  placement: PresenterPlacement | null,
): { left: number; top: number; width: number; height: number } {
  const regionWidth = Math.max(1, Math.round(width * 0.35));
  const regionHeight = Math.max(1, Math.round(height * 0.45));

  switch (placement) {
    case 'left':
    case 'bottom-left':
      return { left: 0, top: height - regionHeight, width: regionWidth, height: regionHeight };
    case 'center':
      return {
        left: Math.round((width - regionWidth) / 2),
        top: Math.round((height - regionHeight) / 2),
        width: regionWidth,
        height: regionHeight,
      };
    case 'top-right':
      return { left: width - regionWidth, top: 0, width: regionWidth, height: regionHeight };
    case 'right':
    case 'bottom-right':
    default:
      return { left: width - regionWidth, top: height - regionHeight, width: regionWidth, height: regionHeight };
  }
}

/** Heuristic scan for skin-tone dominance across the full frame and center region. */
export async function estimatePresenterDominanceInSlide(
  buffer: Buffer,
): Promise<{ dominanceScore: number; centerDominanceScore: number; sampledPixels: number }> {
  const image = sharp(buffer);
  const metadata = await image.metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width === 0 || height === 0) {
    return { dominanceScore: 0, centerDominanceScore: 0, sampledPixels: 0 };
  }

  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  const sampledPixels = data.length / channels;

  let skinPixelHits = 0;
  let centerSkinHits = 0;
  const centerLeft = Math.round(width * 0.25);
  const centerRight = Math.round(width * 0.75);
  const centerTop = Math.round(height * 0.2);
  const centerBottom = Math.round(height * 0.8);

  for (let pixelIndex = 0; pixelIndex < sampledPixels; pixelIndex += 1) {
    const index = pixelIndex * channels;
    const red = data[index]!;
    const green = data[index + 1]!;
    const blue = data[index + 2]!;
    if (!isSkinTone(red, green, blue)) continue;

    skinPixelHits += 1;
    const x = pixelIndex % width;
    const y = Math.floor(pixelIndex / width);
    if (x >= centerLeft && x <= centerRight && y >= centerTop && y <= centerBottom) {
      centerSkinHits += 1;
    }
  }

  const centerPixels =
    Math.max(1, centerRight - centerLeft + 1) * Math.max(1, centerBottom - centerTop + 1);

  return {
    dominanceScore: sampledPixels > 0 ? skinPixelHits / sampledPixels : 0,
    centerDominanceScore: centerSkinHits / centerPixels,
    sampledPixels,
  };
}

export async function detectPresenterPresenceInSlide(
  buffer: Buffer,
  placement: PresenterPlacement | null = 'bottom-right',
): Promise<{ detected: boolean; skinPixelHits: number; sampledPixels: number }> {
  const image = sharp(buffer);
  const metadata = await image.metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width === 0 || height === 0) {
    return { detected: false, skinPixelHits: 0, sampledPixels: 0 };
  }

  const region = presenterRegion(width, height, placement);
  const { data, info } = await image
    .extract(region)
    .raw()
    .toBuffer({ resolveWithObject: true });

  let skinPixelHits = 0;
  const channels = info.channels;
  const sampledPixels = data.length / channels;

  for (let index = 0; index < data.length; index += channels) {
    const red = data[index]!;
    const green = data[index + 1]!;
    const blue = data[index + 2]!;
    if (isSkinTone(red, green, blue)) {
      skinPixelHits += 1;
    }
  }

  const ratio = sampledPixels > 0 ? skinPixelHits / sampledPixels : 0;
  return {
    detected: ratio > 0.018,
    skinPixelHits,
    sampledPixels,
  };
}

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import type { SlideComposition } from '@baos/domain';
import { buildInfographicSvg } from '../infographic/build-infographic-svg';
import { CAROUSEL_HEIGHT, CAROUSEL_WIDTH } from '../paths';

export interface RenderSlideInput {
  packageId: string;
  slideIndex: number;
  composition: SlideComposition;
  storageRoot: string;
  visualPath?: string;
  sourceImagePath?: string;
  slideNumber: number;
  totalSlides: number;
}

function buildTextOverlaySvg(composition: SlideComposition, slideNumber: number, totalSlides: number): string {
  const headline = composition.textBlocks.find((block) => block.role === 'headline')?.text ?? '';
  const body = composition.textBlocks.find((block) => block.role === 'body')?.text ?? '';
  const textX = composition.layoutType.includes('LEFT') ? 520 : 80;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${CAROUSEL_WIDTH}" height="${CAROUSEL_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="overlay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.72"/>
    </linearGradient>
  </defs>
  <rect x="0" y="700" width="${CAROUSEL_WIDTH}" height="650" fill="url(#overlay)"/>
  <text x="${textX}" y="980" fill="#FFFFFF" font-size="52" font-family="Arial, sans-serif" font-weight="700">${escapeXml(headline.slice(0, 80))}</text>
  <text x="${textX}" y="1060" fill="#E5E7EB" font-size="30" font-family="Arial, sans-serif">${wrapText(body, 42)}</text>
  <text x="80" y="1280" fill="#FFFFFF" font-size="28" font-family="Arial, sans-serif" font-weight="700">BOX ABERTO</text>
  <text x="920" y="1280" fill="#D1D5DB" font-size="24" font-family="Arial, sans-serif">${slideNumber}/${totalSlides}</text>
</svg>`;
}

function wrapText(text: string, maxChars: number): string {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
    if (lines.length >= 3) break;
  }
  if (current && lines.length < 3) lines.push(current);
  return lines.map((line, index) => `<tspan x="0" dy="${index === 0 ? 0 : 36}">${escapeXml(line)}</tspan>`).join('');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadBackground(input: RenderSlideInput): Promise<sharp.Sharp> {
  if (input.composition.generationMode === 'SVG_INFOGRAPHIC') {
    const svg = buildInfographicSvg(input.composition);
    return sharp(Buffer.from(svg)).resize(CAROUSEL_WIDTH, CAROUSEL_HEIGHT);
  }

  if (input.sourceImagePath) {
    return sharp(input.sourceImagePath).resize(CAROUSEL_WIDTH, CAROUSEL_HEIGHT, { fit: 'cover' });
  }

  if (input.visualPath) {
    return sharp(input.visualPath).resize(CAROUSEL_WIDTH, CAROUSEL_HEIGHT, { fit: 'cover' });
  }

  return sharp({
    create: {
      width: CAROUSEL_WIDTH,
      height: CAROUSEL_HEIGHT,
      channels: 3,
      background: { r: 11, g: 18, b: 32 },
    },
  });
}

export async function renderFinalSlide(input: RenderSlideInput): Promise<{
  absolutePath: string;
  relativePath: string;
  width: number;
  height: number;
}> {
  const relativePath = `generated/editorial-packages/${input.packageId}/final/${input.slideIndex}.png`;
  const absolutePath = join(input.storageRoot, relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });

  const base = await loadBackground(input);
  const overlaySvg = Buffer.from(
    buildTextOverlaySvg(input.composition, input.slideNumber, input.totalSlides),
  );

  let pipeline = base.composite([{ input: overlaySvg, top: 0, left: 0 }]);

  if (input.visualPath && input.sourceImagePath && input.composition.layoutType === 'SPLIT_SOURCE_AND_PRESENTER') {
    const presenter = await sharp(input.visualPath)
      .resize(Math.floor(CAROUSEL_WIDTH * 0.42), CAROUSEL_HEIGHT, { fit: 'inside' })
      .toBuffer();
    pipeline = sharp(await base.toBuffer()).composite([
      { input: await sharp(input.sourceImagePath).resize(CAROUSEL_WIDTH, CAROUSEL_HEIGHT, { fit: 'cover' }).toBuffer(), top: 0, left: 0 },
      { input: presenter, top: 120, left: 40 },
      { input: overlaySvg, top: 0, left: 0 },
    ]);
  }

  const output = await pipeline.png().toBuffer();
  await writeFile(absolutePath, output);

  return {
    absolutePath,
    relativePath,
    width: CAROUSEL_WIDTH,
    height: CAROUSEL_HEIGHT,
  };
}

import type { SlideComposition } from '@baos/domain';

export function buildInfographicSvg(composition: SlideComposition): string {
  const title = composition.textBlocks.find((block) => block.role === 'headline')?.text ?? 'Race context';
  const body = composition.textBlocks.find((block) => block.role === 'body')?.text ?? '';

  const labels = body
    .split(/[.!?]/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 3);

  const labelSvg = labels
    .map((label, index) => {
      const y = 420 + index * 120;
      return `
        <rect x="120" y="${y}" width="840" height="72" rx="12" fill="#111827" opacity="0.88"/>
        <text x="150" y="${y + 46}" fill="#F9FAFB" font-size="30" font-family="Arial, sans-serif">${escapeXml(label.slice(0, 48))}</text>
        <polygon points="980,${y + 36} 1010,${y + 18} 1010,${y + 54}" fill="#E10600"/>
      `;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B1220"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <text x="80" y="180" fill="#F9FAFB" font-size="54" font-family="Arial, sans-serif" font-weight="700">${escapeXml(title.slice(0, 60))}</text>
  <line x1="80" y1="220" x2="420" y2="220" stroke="#E10600" stroke-width="6"/>
  ${labelSvg}
  <text x="80" y="1260" fill="#9CA3AF" font-size="24" font-family="Arial, sans-serif">Programmatic infographic — no invented metrics</text>
</svg>`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

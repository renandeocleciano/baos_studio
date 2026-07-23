import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { BrandSystem } from '@baos/domain';

export const DEFAULT_BOX_ABERTO_BRAND_SYSTEM: BrandSystem = {
  brand: {
    name: 'Box Aberto',
    primaryColor: '#E10600',
    primaryDark: '#8B0000',
    primaryLight: '#FF3B30',
    backgroundDark: '#080B12',
    backgroundPanel: '#111827',
    textPrimary: '#FFFFFF',
    textSecondary: '#D1D5DB',
    accent: '#E10600',
  },
  visualLanguage: {
    mood: 'premium motorsport editorial',
    contrast: 'high',
    texture: 'subtle grain, asphalt, carbon fiber, pit lane shadows',
    redUsage: 'mandatory accent or dominant graphic element',
    avoidPrimaryColors: ['blue', 'teal', 'purple'],
    typography: 'bold condensed editorial headline',
    composition: 'magazine cover, motorsport analysis, premium Instagram carousel',
  },
  rules: [
    'Always include Box Aberto red as a visible design element.',
    'Use red bars, red gradients, red lines, red glows, red frames or red callouts.',
    'Never let blue/teal become the dominant brand color.',
    'Prefer dark motorsport editorial backgrounds.',
    'Preserve legibility of all text.',
    'Avoid generic template aesthetics.',
  ],
};

export interface BrandSystemLoaderOptions {
  workspaceRoot: string;
  organizationsRoot?: string;
}

function resolveWorkspacePath(workspaceRoot: string, relativePath: string): string {
  return relativePath.startsWith('/') ? relativePath : join(workspaceRoot, relativePath);
}

function parseBrandSystem(raw: unknown): BrandSystem {
  const data = raw as {
    brand: BrandSystem['brand'];
    visualLanguage: BrandSystem['visualLanguage'];
    rules: string[];
  };

  return {
    brand: data.brand,
    visualLanguage: data.visualLanguage,
    rules: data.rules ?? [],
  };
}

export class BrandSystemLoader {
  constructor(private readonly options: BrandSystemLoaderOptions) {}

  async load(organizationSlug: string): Promise<BrandSystem> {
    const organizationsRoot = this.options.organizationsRoot ?? 'configs/organizations';
    const configPath = resolveWorkspacePath(
      this.options.workspaceRoot,
      join(organizationsRoot, organizationSlug, 'brand', 'brand-system.yaml'),
    );

    try {
      const content = await readFile(configPath, 'utf8');
      return parseBrandSystem(parseYaml(content));
    } catch {
      return DEFAULT_BOX_ABERTO_BRAND_SYSTEM;
    }
  }
}

export function brandSystemToGuidelines(brand: BrandSystem): {
  palette: string[];
  typography: string;
  logoPolicy: string;
  contrast: string;
} {
  return {
    palette: [
      brand.brand.backgroundDark,
      brand.brand.backgroundPanel,
      brand.brand.primaryColor,
      brand.brand.textPrimary,
      brand.brand.textSecondary,
    ],
    typography: brand.visualLanguage.typography,
    logoPolicy: 'Small BOX ABERTO wordmark only when composition allows — never invent logos',
    contrast: `${brand.visualLanguage.contrast} — ${brand.visualLanguage.mood}`,
  };
}

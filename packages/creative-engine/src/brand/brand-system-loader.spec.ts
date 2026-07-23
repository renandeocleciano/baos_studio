import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { BrandSystemLoader } from './brand-system-loader';

describe('brand system loader', () => {
  it('loads box-aberto brand system from workspace config', async () => {
    const loader = new BrandSystemLoader({
      workspaceRoot: join(__dirname, '../../../..'),
    });

    const brand = await loader.load('box-aberto');

    expect(brand.brand.primaryColor).toBe('#E10600');
    expect(brand.visualLanguage.avoidPrimaryColors).toContain('blue');
    expect(brand.rules.length).toBeGreaterThan(0);
  });
});

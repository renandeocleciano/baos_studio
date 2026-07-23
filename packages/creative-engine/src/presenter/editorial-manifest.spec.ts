import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  buildInitialManifest,
  readEditorialManifest,
  updateEditorialManifest,
  writeEditorialManifest,
} from './editorial-manifest';

describe('editorial-manifest', () => {
  it('writes and updates manifest fields', async () => {
    const storageRoot = join(tmpdir(), `manifest-${Date.now()}`);
    await mkdir(storageRoot, { recursive: true });
    const packageId = '11111111-1111-4111-8111-111111111111';

    const initial = buildInitialManifest({
      editorialPackageId: packageId,
      presenterEnabled: true,
      presenterAssetPath: '/configs/maya/references/generated/maya.png',
      presenterGenerated: false,
      presenterReused: true,
      presenterGenerationTime: null,
    });

    await writeEditorialManifest(storageRoot, initial);
    const loaded = await readEditorialManifest(storageRoot, packageId);
    expect(loaded?.presenterEnabled).toBe(true);
    expect(loaded?.presenterReused).toBe(true);
    expect(loaded?.slidesGenerated).toBe(0);

    const updated = await updateEditorialManifest(storageRoot, packageId, {
      slidesGenerated: 5,
      referenceImagesUtilizadas: ['/configs/maya/references/generated/maya.png'],
    });

    expect(updated.slidesGenerated).toBe(5);
    expect(updated.referenceImagesUtilizadas).toHaveLength(1);

    const raw = await readFile(join(storageRoot, 'generated/editorial-packages', packageId, 'manifest.json'), 'utf8');
    const parsed = JSON.parse(raw) as { presenterEnabled: boolean };
    expect(parsed.presenterEnabled).toBe(true);
  });
});

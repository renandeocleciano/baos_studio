import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { FixtureImageProvider, createValidationFixturePng } from '@baos/image-gateway';
import {
  ensurePresenterEditorialAsset,
  PresenterAssetGateError,
  PRESENTER_GENERATED_SUBDIR,
} from './presenter-asset-gate';
import type { PresenterDataset } from './presenter-dataset-loader';

const baseDataset = (root: string): PresenterDataset => {
  const configDir = join(root, 'configs/organizations/box-aberto/presenters/maya-tavares');
  const storageDir = join(root, 'storage/organizations/box-aberto/presenters/maya-tavares');
  return {
    profile: {
      id: 'maya-tavares',
      displayName: 'Maya Tavares',
      version: '1.1',
      role: 'influencer',
      company: 'Box Aberto',
      language: 'pt-BR',
      identityLock: true,
      configPath: 'configs/organizations/box-aberto/presenters/maya-tavares',
      storagePath: 'storage/organizations/box-aberto/presenters/maya-tavares',
      identityReferences: ['references/ref-01.png'],
      visualMemory: {
        enabled: true,
        generatedPath: 'memory/generated',
        approvedPath: 'memory/approved',
        rejectedPath: 'memory/rejected',
        metadataPath: 'memory/metadata',
        useApprovedAsFutureReferences: true,
      },
      defaults: {
        expression: 'analytical',
        pose: 'explaining',
        outfit: 'black-technical-jacket',
        environment: 'studio-gray',
        aspectRatio: '4:5',
      },
      rules: {
        neverInventPresenter: true,
        requireIdentityReferences: true,
        neverGenerateText: true,
        neverGenerateLogo: true,
        preserveIdentity: true,
      },
    },
    promptTemplate: 'Official identity references only.',
    configDir,
    storageDir,
    identityReferencePaths: [join(configDir, 'references/ref-01.png')],
    approvedMemoryPaths: [],
    missingReferences: [],
    hasIdentityReferences: true,
    canUsePresenter: true,
  };
};

const tempDirs: string[] = [];

async function createTempPresenterTree(): Promise<string> {
  const root = join(tmpdir(), `maya-gate-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const configDir = join(root, 'configs/organizations/box-aberto/presenters/maya-tavares');
  const storageDir = join(root, 'storage/organizations/box-aberto/presenters/maya-tavares');
  await mkdir(join(configDir, 'references'), { recursive: true });
  await writeFile(join(configDir, 'references/ref-01.png'), createValidationFixturePng());
  tempDirs.push(root);
  return root;
}

afterEach(() => {
  tempDirs.length = 0;
});

describe('ensurePresenterEditorialAsset', () => {
  it('reuses a valid asset from visual memory generated dir', async () => {
    const root = await createTempPresenterTree();
    const dataset = baseDataset(root);
    const generatedDir = join(dataset.storageDir, 'memory/generated');
    await mkdir(generatedDir, { recursive: true });
    const existingPath = join(generatedDir, 'maya-editorial-asset-existing.png');
    await writeFile(existingPath, createValidationFixturePng());

    const logs: string[] = [];
    const result = await ensurePresenterEditorialAsset({
      dataset,
      imageProvider: new FixtureImageProvider(),
      log: (message) => logs.push(message),
    });

    expect(result.presenterReused).toBe(true);
    expect(result.presenterAssetPath).toBe(existingPath);
    expect(result.presenterAssetPath).toContain(PRESENTER_GENERATED_SUBDIR);
    expect(logs).toContain('asset encontrado');
  });

  it('saves new assets under storage visual memory, not configs', async () => {
    const root = await createTempPresenterTree();
    const dataset = baseDataset(root);

    const result = await ensurePresenterEditorialAsset({
      dataset,
      imageProvider: new FixtureImageProvider(),
    });

    expect(result.presenterGenerated).toBe(true);
    expect(result.presenterAssetPath).toContain('storage/organizations/box-aberto/presenters/maya-tavares/memory/generated');
    expect(result.presenterAssetPath).not.toContain('configs/organizations');
  });

  it('throws PresenterAssetGateError when identity references are missing', async () => {
    const root = await createTempPresenterTree();
    const dataset = baseDataset(root);
    dataset.identityReferencePaths = [];
    dataset.canUsePresenter = false;

    await expect(
      ensurePresenterEditorialAsset({
        dataset,
        imageProvider: new FixtureImageProvider(),
      }),
    ).rejects.toBeInstanceOf(PresenterAssetGateError);
  });
});

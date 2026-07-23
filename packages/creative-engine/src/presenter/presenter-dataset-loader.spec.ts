import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { PresenterDatasetLoader } from './presenter-dataset-loader';

describe('PresenterDatasetLoader', () => {
  it('loads official identity references from configPath and creates memory dirs', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'baos-presenter-'));
    const configDir = join(
      workspaceRoot,
      'configs/organizations/box-aberto/presenters/maya-tavares',
    );
    const storageDir = join(
      workspaceRoot,
      'storage/organizations/box-aberto/presenters/maya-tavares',
    );

    await mkdir(join(configDir, 'references'), { recursive: true });
    await writeFile(join(configDir, 'references/ref-01.png'), 'fake-image');
    await writeFile(join(configDir, 'references/ref-02.png'), 'fake-image');

    await writeFile(
      join(configDir, 'profile.yaml'),
      `
id: maya-tavares
displayName: Maya Tavares
version: 1.0
role: presenter
company: Box Aberto
language: pt-BR
identityLock: true
configPath: configs/organizations/box-aberto/presenters/maya-tavares
storagePath: storage/organizations/box-aberto/presenters/maya-tavares
identityReferences:
  - references/ref-01.png
  - references/ref-02.png
visualMemory:
  enabled: true
  generatedPath: memory/generated
  approvedPath: memory/approved
  rejectedPath: memory/rejected
  cachePath: memory/cache
  metadataPath: memory/metadata
  useApprovedAsFutureReferences: true
defaults:
  expression: analytical
  pose: explaining
  outfit: black-technical-jacket
  environment: studio-gray
  aspectRatio: "4:5"
rules:
  neverInventPresenter: true
  requireIdentityReferences: true
  neverGenerateText: true
  neverGenerateLogo: true
  preserveIdentity: true
`,
    );

    await writeFile(join(configDir, 'prompt-template.md'), 'Official presenter identity template.');

    const loader = new PresenterDatasetLoader({ workspaceRoot });
    const dataset = await loader.load('box-aberto', 'maya-tavares');

    expect(dataset).not.toBeNull();
    expect(dataset!.identityReferencePaths).toHaveLength(2);
    expect(dataset!.canUsePresenter).toBe(true);
    expect(dataset!.promptTemplate).toContain('Official presenter identity template');
    expect(dataset!.configDir).toBe(configDir);
    expect(dataset!.storageDir).toBe(storageDir);
  });

  it('blocks presenter when required identity references are missing', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'baos-presenter-missing-'));
    const configDir = join(
      workspaceRoot,
      'configs/organizations/box-aberto/presenters/maya-tavares',
    );

    await mkdir(join(configDir, 'references'), { recursive: true });
    await writeFile(join(configDir, 'references/ref-01.png'), 'fake-image');

    await writeFile(
      join(configDir, 'profile.yaml'),
      `
id: maya-tavares
displayName: Maya Tavares
version: 1.0
role: presenter
company: Box Aberto
language: pt-BR
identityLock: true
configPath: configs/organizations/box-aberto/presenters/maya-tavares
storagePath: storage/organizations/box-aberto/presenters/maya-tavares
identityReferences:
  - references/ref-01.png
  - references/ref-02.png
visualMemory:
  enabled: false
  generatedPath: memory/generated
  approvedPath: memory/approved
  rejectedPath: memory/rejected
  metadataPath: memory/metadata
  useApprovedAsFutureReferences: false
defaults:
  expression: analytical
  pose: explaining
  outfit: black-technical-jacket
  environment: studio-gray
  aspectRatio: "4:5"
rules:
  neverInventPresenter: true
  requireIdentityReferences: true
  neverGenerateText: true
  neverGenerateLogo: true
  preserveIdentity: true
`,
    );

    await writeFile(join(configDir, 'prompt-template.md'), 'Template');

    const loader = new PresenterDatasetLoader({ workspaceRoot });
    const dataset = await loader.load('box-aberto', 'maya-tavares');

    expect(dataset!.hasIdentityReferences).toBe(true);
    expect(dataset!.canUsePresenter).toBe(false);
    expect(dataset!.missingReferences).toEqual(['references/ref-02.png']);
  });
});

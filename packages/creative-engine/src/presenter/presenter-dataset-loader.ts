import { access, mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

export interface PresenterDefaults {
  expression: string;
  pose: string;
  outfit: string;
  environment: string;
  aspectRatio: string;
}

export interface PresenterRules {
  neverInventPresenter: boolean;
  requireIdentityReferences: boolean;
  neverGenerateText: boolean;
  neverGenerateLogo: boolean;
  preserveIdentity: boolean;
}

export interface PresenterVisualMemory {
  enabled: boolean;
  generatedPath: string;
  approvedPath: string;
  rejectedPath: string;
  cachePath?: string;
  metadataPath: string;
  useApprovedAsFutureReferences: boolean;
}

export interface PresenterProfile {
  id: string;
  displayName: string;
  version: string;
  role: string;
  company: string;
  language: string;
  identityLock: boolean;
  configPath: string;
  storagePath: string;
  identityReferences: string[];
  visualMemory: PresenterVisualMemory;
  defaults: PresenterDefaults;
  rules: PresenterRules;
}

/** Minimal presenter context for composition planning. */
export interface PresenterDatasetContext {
  profile: {
    id: string;
    defaults: PresenterDefaults;
  };
  hasIdentityReferences: boolean;
  canUsePresenter: boolean;
  missingReferences?: string[];
}

export interface PresenterDataset {
  profile: PresenterProfile;
  promptTemplate: string;
  configDir: string;
  storageDir: string;
  identityReferencePaths: string[];
  approvedMemoryPaths: string[];
  missingReferences: string[];
  hasIdentityReferences: boolean;
  canUsePresenter: boolean;
}

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export interface PresenterDatasetLoaderOptions {
  workspaceRoot: string;
  organizationsRoot?: string;
}

function resolveWorkspacePath(workspaceRoot: string, relativePath: string): string {
  return relativePath.startsWith('/') ? relativePath : join(workspaceRoot, relativePath);
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function listImages(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => {
        if (!entry.isFile()) return false;
        const extension = entry.name.toLowerCase().slice(entry.name.lastIndexOf('.'));
        return IMAGE_EXTENSIONS.has(extension);
      })
      .map((entry) => join(dir, entry.name))
      .sort();
  } catch {
    return [];
  }
}

async function ensureMemoryDirs(storageDir: string, memory: PresenterVisualMemory): Promise<void> {
  const dirs = [
    join(storageDir, memory.generatedPath),
    join(storageDir, memory.approvedPath),
    join(storageDir, memory.rejectedPath),
    join(storageDir, memory.metadataPath),
    ...(memory.cachePath ? [join(storageDir, memory.cachePath)] : []),
  ];

  await Promise.all(dirs.map((dir) => mkdir(dir, { recursive: true })));
}

export class PresenterDatasetLoader {
  constructor(private readonly options: PresenterDatasetLoaderOptions) {}

  async load(organizationSlug: string, presenterId: string): Promise<PresenterDataset | null> {
    const organizationsRoot =
      this.options.organizationsRoot ??
      join(this.options.workspaceRoot, 'configs', 'organizations');

    const fallbackConfigDir = join(organizationsRoot, organizationSlug, 'presenters', presenterId);

    try {
      const profileRaw = await readFile(join(fallbackConfigDir, 'profile.yaml'), 'utf8');
      const profile = parseYaml(profileRaw) as PresenterProfile;

      const configDirCandidate = resolveWorkspacePath(this.options.workspaceRoot, profile.configPath);
      const configDir = (await pathExists(join(configDirCandidate, 'prompt-template.md')))
        ? configDirCandidate
        : fallbackConfigDir;

      const storageDirCandidate = resolveWorkspacePath(this.options.workspaceRoot, profile.storagePath);
      const storageDir = (await pathExists(storageDirCandidate))
        ? storageDirCandidate
        : join(
            resolveWorkspacePath(this.options.workspaceRoot, 'storage'),
            'organizations',
            organizationSlug,
            'presenters',
            presenterId,
          );

      const promptTemplate = (await readFile(join(configDir, 'prompt-template.md'), 'utf8')).trim();

      const identityReferencePaths: string[] = [];
      const missingReferences: string[] = [];

      for (const reference of profile.identityReferences) {
        const absolutePath = join(configDir, reference);
        if (await pathExists(absolutePath)) {
          identityReferencePaths.push(absolutePath);
        } else {
          missingReferences.push(reference);
        }
      }

      if (profile.visualMemory.enabled) {
        await ensureMemoryDirs(storageDir, profile.visualMemory);
      }

      let approvedMemoryPaths: string[] = [];
      if (
        profile.visualMemory.enabled &&
        profile.visualMemory.useApprovedAsFutureReferences
      ) {
        approvedMemoryPaths = await listImages(
          join(storageDir, profile.visualMemory.approvedPath),
        );
      }

      const hasIdentityReferences = identityReferencePaths.length > 0;
      const allReferencesPresent = missingReferences.length === 0;
      const canUsePresenter =
        hasIdentityReferences &&
        (!profile.rules.requireIdentityReferences || allReferencesPresent) &&
        (!profile.rules.neverInventPresenter || hasIdentityReferences);

      return {
        profile,
        promptTemplate,
        configDir,
        storageDir,
        identityReferencePaths,
        approvedMemoryPaths,
        missingReferences,
        hasIdentityReferences,
        canUsePresenter,
      };
    } catch {
      return null;
    }
  }
}

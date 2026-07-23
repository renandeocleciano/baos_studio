import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ORGANIZATIONS_MARKER = join('configs', 'organizations');

/** Resolves the monorepo root by walking up until configs/organizations exists. */
export function resolveMonorepoRoot(preferredRelativeRoot?: string): string {
  const candidates = new Set<string>();

  if (preferredRelativeRoot) {
    candidates.add(resolve(process.cwd(), preferredRelativeRoot));
  }

  candidates.add(resolve(process.cwd(), '../..'));
  candidates.add(process.cwd());

  let dir = process.cwd();
  for (let depth = 0; depth < 8; depth += 1) {
    candidates.add(dir);
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  for (const candidate of candidates) {
    if (existsSync(join(candidate, ORGANIZATIONS_MARKER))) {
      return candidate;
    }
  }

  return resolve(process.cwd(), '../..');
}

export function resolveMonorepoPath(
  monorepoRoot: string,
  relativeOrAbsolutePath: string,
): string {
  return relativeOrAbsolutePath.startsWith('/')
    ? relativeOrAbsolutePath
    : resolve(monorepoRoot, relativeOrAbsolutePath);
}

/** Resolves BAOS_STORAGE_ROOT without escaping the monorepo unintentionally. */
export function resolveStorageRoot(monorepoRoot: string, fromEnv?: string): string {
  if (!fromEnv?.trim()) {
    return join(monorepoRoot, 'storage');
  }

  const value = fromEnv.trim();
  if (value.startsWith('/')) {
    return value;
  }

  if (value === '../../storage' || value === '../storage') {
    return join(monorepoRoot, 'storage');
  }

  if (value.startsWith('..')) {
    return resolve(process.cwd(), value);
  }

  return join(monorepoRoot, value);
}

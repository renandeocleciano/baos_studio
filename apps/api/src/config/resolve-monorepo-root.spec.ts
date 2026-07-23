import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { resolveMonorepoRoot, resolveStorageRoot } from './resolve-monorepo-root';

describe('resolveStorageRoot', () => {
  it('keeps storage inside monorepo when env is "storage"', () => {
    const monorepoRoot = resolveMonorepoRoot();
    expect(resolveStorageRoot(monorepoRoot, 'storage')).toBe(join(monorepoRoot, 'storage'));
  });

  it('does not escape monorepo when legacy ../../storage is used', () => {
    const monorepoRoot = resolveMonorepoRoot();
    const resolved = resolveStorageRoot(monorepoRoot, '../../storage');
    expect(resolved).toBe(join(monorepoRoot, 'storage'));
  });
});

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export interface EditorialPipelineManifest {
  editorialPackageId: string;
  presenterEnabled: boolean;
  presenterAssetPath: string | null;
  presenterGenerated: boolean;
  presenterReused: boolean;
  presenterGenerationTime: string | null;
  slidesGenerated: number;
  referenceImagesUtilizadas: string[];
  updatedAt: string;
}

export function buildInitialManifest(input: {
  editorialPackageId: string;
  presenterEnabled: boolean;
  presenterAssetPath: string | null;
  presenterGenerated: boolean;
  presenterReused: boolean;
  presenterGenerationTime: string | null;
}): EditorialPipelineManifest {
  return {
    editorialPackageId: input.editorialPackageId,
    presenterEnabled: input.presenterEnabled,
    presenterAssetPath: input.presenterAssetPath,
    presenterGenerated: input.presenterGenerated,
    presenterReused: input.presenterReused,
    presenterGenerationTime: input.presenterGenerationTime,
    slidesGenerated: 0,
    referenceImagesUtilizadas: [],
    updatedAt: new Date().toISOString(),
  };
}

export function manifestRelativePath(editorialPackageId: string): string {
  return `generated/editorial-packages/${editorialPackageId}/manifest.json`;
}

export async function writeEditorialManifest(
  storageRoot: string,
  manifest: EditorialPipelineManifest,
): Promise<string> {
  const relativePath = manifestRelativePath(manifest.editorialPackageId);
  const absolutePath = join(storageRoot, relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, JSON.stringify(manifest, null, 2), 'utf8');
  return relativePath;
}

export async function readEditorialManifest(
  storageRoot: string,
  editorialPackageId: string,
): Promise<EditorialPipelineManifest | null> {
  try {
    const content = await readFile(
      join(storageRoot, manifestRelativePath(editorialPackageId)),
      'utf8',
    );
    return JSON.parse(content) as EditorialPipelineManifest;
  } catch {
    return null;
  }
}

export async function updateEditorialManifest(
  storageRoot: string,
  editorialPackageId: string,
  patch: Partial<
    Pick<
      EditorialPipelineManifest,
      'slidesGenerated' | 'referenceImagesUtilizadas' | 'presenterAssetPath'
    >
  >,
): Promise<EditorialPipelineManifest> {
  const current =
    (await readEditorialManifest(storageRoot, editorialPackageId)) ??
    buildInitialManifest({
      editorialPackageId,
      presenterEnabled: false,
      presenterAssetPath: null,
      presenterGenerated: false,
      presenterReused: false,
      presenterGenerationTime: null,
    });

  const updated: EditorialPipelineManifest = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  await writeEditorialManifest(storageRoot, updated);
  return updated;
}

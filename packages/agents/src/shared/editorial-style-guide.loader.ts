import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { editorialStyleGuideSchema } from './editorial-style-guide.schema';
import { BOX_ABERTO_EDITORIAL_STYLE_GUIDE_V1 } from './editorial-style-guide.defaults';
import type { EditorialStyleGuide } from '@baos/domain';

export function loadEditorialStyleGuideFromFile(filePath: string): EditorialStyleGuide {
  if (!existsSync(filePath)) {
    throw new Error(`Editorial style guide not found: ${filePath}`);
  }

  const raw = readFileSync(filePath, 'utf8');
  return editorialStyleGuideSchema.parse(parse(raw));
}

export function loadEditorialStyleGuideForTenant(
  configsRoot: string,
  tenantSlug: string,
): EditorialStyleGuide {
  const filePath = `${configsRoot}/tenants/${tenantSlug}/editorial-style-guide.v1.yaml`;

  if (!existsSync(filePath)) {
    return tenantSlug === 'box-aberto'
      ? BOX_ABERTO_EDITORIAL_STYLE_GUIDE_V1
      : BOX_ABERTO_EDITORIAL_STYLE_GUIDE_V1;
  }

  return loadEditorialStyleGuideFromFile(filePath);
}

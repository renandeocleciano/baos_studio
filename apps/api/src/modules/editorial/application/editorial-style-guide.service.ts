import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { loadEditorialStyleGuideForTenant } from '@baos/agents';
import type { EditorialStyleGuide } from '@baos/domain';

@Injectable()
export class EditorialStyleGuideService {
  loadForTenant(tenantSlug: string): EditorialStyleGuide {
    const configsRoot =
      process.env.BAOS_CONFIGS_ROOT ?? join(process.cwd(), '../../configs');
    return loadEditorialStyleGuideForTenant(configsRoot, tenantSlug);
  }
}

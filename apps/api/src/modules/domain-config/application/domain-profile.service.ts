import { Injectable } from '@nestjs/common';
import type { DomainProfileConfig } from '@baos/domain';
import { DomainProfileRepository } from '../infrastructure/domain-profile.repository';

@Injectable()
export class DomainProfileService {
  constructor(private readonly domainProfileRepository: DomainProfileRepository) {}

  async getByOrganizationId(organizationId: string) {
    const profile = await this.domainProfileRepository.findByOrganizationId(organizationId);
    if (!profile) {
      return null;
    }

    return {
      id: profile.id,
      organizationId: profile.organizationId,
      slug: profile.slug,
      name: profile.name,
      version: profile.version,
      config: profile.config as DomainProfileConfig,
      isActive: profile.isActive,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    };
  }

  async getBySlug(slug: string) {
    const profile = await this.domainProfileRepository.findBySlug(slug);
    if (!profile) {
      return null;
    }

    return this.getByOrganizationId(profile.organizationId);
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@baos/database';

export interface OrganizationRecord {
  id: string;
  slug: string;
  name: string;
}

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async findBySlug(slug: string): Promise<OrganizationRecord> {
    const organization = await this.prisma.organization.findUnique({
      where: { slug },
    });

    if (!organization) {
      throw new NotFoundException(`Organization not found: ${slug}`);
    }

    return organization;
  }
}

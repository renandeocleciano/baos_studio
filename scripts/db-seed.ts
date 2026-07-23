import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const organization = await prisma.organization.upsert({
    where: { slug: 'default' },
    update: { name: 'Default Organization' },
    create: {
      slug: 'default',
      name: 'Default Organization',
    },
  });

  await prisma.domainProfile.upsert({
    where: { organizationId: organization.id },
    update: {
      slug: 'box-aberto',
      name: 'Box Aberto',
      config: {
        taxonomy: [{ id: 'formula-1', label: 'Formula 1', children: ['teams', 'drivers', 'circuits'] }],
        entityTypes: [
          'Person',
          'Organization',
          'Team',
          'Driver',
          'Track',
          'Championship',
          'Product',
          'Technology',
          'Concept',
          'Event',
          'Unknown',
        ],
        voice: { tone: 'informal-technical', language: 'pt-BR' },
        policies: { require_source_attribution: true, auto_publish: false, approval_required: true },
      },
    },
    create: {
      organizationId: organization.id,
      slug: 'box-aberto',
      name: 'Box Aberto',
      config: {
        taxonomy: [{ id: 'formula-1', label: 'Formula 1', children: ['teams', 'drivers', 'circuits'] }],
        entityTypes: [
          'Person',
          'Organization',
          'Team',
          'Driver',
          'Track',
          'Championship',
          'Product',
          'Technology',
          'Concept',
          'Event',
          'Unknown',
        ],
        voice: { tone: 'informal-technical', language: 'pt-BR' },
        policies: { require_source_attribution: true, auto_publish: false, approval_required: true },
      },
    },
  });

  console.log('Seed complete: organization "default" + domain profile "box-aberto"');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

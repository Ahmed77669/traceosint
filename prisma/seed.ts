import { PrismaClient, PlatformCategory } from '@prisma/client';

const prisma = new PrismaClient();

interface PlatformSeed {
  id: string;
  name: string;
  category: PlatformCategory;
  requiresKey: boolean;
  enabled: boolean;
}

const platforms: PlatformSeed[] = [
  { id: 'github',        name: 'GitHub',         category: PlatformCategory.developer,    requiresKey: false, enabled: true },
  { id: 'gitlab',        name: 'GitLab',          category: PlatformCategory.developer,    requiresKey: false, enabled: true },
  { id: 'reddit',        name: 'Reddit',          category: PlatformCategory.social,       requiresKey: false, enabled: true },
  { id: 'devto',         name: 'Dev.to',          category: PlatformCategory.developer,    requiresKey: false, enabled: true },
  { id: 'medium',        name: 'Medium',          category: PlatformCategory.professional, requiresKey: false, enabled: true },
  { id: 'stackoverflow', name: 'Stack Overflow',  category: PlatformCategory.developer,    requiresKey: false, enabled: true },
  { id: 'twitch',        name: 'Twitch',          category: PlatformCategory.video,        requiresKey: true,  enabled: true },
  { id: 'steam',         name: 'Steam',           category: PlatformCategory.gaming,       requiresKey: false, enabled: true },
  { id: 'youtube',       name: 'YouTube',         category: PlatformCategory.video,        requiresKey: true,  enabled: true },
  { id: 'pinterest',     name: 'Pinterest',       category: PlatformCategory.social,       requiresKey: false, enabled: true },
  { id: 'facebook',      name: 'Facebook',        category: PlatformCategory.social,       requiresKey: false, enabled: true },
  { id: 'instagram',     name: 'Instagram',       category: PlatformCategory.social,       requiresKey: false, enabled: true },
];

async function main(): Promise<void> {
  console.log('🌱 Seeding platforms...');

  for (const platform of platforms) {
    await prisma.platform.upsert({
      where: { id: platform.id },
      create: platform,
      update: {
        name: platform.name,
        category: platform.category,
        requiresKey: platform.requiresKey,
        enabled: platform.enabled,
      },
    });
    console.log(`  ✓ ${platform.name}`);
  }

  console.log(`\n✅ Seeded ${platforms.length} platforms successfully.`);
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

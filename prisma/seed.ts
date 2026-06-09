import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const categories = [
  { name: "রাজনীতি", slug: "politics", color: "#C25137", order: 1 },
  { name: "অর্থনীতি", slug: "economy", color: "#1F7A5A", order: 2 },
  { name: "আন্তর্জাতিক", slug: "world", color: "#2F5FA8", order: 3 },
  { name: "খেলা", slug: "sports", color: "#C58A1A", order: 4 },
  { name: "প্রযুক্তি", slug: "technology", color: "#6D4AA8", order: 5 },
  { name: "বিনোদন", slug: "entertainment", color: "#B84B7B", order: 6 },
  { name: "স্বাস্থ্য", slug: "health", color: "#187A78", order: 7 }
];

const sourceSeeds = [
  {
    name: "প্রথম আলো",
    url: "https://www.prothomalo.com",
    rssUrl: "https://www.prothomalo.com/feed",
    categorySlug: "politics"
  },
  {
    name: "দ্য ডেইলি স্টার বাংলা",
    url: "https://bangla.thedailystar.net",
    rssUrl: "https://bangla.thedailystar.net/rss.xml",
    categorySlug: "economy"
  },
  {
    name: "BBC বাংলা",
    url: "https://www.bbc.com/bengali",
    rssUrl: "https://feeds.bbci.co.uk/bengali/rss.xml",
    categorySlug: "world"
  },
  {
    name: "জাগো নিউজ",
    url: "https://www.jagonews24.com",
    rssUrl: "https://www.jagonews24.com/rss/rss.xml",
    categorySlug: "politics"
  },
  {
    name: "বাংলা ট্রিবিউন",
    url: "https://www.banglatribune.com",
    rssUrl: "https://www.banglatribune.com/feed",
    categorySlug: "politics"
  }
];

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category
    });
  }

  for (const source of sourceSeeds) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: source.categorySlug } });
    await prisma.source.upsert({
      where: { rssUrl: source.rssUrl },
      update: {
        name: source.name,
        url: source.url,
        defaultCategoryId: category.id,
        enabled: true
      },
      create: {
        name: source.name,
        url: source.url,
        rssUrl: source.rssUrl,
        defaultCategoryId: category.id,
        enabled: true
      }
    });
  }

  await prisma.user.upsert({
    where: { email: "admin@eknojor.com" },
    update: {},
    create: {
      name: "ekNojor Admin",
      email: "admin@eknojor.com",
      passwordHash: await hash(process.env.ADMIN_DEFAULT_PASSWORD ?? "admin123456", 12),
      role: "admin"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

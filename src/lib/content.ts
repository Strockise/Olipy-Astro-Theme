/**
 * Olipy content: Blog Posts, Authors and Categories from Strapi.
 * Every page reads its data through these helpers, so the sort rules live in one place.
 * Set STRAPI_URL to read from Strapi; without it the bundled demo content is used.
 */
import { getImage } from 'astro:assets';
import { fetchCollection, toImage, STRAPI_CONFIGURED, type StrapiMedia } from './strapi';
import { cmsImage } from './images';

interface StrapiCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  isPopular: boolean;
  isFirst: boolean;
}

interface StrapiAuthor {
  id: number;
  name: string;
  slug: string;
  designation?: string | null;
  bio?: string | null;
  image?: StrapiMedia | null;
  articlesPublished?: string | null;
  monthlyReaders?: string | null;
  twitter?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
  categoriesCovered?: StrapiCategory[];
}

interface StrapiBlogPost {
  id: number;
  title: string;
  slug: string;
  summary?: string | null;
  image?: StrapiMedia | null;
  category?: StrapiCategory | null;
  author?: StrapiAuthor | null;
  publishedDate: string;
  readTime?: string | null;
  isFeatured: boolean;
  isLatestPreview: boolean;
  content: string;
}

export interface Image {
  src: string;
  srcset?: string;
  sizes?: string;
  alt: string;
}

export interface Category {
  name: string;
  slug: string;
  description: string;
  isPopular: boolean;
  /** Leads the /blogs category filter, next to the "All" button. */
  isFirst: boolean;
}

export interface Author {
  name: string;
  slug: string;
  designation: string;
  bio: string;
  image?: Image;
  articlesPublished: string;
  monthlyReaders: string;
  categories: Category[];
  socials: { twitter?: string; facebook?: string; instagram?: string; linkedin?: string };
}

export interface BlogPost {
  title: string;
  slug: string;
  summary: string;
  image?: Image;
  category?: Category;
  authorSlug?: string;
  publishedDate: string;
  readTime: string;
  isFeatured: boolean;
  isLatestPreview: boolean;
  /** HTML (Strapi's rich text field holds the original article HTML). */
  content: string;
}

const CARD_SIZES = '(max-width: 479px) 92vw, (max-width: 991px) 46vw, 30vw';

const toCategory = (c: StrapiCategory): Category => ({
  name: c.name.trim(),
  slug: c.slug,
  description: c.description ?? '',
  isPopular: c.isPopular,
  isFirst: c.isFirst,
});

// Strapi entries are fetched once per build and shared by every page.
let cache: Promise<{ posts: BlogPost[]; authors: Author[]; categories: Category[] }> | undefined;

async function load() {
  // Newest first, like the original CMS lists.
  const [rawPosts, rawAuthors, rawCategories] = await Promise.all([
    fetchCollection<StrapiBlogPost>('blog-posts', [
      ['sort[0]', 'publishedDate:desc'],
      ['populate[image]', 'true'],
      ['populate[category]', 'true'],
      ['populate[author][fields][0]', 'slug'],
    ]),
    fetchCollection<StrapiAuthor>('authors', [
      ['sort[0]', 'createdAt:desc'],
      ['sort[1]', 'id:desc'],
      ['populate[image]', 'true'],
      ['populate[categoriesCovered][sort][0]', 'createdAt:asc'],
    ]),
    fetchCollection<StrapiCategory>('categories', [
      ['sort[0]', 'createdAt:desc'],
      ['sort[1]', 'id:desc'],
    ]),
  ]);

  const posts = await Promise.all(
    rawPosts.map(async (p): Promise<BlogPost> => ({
      title: p.title,
      slug: p.slug,
      summary: p.summary ?? '',
      image: await cmsImage(toImage(p.image), { widths: [500, 800, 1080], sizes: CARD_SIZES }),
      category: p.category ? toCategory(p.category) : undefined,
      authorSlug: p.author?.slug,
      publishedDate: p.publishedDate,
      readTime: p.readTime ?? '',
      isFeatured: p.isFeatured,
      isLatestPreview: p.isLatestPreview,
      content: p.content ?? '',
    })),
  );

  const authors = await Promise.all(
    rawAuthors.map(async (a): Promise<Author> => ({
      name: a.name,
      slug: a.slug,
      designation: a.designation ?? '',
      bio: a.bio ?? '',
      image: await cmsImage(toImage(a.image), { widths: [500, 800], sizes: '(max-width: 479px) 92vw, 30vw' }),
      articlesPublished: a.articlesPublished ?? '',
      monthlyReaders: a.monthlyReaders ?? '',
      categories: (a.categoriesCovered ?? []).map(toCategory),
      socials: {
        twitter: a.twitter || undefined,
        facebook: a.facebook || undefined,
        instagram: a.instagram || undefined,
        linkedin: a.linkedin || undefined,
      },
    })),
  );

  return { posts, authors, categories: rawCategories.map(toCategory) };
}

/**
 * Without STRAPI_URL the site builds from the demo content bundled with the
 * Strapi project (strapi/seed/data.json + strapi/seed/images), the same data
 * `npm run seed` loads into Strapi. Lists follow the same rules as in Strapi.
 */
interface SeedData {
  categories: (Omit<Category, 'description'> & { description?: string })[];
  authors: (Omit<Author, 'image' | 'categories' | 'socials'> & {
    image: string;
    categoriesCovered: string[];
    twitter?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  })[];
  blogPosts: (Omit<BlogPost, 'image' | 'category' | 'authorSlug'> & {
    image: string;
    category: string | null;
    author: string | null;
  })[];
}

const seedImages = import.meta.glob<{ default: ImageMetadata }>('../../strapi/seed/images/*', { eager: true });

async function seedImage(fileName: string, alt: string, widths: number[], sizes: string): Promise<Image | undefined> {
  const meta = seedImages[`../../strapi/seed/images/${fileName}`]?.default;
  if (!meta) return undefined;
  const result = await getImage({
    src: meta,
    widths: [...widths.filter((w) => w < meta.width), meta.width],
    sizes,
    format: 'webp',
  });
  return { src: result.src, srcset: result.srcSet.attribute || undefined, sizes, alt };
}

async function loadSeed() {
  const seed = (await import('../../strapi/seed/data.json')).default as SeedData;
  // data.json lists entries in creation order; lists show the newest first.
  const categoriesAsc = seed.categories.map((c) => toCategory({ id: 0, description: '', ...c }));
  const categories = [...categoriesAsc].reverse();
  const bySlug = new Map(categoriesAsc.map((c) => [c.slug, c]));

  const posts = await Promise.all(
    [...seed.blogPosts]
      .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
      .map(async ({ image, category, author, ...p }): Promise<BlogPost> => ({
        ...p,
        image: await seedImage(image, p.title, [500, 800, 1080], CARD_SIZES),
        category: category ? bySlug.get(category) : undefined,
        authorSlug: author ?? undefined,
      })),
  );

  const authors = await Promise.all(
    [...seed.authors].reverse().map(async ({ image, categoriesCovered, twitter, facebook, instagram, linkedin, ...a }): Promise<Author> => ({
      ...a,
      image: await seedImage(image, a.name, [500, 800], '(max-width: 479px) 92vw, 30vw'),
      categories: categoriesAsc.filter((c) => categoriesCovered.includes(c.slug)),
      socials: { twitter, facebook, instagram, linkedin },
    })),
  );

  return { posts, authors, categories };
}

export const getContent = () => (cache ??= STRAPI_CONFIGURED ? load() : loadSeed());

export const postsByCategory = (posts: BlogPost[], slug: string) => posts.filter((p) => p.category?.slug === slug);
export const postsByAuthor = (posts: BlogPost[], slug: string) => posts.filter((p) => p.authorSlug === slug);

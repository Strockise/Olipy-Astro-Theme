'use strict';

/**
 * Seeds the demo content (categories, authors, blog posts and their images)
 * from seed/data.json and seed/images/. Safe to run more than once: entries
 * whose slug already exists are updated to match seed/data.json.
 *
 * Usage: npm run seed   (stop `npm run develop` first; SQLite allows one writer)
 */
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const SEED_DIR = path.join(__dirname, '..', 'seed');
const data = JSON.parse(fs.readFileSync(path.join(SEED_DIR, 'data.json'), 'utf8'));

const MIME = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

async function uploadImage(strapi, fileName, alt) {
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: fileName } });
  if (existing) return existing.id;

  const filepath = path.join(SEED_DIR, 'images', fileName);
  const [file] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: fileName, alternativeText: alt } },
    files: {
      filepath,
      originalFilename: fileName,
      mimetype: MIME[path.extname(fileName).toLowerCase()] || 'application/octet-stream',
      size: fs.statSync(filepath).size,
    },
  });
  return file.id;
}

async function upsert(strapi, uid, slug, build) {
  const found = await strapi.documents(uid).findFirst({ filters: { slug }, status: 'published' });
  if (found) {
    await strapi.documents(uid).update({ documentId: found.documentId, data: await build(), status: 'published' });
    return { documentId: found.documentId, created: false };
  }
  const doc = await strapi.documents(uid).create({ data: await build(), status: 'published' });
  return { documentId: doc.documentId, created: true };
}

async function seed(strapi) {
  const ids = { category: {}, author: {} };
  const count = { categories: 0, authors: 0, blogPosts: 0 };

  for (const c of data.categories) {
    const r = await upsert(strapi, 'api::category.category', c.slug, () => c);
    ids.category[c.slug] = r.documentId;
    count.categories += r.created;
  }

  for (const a of data.authors) {
    const r = await upsert(strapi, 'api::author.author', a.slug, async () => ({
      ...a,
      image: await uploadImage(strapi, a.image, a.name),
      categoriesCovered: a.categoriesCovered.map((s) => ids.category[s]).filter(Boolean),
    }));
    ids.author[a.slug] = r.documentId;
    count.authors += r.created;
  }

  for (const p of data.blogPosts) {
    const r = await upsert(strapi, 'api::blog-post.blog-post', p.slug, async () => ({
      ...p,
      image: await uploadImage(strapi, p.image, p.title),
      category: ids.category[p.category] || null,
      author: ids.author[p.author] || null,
    }));
    count.blogPosts += r.created;
  }

  return count;
}

async function main() {
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';
  try {
    const count = await seed(app);
    console.log(`Seed complete. Created: ${JSON.stringify(count)}`);
  } finally {
    await app.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

# Olipy – Astro Blog Theme

Olipy is a clean, editorial blog and magazine theme for Astro, built for writers and creators. Blog posts, authors and categories are managed in [Strapi](https://strapi.io), and the site works out of the box with bundled demo content.

**Live demo:** https://olipy-astro-theme.vercel.app

## Features

- Home page with trending posts, popular categories, a writers carousel and the latest posts
- Blog list with category filter and pagination (6 posts per page)
- Blog post, author and category pages generated from the CMS
- "Tell your story", contact and newsletter forms (send them to any form service)
- Smooth scroll, load and hover animations
- Optimized, responsive images; sitemap; Open Graph tags
- Strapi 5 backend with content types, demo content and the Strapi MCP server

## Quick start

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:4321. Without any configuration the site uses the demo content in `strapi/seed/`.

## Connect Strapi

```sh
cd strapi
cp .env.example .env      # then fill in the secrets
npm install
npm run seed              # loads the demo posts, authors and categories
npm run develop           # http://localhost:1337/admin
```

Then, in the theme folder, create `.env` from `.env.example` and set:

```sh
STRAPI_URL=http://localhost:1337
```

Pages are built from Strapi at build time, so rebuild (or redeploy) after editing content. Strapi images are downloaded and optimized during the build: the live site never depends on Strapi being online.

By default Strapi's public role can read posts, authors and categories. To keep the API private, set `STRAPI_PUBLIC_READ=false` in `strapi/.env` and add a read-only API token as `STRAPI_API_TOKEN` in the theme's `.env`.

### Content types

| Type | Used on | Notes |
| --- | --- | --- |
| Blog Post | Home, `/blogs`, `/blogs/[slug]`, author and category pages | `isFeatured` shows a post under "Trending Now"; `isLatestPreview` shows it as the large card in "Latest from Olipy". |
| Author | Home, `/authors`, `/authors/[slug]` | Social links are optional. |
| Category | Home, `/catagory`, `/catagories/[slug]`, `/blogs` filter | `isPopular` shows it on the home page; the `isFirst` category leads the `/blogs` filter next to "All". |

Lists show the newest entries first.

## Forms

Set `PUBLIC_FORM_ENDPOINT` in `.env` to any service that accepts a form POST (Formspree, Basin, Getform, your own API). Without it the forms run in demo mode and only show the success message.

## Environment variables

| Name | Purpose |
| --- | --- |
| `STRAPI_URL` | Strapi base URL. Leave empty to use the bundled demo content. |
| `STRAPI_API_TOKEN` | Optional read-only Strapi API token. |
| `SITE_URL` | Public URL of the site (canonical links, sitemap, social images). |
| `PUBLIC_FORM_ENDPOINT` | Optional form endpoint. |

## Commands

| Command | Action |
| --- | --- |
| `npm run dev` | Start the dev server at `localhost:4321` |
| `npm run build` | Build the site to `./dist/` |
| `npm run preview` | Preview the build locally |
| `npm run check` | Type-check the project |

## Project structure

```text
src/
  components/   Sticky navigation, top banner, footer, preloader, form handler
  layouts/      BaseLayout (head, fonts, page frame, scripts)
  lib/          Strapi client, content queries, image optimization
  pages/        Routes
  styles/       Theme styles
public/
  images/       Static images
  js/           Animation scripts (interactions, GSAP)
strapi/         Strapi 5 project (content types, seed data and images)
```

## Deploy

Deploy to any static host, e.g. Vercel or Netlify (build command `npm run build`, output `dist`). Set `SITE_URL`, plus `STRAPI_URL` if your Strapi is hosted (for example on Strapi Cloud).

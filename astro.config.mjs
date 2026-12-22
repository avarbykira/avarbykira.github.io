import vault from './scripts/integration.mjs';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import siteConfig from './src/data/site-config';

// https://astro.build/config
export default defineConfig({
    site: siteConfig.website,
    redirects: {
        '/tags/emotional/': '/tags/relationship/',
        '/tags/jellyfish/': '/tags/friends/',
        '/tags/writings/': '/tags/life/'
    },
    vite: {
        plugins: [tailwindcss()]
    },
    publicDir: '.jellypark/public',
    integrations: [vault(), mdx(), sitemap()]
});

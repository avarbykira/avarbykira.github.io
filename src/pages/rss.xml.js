import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { marked, Renderer } from 'marked';
import siteConfig from '../data/site-config.ts';
import { freeRangeWriting } from '../data/free-range-writing';
import footerMarkdown from '../data/rss/footer.md?raw';
import tracks from '../../.jellypark/tracks.json';
import { getPostPreview } from '../utils/post-preview';

function render(markdown, site) {
    const renderer = new Renderer();
    for (const key of ['link', 'image']) {
        const original = renderer[key].bind(renderer);
        renderer[key] = (token) => original({ ...token, href: new URL(token.href, site).href });
    }
    return marked.parse(markdown.trim(), { async: false, renderer }).replace(/(src|href)="\/(?!\/)/g, '$1="' + site);
}

export async function GET({ site }) {
    const posts = await getCollection('blog', ({ data }) => !data.isDraft);
    const footer = '<aside>' + render(footerMarkdown, site) + '</aside>';
    const freeRangeNotice =
        '<p style="border:1px solid rgba(127,127,127,.25);border-radius:8px;padding:12px;line-height:1.7">' +
        `<strong>🌱 ${freeRangeWriting.title}</strong><br>${freeRangeWriting.description}。</p>`;
    const items = posts.map(({ id, body, data }) => ({
        title: data.title,
        description: data.excerpt?.trim() || getPostPreview(body),
        content: render(body, site) + (data.isAiFree ? freeRangeNotice : '') + footer,
        link: '/blog/' + id + '/',
        pubDate: data.publishDate
    }));
    for (const track of tracks) {
        const src = new URL(track.src, site).href;
        const date = new Date(track.date + 'T00:00:00+08:00');
        items.push({
            title: [track.title, track.artist].filter(Boolean).join(' - '),
            description: track.list,
            link: '/music/' + track.id + '/',
            content: '<p><a href="' + src + '">收听音乐</a></p><audio controls preload="none" src="' + src + '"></audio>' + footer,
            pubDate: Number.isNaN(date.getTime()) ? undefined : date,
            enclosure: { url: src, length: track.size, type: track.type }
        });
    }
    return rss({
        title: siteConfig.title,
        description: siteConfig.description,
        site,
        customData:
            '<image><url>' +
            site +
            'rss-icon.png</url><title>' +
            siteConfig.title +
            '</title><link>' +
            site +
            '</link><width>144</width><height>144</height></image>',
        items: items.sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0))
    });
}

// 在上传 GitHub Pages 前检查公开产物。站内链接不请求网络。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { parseContentDate } from '../src/utils/date-utils.ts';

const errors = new Set();
const root = 'https://www.tcli.me';
const pages = readdirSync('dist', { recursive: true }).filter((file) => file.endsWith('.html'));
function check(path, href) {
    const url = new URL(href, root + '/' + path);
    if (url.origin !== root) return;
    const file = join('dist', decodeURIComponent(url.pathname));
    if (!existsSync(file) || (statSync(file).isDirectory() && !existsSync(join(file, 'index.html')))) errors.add(path + ' → ' + href);
}
for (const path of pages) {
    const html = readFileSync(join('dist', path), 'utf8');
    for (const [, href] of html.matchAll(/<(?:a|img|audio|source|link|script)\s[^>]*?\b(?:src|href)="([^"]+)"/gi)) check(path, href.replaceAll('&amp;', '&'));
}
const rss = readFileSync('dist/rss.xml', 'utf8').replaceAll('&quot;', '"');
for (const [, href] of rss.matchAll(/(?:src|href|url)="(https?:\/\/[^"]+)"/g)) check('rss.xml', href);
for (const file of readdirSync('.jellypark/blog')) {
    const id = file.slice(0, -3);
    check('index.html', '/blog/' + encodeURIComponent(id) + '/');
    const source = readFileSync(join('.jellypark/blog', file), 'utf8');
    const data = parse(source.split('\n---\n')[0]);
    if (parseContentDate(data.published).getTime() > Date.now()) errors.add('文章提前发布：' + file);
    const page = join('dist/blog', id, 'index.html');
    if (!existsSync(page)) continue;
    const cards = readFileSync(page, 'utf8').match(/id="free-range-banner-title"/g) ?? [];
    if (cards.length !== (data.aiFree ? 1 : 0)) errors.add('文末 Free Range 卡片与 aiFree 不一致：' + file);
}
for (const path of ['projects', 'terms', '_archive', '.obsidian', 'vault']) {
    if (existsSync(join('dist', path))) errors.add('意外发布：' + path);
}
if (errors.size) throw Error([...errors].join('\n'));
console.log('站内链接检查通过，共 ' + pages.length + ' 个 HTML 文件。');

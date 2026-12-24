import { realpathSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, unlinkSync, copyFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { Document, Scalar, parse } from 'yaml';
import { slug } from 'github-slugger';
import { marked } from 'marked';
import sharp from 'sharp';
import { attachmentKind, indexAttachments, mediaPlayer } from './attachments.mjs';
import { parseContentDate } from '../src/utils/date-utils.ts';
import { scanMusic } from './music.mjs';

const out = '.jellypark';
function files(dir) {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (/^[._]/.test(entry.name) || entry.isSymbolicLink()) return [];
        const path = join(dir, entry.name);
        return entry.isDirectory() ? files(path) : [path];
    });
}

// 只清理上一次生成的文件，避免删除用户文件。
function output() {
    const paths = new Set();
    const keep = (path) => paths.add(path);
    function save(path, content, source) {
        const target = join(out, path);
        paths.add(path);
        mkdirSync(dirname(target), { recursive: true });
        if (source) {
            if (!existsSync(target) || statSync(source).mtimeMs > statSync(target).mtimeMs || statSync(source).size !== statSync(target).size)
                copyFileSync(source, target);
        } else if (!existsSync(target) || !readFileSync(target).equals(Buffer.from(content))) writeFileSync(target, content);
    }
    function finish() {
        const manifest = join(out, 'manifest.json');
        for (const path of existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : []) {
            const target = resolve(out, path);
            if (!paths.has(path) && target.startsWith(resolve(out) + '/') && existsSync(target)) unlinkSync(target);
        }
        writeFileSync(manifest, JSON.stringify([...paths]));
    }
    return { save, finish, keep };
}

function readNotes() {
    const now = Date.now();
    let nextPublication = Infinity;
    const notes = [];
    for (const section of ['blog', 'pages']) {
        for (const file of files('vault/' + section).filter((f) => f.endsWith('.md'))) {
            const raw = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
            const header = raw.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
            if (!header) {
                console.warn('缺少 metadata，跳过 ' + file);
                continue;
            }
            const data = parse(header[1]);
            if (!data) continue;
            if (section === 'blog') {
                // 显式留空的发布时间始终表示草稿。仍兼容旧格式的文章。
                if (!Object.hasOwn(data, 'published')) {
                    data.published = data.isDraft ? null : data.publishDate;
                    // 旧版 Astro 把纯日期读成 UTC 零点，保留这个已发布的时间。
                    if (typeof data.published === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.published)) {
                        data.published += 'T00:00:00Z';
                    }
                }
                if (data.published == null || (typeof data.published === 'string' && !data.published.trim())) continue;
                const published = parseContentDate(data.published).getTime();
                if (published > now) {
                    nextPublication = Math.min(nextPublication, published);
                    continue;
                }
                data.updated ??= data.updatedDate;
                data.featured ??= data.isFeatured;
                data.aiFree ??= data.isAiFree;
                for (const key of ['publishDate', 'updatedDate', 'isDraft', 'isFeatured', 'isAiFree']) delete data[key];
                // 不把未填写的可选字段写进生成后的 YAML。
                for (const key of ['created', 'updated', 'featured', 'aiFree']) {
                    if (data[key] == null) delete data[key];
                }
            } else if (data.isDraft) continue;
            const id = basename(file, '.md').normalize('NFC');
            if (
                !id ||
                (section === 'pages' && ['index', 'blog', 'music', 'gallery', 'tags', 'rss.xml'].includes(id)) ||
                /[?#%]/.test(id) ||
                (section === 'blog' && /^\d+$/.test(id))
            )
                throw Error('文件名与路由冲突：' + file);
            const url = (section === 'blog' ? '/blog/' : '/') + encodeURIComponent(id) + '/';
            if (notes.some((n) => n.url === url)) throw Error('重复地址：' + file);
            if (!Array.isArray(data.aliases ?? [])) throw Error('aliases 应为列表：' + file);
            const names = [id, data.title, ...(data.aliases ?? []), relative('vault', file).slice(0, -3)].filter(Boolean);
            notes.push({ data, file, id, section, url, names, body: raw.slice(header[0].length), links: new Set(), photos: [] });
        }
    }
    return { notes, nextPublication };
}

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const imagePattern = /!\[([^\]\n]*)\]\((?:<([^>]+)>|([^\n)]+))\)/g;
async function convert(note, notes, { save, keep }, attachments, tracks) {
    // 代码中的示例保持原样。
    const code = [];
    let body = note.body.replace(/^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$|`+[^`\n]+`+/gm, (raw) => '\u0000' + (code.push(raw) - 1) + '\u0000');
    body = body.replace(/(?<!!)\[([^\]\n]*)\]\((?:<([^>]+)>|([^\s)]+))\)/g, (raw, label, wrapped, plain) => {
        const href = wrapped || plain;
        if (/^(?:\w+:|\/|#)/.test(href)) return raw;
        const file = attachments.find(note.file, decodeURIComponent(href));
        return file ? attachments.download(file, label) : raw;
    });
    body = body.replace(/(!?)\[\[([^\]\n]+)\]\]/g, (_, embed, value) => {
        const [ref, label] = value.split('|');
        const explicitMusic = ref.startsWith('music/') || ref.startsWith('../music/');
        const trackRef = ref.replace(/^(?:\.\.\/)?music\//, '');
        const music = tracks.filter((track) => track.path === trackRef || (!explicitMusic && basename(track.path) === trackRef));
        const attachment = explicitMusic ? undefined : attachments.find(note.file, ref);
        if (music.length > 1 && !attachment) throw Error(note.file + ' 曲目重名，请指定 music 路径：' + ref);
        if (!attachment && music.length === 1) {
            const track = music[0];
            const url = '/music/' + track.id.split('/').map(encodeURIComponent).join('/') + '/';
            return embed ? mediaPlayer('audio', track.src) : '<a href="' + url + '">' + escape(label || track.title) + '</a>';
        }
        if (attachment && embed) {
            const kind = attachmentKind(ref);
            if (kind === 'audio' || kind === 'video') return mediaPlayer(kind, attachments.publish(attachment));
            if (kind === 'file') return attachments.download(attachment, label);
        }
        if (embed) return '![' + (/^\d+(x\d+)?$/.test(label) ? '' : (label ?? '')) + '](<' + ref + '>)';
        if (attachment) return attachments.download(attachment, label);
        const [name, heading] = ref.split('#');
        const key = (name.startsWith('.') ? relative('vault', join(dirname(note.file), name)) : name).replace(/\.md$/, '').normalize('NFC');
        const exact = notes.filter((n) => n.id === key);
        const matches = !name ? [note] : exact.length ? exact : notes.filter((n) => n.names.some((alias) => String(alias).normalize('NFC') === key));
        if (matches.length > 1) throw Error(note.file + ' 存在同名双链：' + ref);
        const target = matches[0];
        if (!target) {
            console.warn(note.file + ' 未发布或未找到：' + ref);
            return label || name;
        }
        const text = label || target.data.title;
        return '[' + text + '](' + target.url + (heading ? '#' + slug(heading) : '') + ')';
    });
    const photos = new Map();
    for (const [raw, alt, wrapped, plain] of body.matchAll(imagePattern)) {
        const ref = (wrapped || plain).replace(/\s+"[^"]*"$/, '');
        if (/^(?:\w+:|\/)/.test(ref)) continue;
        const path = wrapped ? ref : decodeURIComponent(ref);
        const local = join(dirname(note.file), path);
        const attachment = attachments.find(note.file, path);
        const file = attachment?.file ?? (existsSync(local) ? local : join('vault', path));
        if (!attachment && (!existsSync(file) || !realpathSync(file).startsWith(realpathSync('vault/' + note.section) + '/')))
            throw Error(note.file + ' 找不到图片：' + ref);
        const bytes = readFileSync(file);
        const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
        const src = '/images/' + hash + '.webp';
        const thumb = '/images/' + hash + '-small.webp';
        // 文件指纹不变时沿用本地成品，编辑文字不重新压缩整个相册。
        if (existsSync(out + '/public' + src) && existsSync(out + '/public' + thumb)) {
            keep('public' + src);
            keep('public' + thumb);
            const info = await sharp(out + '/public' + src).metadata();
            photos.set(src, { src, thumb, width: info.width, height: info.height });
        } else {
            const image = sharp(bytes, { animated: true }).rotate();
            const { data, info } = await image
                .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
                .webp({ quality: 90 })
                .toBuffer({ resolveWithObject: true });
            save('public' + src, data);
            save(
                'public' + thumb,
                await sharp(bytes).rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 83 }).toBuffer()
            );
            photos.set(src, { src, thumb, width: info.width, height: info.pageHeight ?? info.height });
        }
        body = body.replace(raw, () => '![' + alt + '](' + src + ')');
    }
    body = body.replace(/^>\s*\[!gallery\][^\n]*(?:\n>[^\n]*)*/gim, (block) => {
        const content = block
            .split('\n')
            .slice(1)
            .map((line) => line.replace(/^>\s?/, ''))
            .join('\n');
        const images = [...content.matchAll(imagePattern)];
        const [raw, alt, , src] = images[0] ?? [];
        const photo = photos.get(src);
        if (images.length !== 1 || !photo) throw Error(note.file + ' 每个 gallery 需要一张本地图片');
        const caption =
            content.replace(raw, '').trim() ||
            block
                .split('\n')[0]
                .replace(/^>\s*\[!gallery\]/i, '')
                .trim() ||
            alt;
        const anchor = 'photo-' + (note.photos.length + 1);
        note.photos.push({ ...photo, caption, anchor, alt: alt || caption });
        return (
            '<figure id="' +
            anchor +
            '"><img loading="lazy" src="' +
            src +
            '" alt="' +
            escape(alt || caption) +
            '" width="' +
            photo.width +
            '" height="' +
            photo.height +
            '">' +
            (caption ? '<figcaption>' + escape(caption) + '</figcaption>' : '') +
            '</figure>\n'
        );
    });
    note.body = body.replace(/\u0000(\d+)\u0000/g, (_, i) => code[i]);
    marked.walkTokens(marked.lexer(note.body), (token) => {
        if (token.type === 'link' && token.href.startsWith('/')) note.links.add(decodeURI(token.href.split('#')[0]).replace(/\/$/, ''));
    });
}

export async function prepare() {
    const outputs = output();
    const { save, finish } = outputs;
    for (const dir of ['blog', 'pages']) mkdirSync(join(out, dir), { recursive: true });
    for (const file of files('public')) save(file, null, file);
    const { notes, nextPublication } = readNotes();
    const attachments = indexAttachments(files('vault/attachments'), save);
    const tracks = await scanMusic(files('vault/music'), save);
    for (const note of notes) await convert(note, notes, outputs, attachments, tracks);
    for (const n of notes) {
        const backlinks = notes.filter((m) => m !== n && m.links.has(decodeURI(n.url.slice(0, -1)))).map((m) => ({ url: m.url, title: m.data.title }));
        const header = new Document({ ...n.data, photos: n.photos, backlinks });
        if (n.section === 'blog') {
            // 让日期解析器拿到原字符串，避免 YAML 把无时区的时间提前转成 UTC。
            for (const key of ['created', 'published', 'updated']) {
                const date = header.get(key, true);
                if (date instanceof Scalar && typeof date.value === 'string') date.type = Scalar.QUOTE_DOUBLE;
            }
        }
        save(n.section + '/' + n.id + '.md', '---\n' + header.toString() + '---\n' + n.body);
    }
    finish();
    return nextPublication;
}

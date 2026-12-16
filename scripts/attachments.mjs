import { basename, dirname, extname, join, relative } from 'node:path';

const audio = new Set(['.mp3', '.m4a', '.ogg', '.wav', '.flac', '.opus', '.aac']);
const video = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv', '.mkv']);
const images = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.heic', '.heif', '.tiff', '.tif', '.svg', '.bmp']);
const root = 'vault/attachments';
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// 仅索引附件目录，按 Obsidian 的最短路径规则查找。重名时要求补充目录。
export function indexAttachments(files, save) {
    const entries = files.map((file) => ({ file, path: relative(root, file).normalize('NFC') }));
    function find(note, ref) {
        const name = ref.normalize('NFC');
        const explicit = name.startsWith('.') ? relative('vault', join(dirname(note), name)) : name;
        const full = explicit.startsWith('attachments/');
        const matches = entries.filter(({ path }) => (full ? 'attachments/' + path === explicit : path === name || path.endsWith('/' + name)));
        if (matches.length > 1) throw Error(note + ' 附件重名，请指定路径：' + ref);
        if (!matches.length && full) throw Error(note + ' 找不到附件：' + ref);
        return matches[0];
    }
    function publish({ file, path }) {
        // 保留既有 /documents/ 地址，按原有目录层级区分同名下载。
        save('public/documents/' + path, null, file);
        return '/documents/' + path.split('/').map(encodeURIComponent).join('/');
    }
    function download(entry, label) {
        return '<a href="' + publish(entry) + '" download>' + escape(label || basename(entry.path)) + '</a>';
    }
    return { find, publish, download };
}

export function attachmentKind(path) {
    const ext = extname(path).toLowerCase();
    if (audio.has(ext)) return 'audio';
    if (video.has(ext)) return 'video';
    if (images.has(ext)) return 'image';
    return 'file';
}

export function mediaPlayer(kind, url) {
    const videoAttributes = kind === 'video' ? ' playsinline style="max-width:100%;height:auto"' : '';
    return '<' + kind + ' controls preload="metadata"' + videoAttributes + ' src="' + url + '"></' + kind + '>';
}

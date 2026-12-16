import { parseFile } from 'music-metadata';
import { basename, dirname, extname, relative } from 'node:path';
import { statSync } from 'node:fs';
import sharp from 'sharp';

const formats = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.opus': 'audio/ogg' };
export async function scanMusic(files, save) {
    const tracks = [];
    for (const file of files) {
        const ext = extname(file);
        const type = formats[ext.toLowerCase()];
        if (!type) continue;
        const path = relative('vault/music', file);
        const list = dirname(path) === '.' ? 'Music' : dirname(path);
        // 原有 MP3 不含标签，保留首发日期、署名和 RSS 下载地址。
        const legacy = path === 'Mixing/zhuzhenfangqing.mp3';
        const { common, format } = await parseFile(file, { duration: true });
        const id = legacy ? 'zhuzhenfangqing' : path.slice(0, -ext.length);
        if (tracks.some((t) => t.id === id)) throw Error('重复的音频地址：' + file);
        const dest = '/musics/' + (legacy ? 'zhuzhenfangqing/zhuzhenfangqing.mp3' : path);
        save('public' + dest, null, file);
        const picture = common.picture?.[0]?.data ?? files.find((f) => dirname(f) === dirname(file) && /^cover\.(png|jpe?g|webp)$/i.test(basename(f)));
        const url = dest.split('/').map(encodeURIComponent).join('/');
        const cover = picture ? dest + '.webp' : '';
        if (picture) save('public' + cover, await sharp(picture).resize(480, 480).webp().toBuffer());
        tracks.push({
            id,
            path,
            list,
            title: common.title || (legacy ? '逐帧放晴' : basename(file, ext)),
            artist: common.artist || (legacy ? 'Yue萱子' : ''),
            album: common.album ?? '',
            duration: format.duration ?? 0,
            number: common.track.no ?? 0,
            date: legacy ? '2026-04-30' : (common.date ?? ''),
            src: url,
            type,
            cover: cover ? url + '.webp' : '',
            size: statSync(file).size
        });
    }
    tracks.sort((a, b) => a.list.localeCompare(b.list) || a.number - b.number || a.title.localeCompare(b.title, 'zh-CN', { numeric: true }));
    save('tracks.json', JSON.stringify(tracks));
    return tracks;
}

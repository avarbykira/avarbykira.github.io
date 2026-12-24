import { prepare } from './vault.mjs';
import { resolve } from 'node:path';

export default function vault() {
    let nextPublication;
    return {
        name: 'jellypark-vault',
        hooks: {
            'astro:config:setup': async () => {
                nextPublication = await prepare();
            },
            'astro:server:setup': ({ server, logger }) => {
                let timer;
                let pending = Promise.resolve();
                let publicationTimer;
                function refresh() {
                    pending = pending.then(async () => {
                        nextPublication = await prepare();
                        schedule();
                    }).catch((err) => logger.error(String(err)));
                }
                function schedule() {
                    clearTimeout(publicationTimer);
                    if (Number.isFinite(nextPublication)) {
                        // Node 定时器最多支持约 24.8 天。
                        publicationTimer = setTimeout(refresh, Math.min(nextPublication - Date.now(), 2 ** 31 - 1));
                        publicationTimer.unref();
                    }
                }
                schedule();
                server.watcher.once('close', () => {
                    clearTimeout(timer);
                    clearTimeout(publicationTimer);
                });
                server.watcher.add([resolve('vault'), resolve('public')]);
                server.watcher.on('all', (_, file) => {
                    if (![resolve('vault'), resolve('public')].some((root) => file.startsWith(root + '/') && !/\/[._]/.test(file.slice(root.length)))) return;
                    clearTimeout(timer);
                    timer = setTimeout(refresh, 200);
                });
            }
        }
    };
}

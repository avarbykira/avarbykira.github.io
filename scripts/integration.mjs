import { prepare } from './vault.mjs';
import { resolve } from 'node:path';

export default function vault() {
    return {
        name: 'jellypark-vault',
        hooks: {
            'astro:config:setup': async () => {
                await prepare();
            },
            'astro:server:setup': ({ server, logger }) => {
                let timer;
                let pending = Promise.resolve();
                server.watcher.add([resolve('vault'), resolve('public')]);
                server.watcher.on('all', (_, file) => {
                    if (![resolve('vault'), resolve('public')].some((root) => file.startsWith(root + '/') && !/\/[._]/.test(file.slice(root.length)))) return;
                    clearTimeout(timer);
                    timer = setTimeout(() => {
                        pending = pending.then(prepare).catch((err) => logger.error(String(err)));
                    }, 200);
                });
            }
        }
    };
}

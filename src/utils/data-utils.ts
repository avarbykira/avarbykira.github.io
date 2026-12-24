import { type CollectionEntry } from 'astro:content';
import { slugify } from './common-utils';

export function sortItemsByDateDesc(
    itemA: CollectionEntry<'blog'>,
    itemB: CollectionEntry<'blog'>
) {
    return itemB.data.published.getTime() - itemA.data.published.getTime();
}

export function getAllTags(posts: CollectionEntry<'blog'>[]) {
    const groups = new Map<string, { id: string; name: string; posts: CollectionEntry<'blog'>[] }>();
    for (const post of posts) {
        for (const name of post.data.tags) {
            const id = slugify(name);
            if (!id) continue;
            const group = groups.get(id) ?? { id, name, posts: [] };
            if (group.posts.at(-1) === post) continue;
            group.posts.push(post);
            groups.set(id, group);
        }
    }
    return [...groups.values()];
}

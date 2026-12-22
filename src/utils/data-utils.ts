import { type CollectionEntry } from 'astro:content';
import { slugify } from './common-utils';

const tagNames: Record<string, string> = {
    life: '生活',
    thoughts: '随想',
    health: '健康',
    blog: '博客',
    habit: '习惯',
    relationship: '关系',
    music: '音乐',
    create: '创作',
    friends: '朋友',
    coding: '代码',
    ai: 'AI',
    tips: '小技巧',
    quote: '引用',
    plan: '计划',
    trip: '旅行'
};

export function getTagName(tag: string) {
    const id = slugify(tag);
    return Object.hasOwn(tagNames, id) ? tagNames[id] : tag;
}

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
            const group = groups.get(id) ?? { id, name: getTagName(name), posts: [] };
            if (group.posts.at(-1) === post) continue;
            group.posts.push(post);
            groups.set(id, group);
        }
    }
    return [...groups.values()];
}

import type { SiteConfig } from '../types';

const siteConfig: SiteConfig = {
    website: 'https://www.tcli.me',
    title: '水母公园 Jellypark',
    subtitle: '在不易发现的浅滩之上，水母正慢慢伸展触角。',
    description: '在不易发现的浅滩上，水母在这里伸展触角。',
    headerNavLinks: [
        {
            text: 'Home',
            href: '/'
        },
        {
            text: 'Blog',
            href: '/blog'
        },
        {
            text: 'Gallery',
            href: '/gallery'
        },
        {
            text: 'Tags',
            href: '/tags'
        }
    ],
    footerNavLinks: [
        {
            text: 'RSS',
            href: '/rss.xml'
        },
        {
            text: 'Now',
            href: '/now'
        }
    ],
    socialLinks: [],
    hero: {
        title: '',
        text: '***欢迎到访水母公园！***🪼 \n\n在这里我会分享我最近的生活和感想、我参与制作的音乐、以及我拍的照片。\n\n我希望把这里打造成「**让人觉得舒适和有趣的空间**」，如果你好奇这里会如何演化，就请用 [RSS 订阅](/rss.xml)，或者收藏我的博客吧！',
        actions: []
    },
    subscribe: {
        enabled: true,
        title: '用 RSS 收到水母公园的新文章',
        href: '/rss.xml',
        buttonText: '订阅 RSS'
    },
    postsPerPage: 8
};

export default siteConfig;

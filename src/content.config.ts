import { glob } from 'astro/loaders';
import { defineCollection, z, type ImageFunction } from 'astro:content';
import { parseContentDate } from './utils/date-utils';

const imageSchema = (image: ImageFunction) =>
    z.object({
        src: image(),
        alt: z.string().optional()
    });

const seoSchema = (image: ImageFunction) =>
    z.object({
        title: z.string().min(5).max(120).optional(),
        description: z.string().min(15).max(160).optional(),
        image: imageSchema(image).optional(),
        pageType: z.enum(['website', 'article']).default('website')
    });
const contentDateSchema = z.union([z.string(), z.date()]).transform((value, ctx) => {
    try {
        return parseContentDate(value);
    } catch (error) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: error instanceof Error ? error.message : 'Invalid date.'
        });

        return z.NEVER;
    }
});

const shared = {
    title: z.string().min(1),
    backlinks: z.array(z.object({ url: z.string(), title: z.string() })).default([]),
    photos: z
        .array(
            z.object({
                src: z.string(),
                thumb: z.string(),
                width: z.number(),
                height: z.number(),
                alt: z.string(),
                caption: z.string(),
                anchor: z.string()
            })
        )
        .default([])
};

const notes = (section: string) => glob({ pattern: '*.md', base: '.jellypark/' + section, generateId: ({ entry }) => entry.slice(0, -3) });

const blog = defineCollection({
    loader: notes('blog'),
    schema: ({ image }) =>
        z.object({
            ...shared,
            excerpt: z.string().optional(),
            publishDate: contentDateSchema,
            updatedDate: contentDateSchema.optional(),
            isAiFree: z.boolean().default(false),
            isDraft: z.boolean().default(false),
            isFeatured: z.boolean().default(false),
            tags: z.array(z.string()).default([]),
            seo: seoSchema(image).optional()
        })
});

const pages = defineCollection({
    loader: notes('pages'),
    schema: ({ image }) =>
        z.object({
            ...shared,
            seo: seoSchema(image).optional()
        })
});

export const collections = { blog, pages };

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const base = './src/content';

function getSlug(name: string) {
  return name
    .normalize('NFD') // splits accents from letters, so only the accent is dropped
    .toLowerCase()
    .replace(/[^\w\s.()'-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

const info = defineCollection({
  loader: glob({ base, pattern: 'info.md' }),
  schema: z.object({
    name: z.string(),
    shortName: z.string(),
    role: z.string(),
    intro: z.string(),
    about: z.string(),
    github: z.string(),
    linkedin: z.string(),
    website: z.string(),
    languages: z.array(z.object({ name: z.string(), level: z.string() })),
    links: z.array(z.object({ label: z.string(), href: z.string() })),
  }),
});

const about = defineCollection({ loader: glob({ base, pattern: 'about.md' }) });

const projects = defineCollection({
  loader: glob({
    base,
    pattern: 'projects/*.md',
    generateId: ({ data }) => getSlug(String(data.name)),
  }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      images: z.array(image()).optional(),
      company: z.string(),
      startDate: z.coerce.date(),
      endDate: z.coerce.date().optional(),
      description: z.string().optional(),
      summary: z.string(),
      skills: z.array(z.string()),
    }),
});

const experience = z.object({
  company: z.string(),
  description: z.string().optional(),
  location: z.string(),
  link: z.string().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
});

const experiences = defineCollection({
  loader: glob({ base, pattern: 'experiences.md' }),
  schema: z.object({
    experiences: z.array(
      z.discriminatedUnion('type', [
        experience.extend({ type: z.literal('work'), position: z.string() }),
        experience.extend({ type: z.literal('education'), title: z.string() }),
      ]),
    ),
  }),
});

export const collections = { info, about, projects, experiences };

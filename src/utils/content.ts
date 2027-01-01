import { type CollectionEntry, getCollection } from 'astro:content';
import { getDateRange } from '@/utils/date';

/** For the collections that are a single file. */
export async function getFile<Name extends 'info' | 'about' | 'experiences'>(
  name: Name,
): Promise<CollectionEntry<Name>> {
  const [entry] = await getCollection(name);
  if (!entry) throw new Error(`${name}.md is missing`);
  return entry;
}

/** Newest first. */
export async function getExperiences() {
  const { data } = await getFile('experiences');

  // Public pages only get the month and year of jobs. Only the full CV has the degree dates.
  return data.experiences
    .map(({ startDate, endDate, ...rest }, index) => ({
      ...rest,
      id: `experience-${index}`,
      dates: rest.type === 'work' ? getDateRange(startDate, endDate) : '',
    }))
    .reverse();
}

/** Newest first. */
export async function getProjects() {
  const projects = await getCollection('projects');
  const companies = (await getExperiences()).map((it) => it.company);

  for (const { id, data } of projects) {
    if (!companies.includes(data.company)) {
      throw new Error(`The company of ${id} is not in experiences.md`);
    }
  }

  return projects.sort(
    (a, b) => b.data.startDate.getTime() - a.data.startDate.getTime(),
  );
}

/** The same name on two pages tells the browser it's the same thing. */
export function getTransitionName(projectId: string) {
  return `view-transition-name: project-${projectId.replace(/[^\w-]/g, '_')}`;
}

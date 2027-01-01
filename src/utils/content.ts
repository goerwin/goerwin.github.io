import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';
import {
  ExperiencesSchema,
  GeneralContentSchema,
  InfoSchema,
  ProjectsSchema,
} from '@/content/schemas';
import { getDateRange } from '@/utils/date';

const contentsDir = path.join(process.cwd(), 'src/content');

// Splits a content file into its settings (the YAML between the "---" lines) and its text.
function parseContentFile(fileStr: string) {
  const match = /^---\r?\n(.*?)\r?\n---(?:\r?\n|$)(.*)$/s.exec(fileStr);

  return {
    data: match?.[1] ? parse(match[1]) : {},
    content: match?.[2] ?? fileStr,
  };
}

export async function getInfo() {
  const fileStr = await readFile(path.join(contentsDir, 'info.md'), 'utf-8');
  const contentFile = parseContentFile(fileStr);

  return InfoSchema.parse({
    ...contentFile.data,
    content: contentFile.content,
  });
}

export async function getAbout() {
  const fileStr = await readFile(path.join(contentsDir, 'about.md'), 'utf-8');
  const contentFile = parseContentFile(fileStr);

  return GeneralContentSchema.parse({
    ...contentFile.data,
    content: contentFile.content,
  });
}

export async function getExperiences() {
  const fileStr = await readFile(
    path.join(contentsDir, 'experiences.md'),
    'utf-8',
  );
  const contentFile = parseContentFile(fileStr);
  const experiences = ExperiencesSchema.parse(contentFile.data.experiences);

  // Public pages only get the month and year of jobs. Only the full CV has the rest.
  return experiences.map(({ startDate, endDate, ...rest }, index) => ({
    ...rest,
    id: `experience-${index}`,
    dates:
      rest.type === 'work' ? getDateRange(startDate, endDate, 'short') : '',
  }));
}

function getSlug(name: string) {
  return name
    .normalize('NFD') // splits accents from letters, so only the accent is dropped
    .toLowerCase()
    .replace(/[^\w\s.()'-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

async function getProjectFiles() {
  const projectsContentDir = path.join(contentsDir, 'projects');
  const fileNames = await readdir(projectsContentDir);

  return fileNames
    .filter((it) => /\.md$/.test(it))
    .map((filename) => ({
      filename,
      fullPath: path.join(projectsContentDir, filename),
    }));
}

async function getProject(fullPath: string) {
  const projectStr = await readFile(fullPath, 'utf-8');
  const projectFile = parseContentFile(projectStr);

  return {
    ...projectFile.data,
    slug: getSlug(projectFile.data.name),
    content: projectFile.content,
  };
}

export async function getProjects() {
  const projectFiles = await getProjectFiles();
  const projects = await Promise.all(
    projectFiles.map((it) => getProject(it.fullPath)),
  );

  return ProjectsSchema.parseAsync(projects);
}

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import grayMatter from 'gray-matter';
import {
  ExperiencesSchema,
  GeneralGrayMatterSchema,
  InfoSchema,
  ProjectsSchema,
} from '@/content/schemas';

const contentsDir = path.join(process.cwd(), 'src/content');

export async function getInfo() {
  const fileStr = await readFile(path.join(contentsDir, 'info.md'), 'utf-8');
  const grayMatterFile = grayMatter(fileStr);

  return InfoSchema.parse({
    ...grayMatterFile.data,
    content: grayMatterFile.content,
  });
}

export async function getAbout() {
  const fileStr = await readFile(path.join(contentsDir, 'about.md'), 'utf-8');
  const grayMatterFile = grayMatter(fileStr);

  return GeneralGrayMatterSchema.parse({
    ...grayMatterFile.data,
    content: grayMatterFile.content,
  });
}

export async function getExperiences() {
  const fileStr = await readFile(
    path.join(contentsDir, 'experiences.md'),
    'utf-8',
  );
  const grayMatterFile = grayMatter(fileStr);
  return ExperiencesSchema.parse(grayMatterFile.data.experiences);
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
  const grayMatterParsedProject = grayMatter(projectStr);

  return {
    ...grayMatterParsedProject.data,
    slug: getSlug(grayMatterParsedProject.data.name),
    content: grayMatterParsedProject.content,
  };
}

export async function getProjects() {
  const projectFiles = await getProjectFiles();
  const projects = await Promise.all(
    projectFiles.map((it) => getProject(it.fullPath)),
  );

  return ProjectsSchema.parseAsync(projects);
}

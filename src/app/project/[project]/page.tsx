import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { getInfo, getProjects } from '@/utils/content';
import { getDateRange } from '@/utils/date';

// todo: move expenser app to also a page in here

type Props = {
  params: Promise<{ project: string }>;
};

export default async function ProjectPage({ params }: Props) {
  const { project: projectSlug } = await params;
  const projects = await getProjects();
  const project = projects.find((it) => it.slug === projectSlug);

  if (!project) {
    return notFound();
  }

  const info = await getInfo();

  return (
    <main className="mx-auto max-w-172 px-6 pt-[clamp(2.5rem,11vh,7rem)] pb-24">
      <Link href="/" className="link text-dim">
        {info.shortName}
      </Link>

      <h1 className="mt-10 text-2xl leading-snug font-medium text-balance">
        {project.name}
      </h1>
      <p className="text-dim">
        {project.company},{' '}
        {getDateRange(project.startDate, project.endDate, 'short')}
      </p>
      <p className="mt-6 text-pretty">{project.description}</p>

      {project.images ? (
        <div className="mt-8 flex snap-x [scrollbar-width:thin] [scrollbar-color:var(--color-line)_transparent] gap-3 overflow-x-auto pb-4">
          {project.images.map((src, idx) => (
            <Image
              key={src}
              src={src}
              alt={`${project.name}, screen ${idx + 1}`}
              width={800}
              height={450}
              className="w-[88%] shrink-0 snap-start rounded-md object-cover only:w-full"
            />
          ))}
        </div>
      ) : null}

      <div className="project-content border-line mt-8 border-t pt-8">
        <ReactMarkdown>{project.content}</ReactMarkdown>
      </div>

      <h2 className="text-dim mt-12">Built with</h2>
      <p className="mt-2 text-pretty">{project.skills.join(', ')}</p>
    </main>
  );
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { project: projectSlug } = await props.params;
  const projects = await getProjects();
  const project = projects.find((it) => it.slug === projectSlug);

  if (!project) return {};

  return { title: project.name, description: project.description };
}

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((it) => ({ project: it.slug }));
}

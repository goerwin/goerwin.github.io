import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Project } from '@/content/schemas';
import { getExperiences, getInfo, getProjects } from '@/utils/content';
import { getDateRange } from '@/utils/date';
import { MoreProjects } from './MoreProjects';

const visibleProjects = 6;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="text-dim mb-3">{title}</h2>
      {children}
    </section>
  );
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <Link
      href={`/project/${project.slug}`}
      className="group border-line block border-t py-4"
    >
      <div className="justify-between gap-5 sm:flex">
        <h3 className="link decoration-transparent group-hover:decoration-current">
          {project.name}
        </h3>
        <p className="text-dim shrink-0">
          {project.company},{' '}
          {getDateRange(project.startDate, project.endDate, 'short')}
        </p>
      </div>
      <p className="text-dim text-pretty">{project.summary}</p>
    </Link>
  );
}

export default async function HomePage() {
  const info = await getInfo();
  const jobs = (await getExperiences())
    .reverse()
    .filter((it) => it.type === 'work');
  const projects = (await getProjects()).sort(
    (a, b) => b.startDate.getTime() - a.startDate.getTime(),
  );

  return (
    <main className="mx-auto max-w-172 px-6 pt-[clamp(2.5rem,11vh,7rem)] pb-24">
      <header className="flex items-center gap-4">
        <Image
          src="/assets/avatar.jpg"
          alt=""
          width={56}
          height={56}
          priority
          className="rounded-full"
        />
        <div className="leading-snug">
          <h1 className="font-medium">{info.shortName}</h1>
          <p className="text-dim">{info.role}</p>
        </div>
      </header>

      <p className="mt-8 text-pretty">{info.intro}</p>

      <ul className="text-dim mt-5 flex gap-6">
        {info.links.map((it) => (
          <li key={it.href}>
            <a href={it.href} target="_blank" rel="noopener" className="link">
              {it.label}
            </a>
          </li>
        ))}
      </ul>

      <Section title="Where I've worked">
        <ul>
          {jobs.map((it) => (
            <li key={it.id} className="border-line border-t py-4">
              <div className="flex justify-between gap-5">
                <h3>
                  {it.link ? (
                    <a
                      href={it.link}
                      target="_blank"
                      rel="noopener"
                      className="link decoration-transparent"
                    >
                      {it.company}
                    </a>
                  ) : (
                    it.company
                  )}
                </h3>
                <p className="text-dim shrink-0">{it.dates}</p>
              </div>
              <p className="text-dim">{it.position}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Projects">
        {projects.slice(0, visibleProjects).map((it) => (
          <ProjectRow key={it.slug} project={it} />
        ))}
        <MoreProjects>
          {projects.slice(visibleProjects).map((it) => (
            <ProjectRow key={it.slug} project={it} />
          ))}
        </MoreProjects>
      </Section>

      <Section title="About">
        <p className="text-pretty">{info.about}</p>
      </Section>
    </main>
  );
}

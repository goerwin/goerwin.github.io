import type { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';

export interface Props {
  id?: string;
  children?: ReactNode;
  title: string;
  subtitle: string;
  link?: string;
  items?: string[];
  markdownContent?: string;
}

export default function ExperienceBox(props: Props) {
  return (
    <div className="experience-box" id={props.id}>
      <h2>
        {props.title} — <span>{props.subtitle}</span>
      </h2>

      {props.link ? (
        <a href={props.link} target="_blank" rel="noopener">
          {props.link}
        </a>
      ) : null}

      {props.items?.map((it) => (
        <p key={it}>{it}</p>
      ))}

      {props.markdownContent ? (
        <div className="experience-box-markdown">
          <ReactMarkdown>{props.markdownContent}</ReactMarkdown>
        </div>
      ) : null}
    </div>
  );
}

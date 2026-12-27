'use client';

import Image from 'next/image';
import { useState } from 'react';
import { projects } from '@/content/projects';

export default function Projects() {
  const [current, setCurrent] = useState(1);
  const project = projects[current];

  return (
    <section className="proj" id="projects">
      <div>
        <h2 className="pen">Projects</h2>
        <ul className="list">
          {projects.map(({ title, kind }, i) => (
            <li key={title}>
              <button
                type="button"
                aria-controls="project"
                aria-expanded={i === current}
                onClick={() => setCurrent(i)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setCurrent(i)}
              >
                {title}
                <small>{kind}</small>
              </button>
            </li>
          ))}
        </ul>
        <div className="blurb" id="project" aria-live="polite">
          <p>{project.about}</p>
          <p>{project.tech}</p>
          {project.code && (
            <p>
              <a href={project.code}>See the code on GitHub</a>
            </p>
          )}
        </div>
      </div>

      <div className="view">
        <div className="pic">
          {projects.map(({ title, image, alt, whole }, i) => (
            <Image
              key={title}
              src={image}
              alt={alt}
              fill
              sizes="(max-width: 760px) 92vw, 52vw"
              className={[i === current && 'on', whole && 'whole'].filter(Boolean).join(' ')}
              aria-hidden={i !== current}
            />
          ))}
        </div>
        {/* a new key writes the title out again */}
        <div key={current} className="over write" aria-hidden="true">
          {project.title}
        </div>
      </div>
    </section>
  );
}

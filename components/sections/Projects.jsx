import Image from 'next/image';
import { projects } from '@/content/projects';

// The couture house: a room for each project, with its picture on the wall.
export default function Projects() {
  return (
    <section id="projects">
      <div className="title">
        <h2 className="pen">Projects</h2>
      </div>
      {projects.map(({ title, about, tech, code, image, alt }) => (
        <article key={title}>
          <canvas className="still" role="img" aria-label={alt} />
          <Image className="photo" src={image} alt={alt} sizes="(max-width: 760px) 92vw, 46vw" />
          <div className="words">
            <h3 style={{ '--n': title.length }}>{title}</h3>
            <p>{about}</p>
            <p className="meta">{tech}</p>
            {code && (
              <p className="meta">
                <a href={code}>See the code on GitHub</a>
              </p>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

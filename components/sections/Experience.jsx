import { jobs } from '@/content/site';

const bold = (text) =>
  text
    .replace(/(?<=\p{L})\/(?=\p{L})/gu, '/\u200b') // a line may break after a slash between words
    .split('**')
    .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

// The blue room: the words of each job, beside the picture that hangs there for it.
export default function Experience() {
  return (
    <section id="experience">
      <div className="title">
        <h2 className="pen">Experience</h2>
      </div>
      {jobs.map(({ id, name, role, org, when, points }) => (
        <article key={id}>
          <canvas className="still" aria-hidden="true" />
          <div className="words">
            <h3 style={{ '--n': name.length }}>{name}</h3>
            <p className="meta">{role}</p>
            <p className="meta small">
              {org !== name && (
                <>
                  {org}
                  <br />
                </>
              )}
              {when}
            </p>
            <ul>
              {points.map((point) => (
                <li key={point}>{bold(point)}</li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </section>
  );
}

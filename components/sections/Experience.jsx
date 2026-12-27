import { jobs } from '@/content/site';

const bold = (text) => text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

// Two frames on a reel of film. lib/stage/reel.js lays them out and opens the one you point at.
export default function Experience() {
  return (
    <section className="exp" id="experience">
      <h2 className="pen">Experience</h2>
      <div className="film">
        <div className="track">
          <div className="strip">
            <canvas className="base" aria-hidden="true" />
            {jobs.map((job) => (
              <article key={job.id} className="cell" data-m="rest" data-look={job.id}>
                <canvas className="raw" aria-hidden="true" />
                <canvas className="neg" aria-hidden="true" />
                <canvas className="look" aria-hidden="true" />
                <h3>{job.name}</h3>
                <div className="sum">
                  {job.summary}
                  <small>{job.when}</small>
                  <i>Read more</i>
                </div>
                <div className="all" id={`job-${job.id}`}>
                  <p>
                    {job.role}
                    <span>
                      {job.org}, <i>{job.when}</i>
                    </span>
                  </p>
                  <ul>
                    {job.points.map((point) => (
                      <li key={point}>{bold(point)}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  aria-expanded="false"
                  aria-controls={`job-${job.id}`}
                  aria-label={`${job.org}, ${job.when}`}
                />
              </article>
            ))}
            <div className="cell blank" aria-hidden="true">
              <canvas className="raw" />
            </div>
          </div>
          <div className="glow" />
        </div>
        <canvas className="can" aria-hidden="true" />
      </div>
    </section>
  );
}

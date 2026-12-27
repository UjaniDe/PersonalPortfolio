import { about, intro, journey, skills } from '@/content/site';
import { ABOUT, WALK_LENGTH } from '@/lib/stage/timeline';

// Typed letter by letter; screen readers get the whole sentence at once.
function Typed({ text, from }) {
  let n = from;
  return (
    <p>
      <span className="vh">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span className="wd">
              {[...word].map((letter, i) => (
                <i key={i} style={{ '--n': n++ }}>
                  {letter}
                </i>
              ))}
            </span>
          </span>
        ))}
      </span>
    </p>
  );
}

const lettersBefore = (i) => about.slice(0, i).join('').replaceAll(' ', '').length;

// One long scroll: a polaroid of a street, the walk along it, the gallery wall and the study.
export default function Walk() {
  return (
    <section className="walk" style={{ '--length': `${WALK_LENGTH * 100}svh` }}>
      <span id="about" style={{ '--at': ABOUT }} />
      <div className="stage">
        <h1 className="vh">Ujani De</h1>
        <div className="card" aria-hidden="true" />
        <div className="frame">
          <canvas
            className="street"
            role="img"
            aria-label="An ink drawing of a street in perspective, with an arcade, shopfronts and a dome beyond. Five people stand along it, leading to an archway"
          />
        </div>
        <canvas className="sig" aria-hidden="true" />
        <p className="cap">{intro}</p>
        <p className="go">Scroll to walk in</p>

        <ol className="journey" aria-label="My journey so far">
          {journey.map(({ step, note }) => (
            <li key={step}>
              <b>{step}</b>
              <span>{note}</span>
            </li>
          ))}
        </ol>

        <div className="about">
          <div className="plate">
            <h2>Hi, I’m Ujani</h2>
            {about.map((text, i) => (
              <Typed key={i} text={text} from={lettersBefore(i)} />
            ))}
            <div className="close" aria-hidden="true">
              <span className="stamp">
                UJANI DE<small>VELLORE, INDIA</small>
              </span>
              <canvas className="signed" />
            </div>
            <span className="glass" />
          </div>
          <figure className="booth" role="img" aria-label="A frame of black and white photographs of Ujani">
            <div className="shots" aria-hidden="true" />
            <p aria-hidden="true">me, in black and white</p>
            <span className="glass" />
          </figure>
        </div>

        <section className="vinyl" id="skills" aria-labelledby="skills-title">
          <canvas className="disc" aria-hidden="true" />
          <h2 className="pen" id="skills-title">
            Here are some <em>technologies</em> I have been working with:
          </h2>
          <div className="sleeve">
            <div>
              {skills.map(({ group, names }) => (
                <ul key={group} aria-label={group}>
                  {names.map((name) => (
                    <li key={name}>
                      <button type="button">{name}</button>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}

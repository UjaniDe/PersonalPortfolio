import { contacts } from '@/content/site';

export default function Contact() {
  return (
    <section className="out" id="contact">
      <canvas className="back" aria-hidden="true" />
      <div className="big">
        <h2>
          Say
          <br />
          hello
        </h2>
        <canvas className="sign" aria-hidden="true" />
      </div>
      <ul className="links">
        {contacts.map(({ label, text, href }) => (
          <li key={label}>
            <a href={href}>
              <b>{label}</b>
              <span>{text}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="foot">
        <p>Designed, drawn and built by Ujani De, 2026</p>
        <p className="clock">Vellore, India</p>
      </div>
    </section>
  );
}

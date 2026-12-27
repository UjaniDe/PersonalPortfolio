const sections = [
  ['#about', 'About'],
  ['#experience', 'Experience'],
  ['#projects', 'Projects'],
  ['#contact', 'Contact'],
];

export default function Header() {
  return (
    <header className="bar">
      <nav aria-label="Sections">
        {sections.map(([href, name]) => (
          <a key={href} href={href}>
            {name}
          </a>
        ))}
      </nav>
    </header>
  );
}

// Everything the site says. Change the words here; the drawings and layout follow.

export const intro = 'Computer science student building software people use.';

// the five people along the street, nearest first
export const journey = [
  { step: 'UI/UX', note: 'Where I started' },
  { step: 'Front end', note: 'React for BITS Sarthi' },
  { step: 'Full stack', note: 'Sahasini, VinHack 2025 winner' },
  { step: 'Apps', note: 'Taruner Swapno, in Flutter' },
  { step: 'AI', note: 'What I’m working with now' },
];

export const about = [
  'I spend most of my days somewhere between code, design, books, and far too many half-finished ideas. As a Computer Science student, I love building things that are both functional and meaningful.',
  'In my free time I’m nerdy about tech gadgets and love literary fiction.',
];

// pressed into the record, in this order
export const skills = [
  { group: 'Languages', names: ['Java', 'Python', 'TypeScript', 'JavaScript', 'C++', 'SQL'] },
  { group: 'Frameworks', names: ['React', 'Next.js', 'Node.js', 'Express', 'Flutter'] },
  { group: 'Tools', names: ['PostgreSQL', 'Git', 'GitHub', 'Figma', 'Railway', 'Neon', 'Postman'] },
];

export const skillNames = skills.flatMap((s) => s.names);

// `id` also picks the figure drawn beside the job, see lib/sketch/models.js. **Double stars** make bold.
export const jobs = [
  {
    id: 'nic',
    name: 'NIC',
    role: 'Software Development Intern',
    org: 'National Informatics Centre (NIC), MeitY',
    when: 'May 2026 – July 2026',
    summary: 'A government scholarship app for 100,000+ students, built from scratch.',
    points: [
      'Shipped **Taruner Swapno**, a Flutter and Node.js/PostgreSQL government scholarship app built from scratch to serve **100,000+** Class 11 students across the state with zero downtime.',
      'Secured Aadhaar identity verification via West Bengal’s UDIN API, protecting 100% of user records with JWT authentication, SHA‑256 hashing and client-side Verhoeff checksums.',
      'Architected a PostgreSQL approval workflow with two independent submission flows and a full audit trail, cutting manual verification time by **40%** before the official NIC handoff.',
    ],
  },
  {
    id: 'bits',
    name: 'BITS Sarthi',
    role: 'Software Development Intern',
    org: 'BITS Sarthi',
    when: 'Apr 2025 – Aug 2025',
    summary: 'Mock tests, payments and analytics for BITSAT/JEE aspirants.',
    points: [
      'Built and maintained the **React** frontend of **bitssarthi.in**, an ed-tech platform for BITSAT/JEE aspirants: mock test delivery, authentication, and checkout for plans from ₹49/test to ₹5K packages via Razorpay.',
      'Developed the **Delta‑20** cohort’s analytics dashboard, showing per-question timing, chapter-wise accuracy and weak areas, on a platform that reached **>90%** client satisfaction and **₹10L+** in revenue.',
    ],
  },
];

export const contacts = [
  { label: 'Email', text: 'ujani.de2024@vitstudent.ac.in', href: 'mailto:ujani.de2024@vitstudent.ac.in' },
  {
    label: 'LinkedIn',
    text: 'linkedin.com/in/ujani-de-b557a1351',
    href: 'https://linkedin.com/in/ujani-de-b557a1351',
  },
  { label: 'GitHub', text: 'github.com/UjaniDe', href: 'https://github.com/UjaniDe' },
];

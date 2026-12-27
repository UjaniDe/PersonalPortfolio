import collision from '@/assets/projects/collision.webp';
import portal from '@/assets/projects/portal.jpg';
import reiterate from '@/assets/projects/reiterate.jpg';
import sahasini from '@/assets/projects/sahasini.jpg';

// Each has a room of its own in the couture house, see lib/lens/workrooms.js. `kind` is on the plate under its
// picture there.
export const projects = [
  {
    title: 'Reiterate',
    kind: 'AI research',
    about:
      'Ask an AI the same thing as different people, and see how the answer changes. It runs 100+ prompt variants per experiment and compares sentiment, certainty and length side by side.',
    tech: 'React, Node.js, MongoDB, Gemini API',
    image: reiterate,
    alt: 'The Reiterate app comparing two answers to the same question',
  },
  {
    title: 'Sahasini',
    kind: 'Safety map',
    about:
      'A safety map built from people’s own reports, with live incident updates and heatmaps. Winner of VinHack 2025, chosen from 200+ teams.',
    tech: 'React, FastAPI, PostgreSQL, WebSockets',
    image: sahasini,
    alt: 'The Sahasini home page with a linocut drawing of three women',
  },
  {
    title: 'Student portal',
    kind: 'Scholarships',
    about:
      'Taruner Swapno, the scholarship app from my NIC internship. Students verify their identity with an OTP and submit declarations from their phone.',
    tech: 'Flutter, Node.js, PostgreSQL, JWT',
    code: 'https://github.com/UjaniDe/taruner-swapno-backend',
    image: portal,
    alt: 'The Taruner Swapno student login screen beside its code',
  },
  {
    title: 'Collision alert',
    kind: 'Hardware',
    about:
      'A warning system for blind turns. Laser, touch and ultrasonic sensors on an ESP32 send alerts through Arduino IoT Cloud in real time.',
    tech: 'ESP32, C++, Arduino IoT Cloud',
    image: collision,
    alt: 'A laptop, breadboard and ultrasonic sensors held up by hand',
  },
];

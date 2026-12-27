import Header from '@/components/Header';
import Sketch from '@/components/Sketch';
import Contact from '@/components/sections/Contact';
import Experience from '@/components/sections/Experience';
import Projects from '@/components/sections/Projects';
import Walk from '@/components/sections/Walk';

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Walk />
        <Experience />
        <Projects />
        <Contact />
      </main>
      <Sketch />
    </>
  );
}

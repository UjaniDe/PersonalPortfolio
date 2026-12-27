import Header from '@/components/Header';
import Sketch from '@/components/Sketch';
import Contact from '@/components/sections/Contact';
import Experience from '@/components/sections/Experience';
import Lens from '@/components/sections/Lens';
import Projects from '@/components/sections/Projects';
import Walk from '@/components/sections/Walk';

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Walk />
        <Lens>
          <Experience />
          <Projects />
        </Lens>
        <Contact />
      </main>
      <Sketch />
    </>
  );
}

'use client';

import { useEffect } from 'react';
import { start } from '@/lib/stage/start';

// Brings the drawings to life. The words are already on the page by the time this runs.
export default function Sketch() {
  useEffect(() => start(), []);
  return null;
}

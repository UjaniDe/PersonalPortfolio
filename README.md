# Ujani De, portfolio

A one-page portfolio drawn in ink. Scrolling walks you out of a polaroid, along a street, up to a gallery wall and
into a study, then on to experience, projects and contact. Built with [Next.js](https://nextjs.org); the drawings
are plain canvas, with no animation libraries.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Where things are

| To change | Look in |
| --- | --- |
| Any of the words, skills or jobs | `content/site.js` |
| Projects and their pictures | `content/projects.js`, `assets/projects/` |
| The photographs on the gallery wall | `assets/gallery.webp` (one sheet, 8 by 5) and `lib/stage/photos.js` |
| Colours, type and layout | `app/globals.css`, `app/styles/` |
| How long each part of the walk lasts | `lib/stage/timeline.js` |
| The drawings themselves | `lib/sketch/` |

`components/` holds the page as ordinary markup. `lib/sketch/` draws (a small pen-and-marker engine in `ink.js`, then
the street, people, study, record and film), and `lib/stage/` ties the drawings to scrolling and pointing.
People who ask their device for less motion get the same page as a set of still pictures.

The fonts are under the Open Font License, see `app/fonts/OFL.txt`.

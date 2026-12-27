# Ujani De, portfolio

A one-page portfolio drawn in ink. Scrolling walks you out of a polaroid, along a street, up to a gallery wall and
into a study. Then you look through a round fisheye lens: into a blue room for experience, and through a couture house,
room by room, for projects. Built with [Next.js](https://nextjs.org); the drawings are plain canvas and WebGL, with no
animation or 3D libraries.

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
| How long each part of experience and projects lasts | the gaps between the words in `app/styles/lens.css` |
| Where the eye goes and when the lights change there | `lib/stage/route.js` |
| The drawings of the walk | `lib/sketch/` |
| The drawings behind the lens | `lib/lens/` (`office.js` is the blue room, `courtyard.js` the street, `workrooms.js` the four rooms) |

`components/` holds the page as ordinary markup, and `lib/stage/` ties the drawings to scrolling and pointing.
`lib/sketch/` draws the walk: a small pen-and-marker engine in `ink.js`, then the street, people, study and record.
`lib/lens/` draws the rest. Its two places are drawn once, in a worker, as flat shapes and lines in space; `glass.js`
then bends them through the lens on the graphics card.

People who ask their device for less motion get the same page as a set of still pictures. A browser without WebGL 2
gets the words and photographs of the projects instead of the lens.

The fonts are under the Open Font License, see `app/fonts/OFL.txt`.

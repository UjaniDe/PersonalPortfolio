// The walk, in screen heights of scrolling: the polaroid opens, the street goes by, you stop at the
// gallery wall, go through the door, listen to the record, then dive into its label.
export const OPEN = 0.55;
export const STREET = 2.35;
export const HOLD = 0.45;
export const ENTER = 1.2;
export const PLAY = 1.25;
export const DIVE = 0.6;

export const GALLERY = OPEN + STREET;
export const LEAVE = GALLERY + HOLD;
export const SIT = LEAVE + ENTER;
export const UP = SIT + PLAY;
export const END = UP + DIVE;

// where a link to About leads: in front of the gallery wall
export const ABOUT = GALLERY + HOLD * 0.5;

// one more screen while the last frame holds and the glass comes up over it, and one to scroll away behind that
export const WALK_LENGTH = END + 2;

// depth along the street, in metres: where you stop, and the wall in front of you
export const HOLDZ = 41.55;
export const WALL = 48;

// height of the header, in pixels (also --bar in globals.css)
export const BAR = 52;

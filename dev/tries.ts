// What else visitors do in the lessons of the shelf, besides the ways that a lesson names. dev/film-kit.ts plays it on real computers, and the page must read each screen right.
import type { Step } from "../lessons/kit";
import { HOME, WRAPS } from "../lessons/picture";
import { square } from "../lessons/slides";

/** `want`: which screen it is then. Without it, none that the teacher knows. `lost`: how somebody gets lost. `first`: what they do before that. `own`: words of their own with letters that aren't on every keyboard. */
export type Tried = { visitors?: { name: string; want?: string; do: Step[] }[][]; lost?: Step[]; first?: Step[]; own?: string };
export const TRIES: Record<string, Tried> = {
  cards: {
    own: "Ọlá \"Big\" Dẹ́mi", lost: [["click", 266, 223], ["wait", 0.5]],
    visitors: [
      [ // the list has another choice than the teacher's, and then somebody closes it
        { name: "Tunde alone", want: undefined, do: [["click", 266, 223], ["wait", 0.5], ["click", 634, 149], ["wait", 0.8]] },
        { name: "no list", want: undefined, do: [["click", 733, 149], ["wait", 0.8]] },
      ],
      [ // all the lines again, after a cell was clicked
        { name: "a cell", want: undefined, do: [["click", 310, 245], ["wait", 0.5]] }, { name: "chosen again", want: "start", do: [["click", 266, 181], ["wait", 0.5]] }, { name: "and pressed", want: "filled", do: [["click", 634, 149], ["wait", 0.8]] },
      ],
    ],
  },
  contents: {
    own: "Ọlá’s peppér soup, and why not", lost: [["key", "esc"], ["wait", 0.4], ["click", 420, 540], ["wait", 0.3], ["key", "a"], ["key", "b"], ["key", "enter"], ["wait", 0.5]],
    visitors: [
      [ // another style, and then the menu of the contents page all alone
        { name: "heading 4", want: undefined, do: [["click", 55, 399]] },
        { name: "update without a chapter", want: undefined, do: [["click", 580, 284], ["wait", 0.5], ["key", "shift+F10"], ["wait", 0.9], ["click", 540, 331]] },
      ],
    ],
  },
  hiss: {
    lost: [["click", 403, 37], ["wait", 0.5]],
    visitors: [
      [ // too short, longer, from right to left, a pause between two words, and all of it
        { name: "a click", want: "start", do: [["click", 260, 440]] }, { name: "too short", want: "short", do: [["drag", 196, 440, 214, 440]] }, { name: "longer", want: "quiet", do: [["drag", 200, 300, 330, 320]] },
        { name: "backwards", want: "quiet", do: [["drag", 335, 500, 184, 500]] }, { name: "a pause", want: "quiet", do: [["drag", 446, 440, 492, 440]] }, { name: "everything", want: "voice", do: [["key", "ctrl+a"]] },
      ],
      [ // presses Play, looks at the box without having shown it any hiss, and leaves it
        { name: "it plays", want: "start", do: [["click", 98, 82], ["wait", 2]] }, { name: "it stops", want: "start", do: [["click", 155, 82]] },
        { name: "an open menu", want: undefined, do: [["click", 403, 37], ["wait", 0.5]] }, { name: "no menu", want: "start", do: [["key", "esc"], ["wait", 0.3], ["key", "esc"]] },
      ],
    ],
  },
  money: {
    own: "Ọlá’s 2 cinemas 1.012,50", lost: [["drag", 811, 286, 640, 270], ["wait", 0.5]],
    visitors: [
      [ // the right word after another one, and then no table at all
        { name: "the day", want: undefined, do: [["drag", 797, 236, 420, 400]] }, { name: "and what for", want: undefined, do: [["drag", 811, 286, 420, 440]] }, { name: "OK all the same", want: undefined, do: [["click", 917, 577], ["wait", 1]] },
      ],
      [{ name: "cancelled", want: undefined, do: [["key", "esc"], ["wait", 0.5]] }],
    ],
  },
  sign: {
    own: "20,150 60,60 90,40 100,70 80,140 90,170 130,120 160,90 170,120 165,160 190,170 230,110;60,200 200,186", lost: [["click", 993, 505], ["wait", 0.8], ["drag", 300, 250, 420, 200], ["wait", 0.5]],
    visitors: [
      [ // the ink first, then the form beside the note, where the note's layer has nothing but its colour
        { name: "the stem of the d", want: "ink", do: [["click", 230, 515]] }, { name: "beside it", want: "clean", do: [["click", 600, 440]] }, { name: "ok", want: "signed", do: [["click", 1084, 505]] },
        { name: "pushed", want: "signed", do: [["drag", 300, 500, 310, 492]] },
      ],
      [ // the box goes elsewhere, and then away
        { name: "the lower edge", want: "clean", do: [["click", 440, 560]] }, { name: "box aside", want: "clean", do: [["drag", 860, 248, 890, 330]] }, { name: "cancelled", want: undefined, do: [["key", "esc"]] },
      ],
    ],
  },
  slides: {
    first: [["click", ...square(8, 6)], ["wait", 0.5], ["click", 1042, 663], ["wait", 1]], own: "Ọlá’s peppér soup needs a taster", lost: [["click", 250, 250], ["wait", 0.6]],
    visitors: [
      [ // red after yellow, and then the button that only closes the master
        { name: "yellow", want: "pale", do: [["click", ...square(0, 1)]] }, { name: "red", want: "picked", do: [["click", ...square(4, 6)]] }, { name: "ok", want: "master", do: [["click", 1042, 663], ["wait", 1]] },
        { name: "closed", want: "closed", do: [["click", 1105, 398], ["wait", 1.2]] }, { name: "a red dozen", want: "all", do: [["click", 476, 150], ["wait", 1.2]] },
      ],
      [ // black, green, and nearly the old brown. Then a yellow dozen
        { name: "black", want: "picked", do: [["click", ...square(0, 0)]] }, { name: "dark green", want: "picked", do: [["click", ...square(10, 8)]] }, { name: "yellow again", want: "pale", do: [["click", ...square(0, 4)]] },
        { name: "ok all the same", want: "faint", do: [["click", 1042, 663], ["wait", 1]] }, { name: "a yellow dozen", want: "faint", do: [["click", 476, 150], ["wait", 1.2]] },
      ],
      [{ name: "cancelled", want: "brown", do: [["key", "esc"], ["wait", 0.8]] }, { name: "twelve brown ones", want: undefined, do: [["click", 476, 150], ["wait", 1.2]] }],
    ],
  },
  secret: {
    own: "Ọlá’s peppér", lost: [["key", "ctrl+a"], ["wait", 0.3], ["key", "Delete"], ["wait", 0.5]],
    visitors: [
      [ // too little, further, back again, and away to the side
        { name: "a little", want: "start", do: [["drag", 605, 490, 640, 500]] },
        { name: "far", want: "bare", do: [["drag", 640, 500, 900, 330]] },
        { name: "a click into the words", want: "bare", do: [["click", 520, 490]] },
        { name: "back on top", want: "start", do: [["key", "esc"], ["wait", 0.3], ["drag", 900, 330, 605, 490]] },
      ],
      [ // cuts out the bar itself
        { name: "no bar", want: "bare", do: [["click", 267, 69]] },
        { name: "word", want: "chosen", do: [["double", 530, 490]] },
        { name: "typed over", want: "empty", do: [["key", "x"], ["wait", 0.2], ["key", "BackSpace"]] },
        { name: "undone", want: "empty", /* the word is back, but under the bar, where nobody can see it, and so the page can't either */ do: [["key", "esc"], ["wait", 0.2], ["key", "ctrl+z"], ["wait", 0.3], ["key", "ctrl+z"]] },
      ],
      [ // puts the bar back when there is nothing under it
        { name: "pulled", want: "bare", do: [["drag", 605, 490, 605, 582]] }, { name: "picked", want: "chosen", do: [["double", 530, 490]] }, { name: "cut", want: "empty", do: [["click", 267, 69]] },
        { name: "bar back", want: "empty", do: [["key", "esc"], ["wait", 0.3], ["drag", 605, 582, 605, 490]] },
      ],
    ],
  },
  birthday: {
    own: "31 October", lost: [["key", "esc"], ["wait", 0.4], ["key", "esc"], ["wait", 0.5]],
    visitors: [
      [ // looks along the list, opens it again after a choice, takes the right one, and undoes it
        { name: "over the list", want: "start", do: [["move", 900, 311], ["wait", 0.4]] },
        { name: "chosen", want: "loners", do: [["click", 850, 411]] },
        { name: "chosen again", want: "twins", do: [["click", 920, 155], ["wait", 0.7], ["key", "Up"], ["wait", 0.2], ["key", "enter"]] },
        { name: "ok", want: "cake", do: [["click", 1242, 694]] },
        { name: "a cell", want: "cake", do: [["click", 100, 330]] },
        { name: "undone", want: undefined, do: [["key", "ctrl+z"]] },
      ],
      [ // something else from the list
        { name: "is between", want: undefined, do: [["click", 850, 336]] },
        { name: "cancelled", want: undefined, do: [["click", 1140, 694]] },
      ],
    ],
  },
  picture: {
    own: "Señor Ọlá’s tortoise",
    lost: [["click", 460, 600], ["wait", 0.4], ["key", "ctrl+a"], ["wait", 0.2], ["key", "x"], ["wait", 0.5]],
    visitors: [
      [ // drags before clicking, then puts it right, and goes on
        { name: "dragged first", want: "hole", do: [["drag", ...HOME, 640, 420]] },
        { name: "put right", want: "moved", do: [["click", ...WRAPS[2]]] },
        { name: "somewhere else", want: "moved", do: [["drag", 640, 420, 360, 560]] },
        { name: "after it", want: "moved", do: [["click", ...WRAPS[3]]] },
        { name: "back into the lines", want: "hole", do: [["click", ...WRAPS[0]]] },
      ],
      [ // the last button of the six, a corner of the picture, and a click into the words
        { name: "right through", want: "covers", do: [["click", ...WRAPS[5]]] },
        { name: "dragged on top", want: "covers", do: [["drag", ...HOME, 500, 330]] },
        { name: "undone twice", want: "start", do: [["key", "ctrl+z"], ["wait", 0.4], ["key", "ctrl+z"]] },
        { name: "flows", want: "flow", do: [["click", ...WRAPS[2]]] },
        { name: "clicked the words", want: "flow", do: [["click", 420, 250]] },
        { name: "smaller", want: undefined, do: [["click", ...HOME], ["wait", 0.5], ["drag", 802, 492, 880, 414]] },
      ],
    ],
  },
};

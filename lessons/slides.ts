// Lesson 11: change every slide at once. Twelve reasons for a dog, in LibreOffice Impress.
import type { Box, Kit, Spot } from "./kit";

/** The squares of colour in the box: twelve in a row, ten rows. */
export const square = (column: number, row: number): Spot => [345 + 21 * column, 249 + 21 * row];
const around = ([x, y]: Spot): Box => ({ x: x - 13, y: y - 13, w: 26, h: 26 });
const BLUE = square(8, 6), PALE = square(8, 3), OK: Box = { x: 1005, y: 647, w: 74, h: 32 }, SORTER: Box = { x: 432, y: 134, w: 90, h: 32 };
/** Where the box says what colour it would be. */
export const NEW: Spot = [950, 221];
/** The carpet's colour, that nobody chose. */
export const BROWN = [138, 127, 112];
const GUIDE = "https://help.libreoffice.org/latest/en-US/text/simpress/guide/", IMPRESS = "?DbPAR=IMPRESS"; // without the last part it speaks of pages, as in Draw

export const SLIDES: Kit = {
  id: "slides", title: "Change every slide at once", short: "twelve brown slides", program: "Impress",
  plea: "I’m stuck in twelve brown slides. Open this, and show me where to click:",
  card: { title: "Your Turn: change every slide at once", text: "Zoe is nine and a half, and she wants a dog. She has twelve slides, all as brown as an old carpet. Watch for half a minute. Then the computer in the film is yours, and one colour changes all twelve.", alt: "A box full of colours, open above a brown slide. A hand points at the blue." },
  stages: {
    "one": [["move", 49, 111], ["wait", 0.6], ["click", 49, 111], ["wait", 1.2], ["click", 1105, 273], ["wait", 0.8], ["click", 1040, 329], ["wait", 1.2]],
    "undo": [["click", 1104, 273], ["wait", 0.8], ["click", 1040, 304], ["wait", 1]],
    "master": [["click", 1105, 436], ["wait", 1.4]],
    "box": [["click", 257, 37], ["wait", 0.8], ["click", 318, 254], ["wait", 1.4], ["click", 250, 195], ["wait", 0.8]],
    "your turn": [["move", 700, 610], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Zoe is nine and a half. She wants a dog, and she has twelve slides.",
    "open": "Twelve good reasons, in LibreOffice Impress. And all of them are as brown as the old carpet.",
    "one": "I could colour them one by one. That’s one. Eleven to go.",
    "undo": "No, thank you. I’ll take it back.",
    "master": "Behind all twelve lies one more slide, and nobody ever sees it. It’s called the master.",
    "box": "Whatever happens to the master happens to all of them. So I open its colours.",
    "your turn": "Dogs see blue quite well, by the way. Red, not so much.",
  },
  skipped: "Twelve brown slides, and the one behind them that all of them follow.",
  notes: { "undo": "A slide with a colour of its own doesn’t follow the master any more.", "master": "PowerPoint has one too. It’s called the Slide Master there." },
  looks: { "open": -1, "one": 640, "undo": 640, "master": 640, "box": 100, "your turn": 190 },
  untouched: true,
  scenes: {
    start: {
      say: ["Your turn. {Click} the blue, or any other dark colour."], again: "The colours are open again. {Click} the blue, or any other dark one.", look: 190,
      tip: "The small squares are the colours. The blue is in the ring, but you may take another one.", task: "They have to choose a colour. {Click} on the blue to show them.",
      ways: [{ to: "picked", on: around(BLUE), do: [["click", ...BLUE]], help: "Choose it for me" }, { to: "pale", on: around(PALE), do: [["click", ...PALE]] }, { to: "brown", on: OK, do: [["click", 1042, 663], ["wait", 1]] }],
    },
    pale: {
      say: ["Pretty. But the letters are white, and now nobody can read them.", "{Click} a darker one."], look: 190, tip: "The colours get darker further down. The blue in the ring would do.", task: "Their colour is too light for white letters. They have to choose a darker one.",
      ways: [{ to: "picked", on: around(BLUE), do: [["click", ...BLUE]], help: "Choose it for me" }, { to: "faint", on: OK, do: [["click", 1042, 663], ["wait", 1]] }],
    },
    picked: {
      say: ["Good choice. {Click} OK."], look: 560, low: true, tip: "OK is at the bottom right of the box.", task: "They have chosen a colour. Now they have to press OK, at the bottom right of the box.",
      ways: [{ to: "master", on: OK, do: [["click", 1042, 663], ["wait", 1]], help: "Press it for me" }],
    },
    brown: { say: ["Still brown. No colour was chosen, so nothing happened.", "I’ll open the box again."], look: 190, back: true, task: "They closed the box without a new colour. The teacher opens it again." },
    faint: { say: ["White letters on a light colour. In the last row they’ll think it’s empty.", "I’ll open the box again."], look: 190, back: true, task: "Their colour is too light for white letters. The teacher opens the box again." },
    master: {
      say: ["That’s only the one that nobody sees.", "Now look at the others. {Click} “Slide Sorter”."], look: 190, tip: "It’s the last of the four words above the slide.", task: "The master slide has their colour. They have to press “Slide Sorter”, above the slide.",
      ways: [{ to: "all", on: SORTER, do: [["click", 476, 150], ["wait", 1.2]], help: "Press it for me" }, { to: "closed", on: { x: 1018, y: 382, w: 174, h: 34 }, do: [["click", 1105, 398], ["wait", 1.2]] }],
    },
    closed: {
      say: ["There’s the first one, in your colour.", "And now all of them. {Click} “Slide Sorter”."], look: 0, tip: "It’s the last of the four words above the slide.", task: "They have to press “Slide Sorter”, above the slide, to see all twelve.",
      ways: [{ to: "all", on: SORTER, do: [["click", 476, 150], ["wait", 1.2]], help: "Press it for me" }],
    },
    all: { say: ["All twelve. And you coloured only the one that nobody sees."], look: -1, done: true, task: "They did it. All twelve slides have their colour." },
    yours: { say: [], look: -1, done: true, free: true, task: "That’s a reason of their own, on slide thirteen." },
  },
  watch: [{ x: 200, y: 96, w: 330, h: 74 }, { x: 905, y: 130, w: 320, h: 330 }], rest: [700, 610],
  instead: "{Click} the blue in the ring in this recording", missed: "The recording only answers {click}s on the blue in the ring and on the light blue three rows above it, and then on what the teacher names.",
  own: { button: "Add my own reason", more: "Another reason", ask: "What would be reason thirteen?", title: "My reason", example: "He would eat my homework", put: "Make it a slide", longest: 48, writing: "One more slide. Nobody tells it which colour to take.", done: "Thirteen. And it took your colour all by itself." },
  keep: { button: "Keep the slides", get: "Download the slides", file: "reasons.pptx", type: "application/vnd.openxmlformats-officedocument.presentationml.presentation", saving: "Impress saves them for PowerPoint, master and all.", saved: "In PowerPoint the one behind them all is the Slide Master, on the View tab." },
  manual: { background: { url: `${GUIDE}background.html${IMPRESS}`, find: "How do you change the background of all slides?" }, master: { url: `${GUIDE}masterpage.html${IMPRESS}`, find: "What does a master slide determine?" } },
  line: { "master": "master", "box": "background", "start": "background", "all": "master" },
  home: {
    intro: "In LibreOffice Impress:", steps: [["Choose View, Master Slide.", "background"], "Choose Slide, Slide Properties, and in there Background, Color. Pick one and press OK.", ["Press “Close Master View”. All slides have the colour now, and so does every new one.", "master"]],
    others: [["PowerPoint", "Design, Format Background. Choose the colour, and press Apply to All."], ["Google Slides", "Slide, Change background. Choose the colour, and press Add to theme."]],
  },
  credits: [["Starring", "Zoe", "nine and a half, and very sure about the dog"], ["Waiting outside", "Gravy", "who doesn’t exist yet"], ["Program", "LibreOffice Impress", "free, and the real one"]],
};

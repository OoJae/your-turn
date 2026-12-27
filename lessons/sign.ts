// Lesson 7: sign a form without printing it. The adoption papers of a goldfish, and a name on a yellow note, in GIMP.
import type { Box, Kit, Way } from "./kit";

/** The yellow note on the form, and the dots of the ink on it. The film ends with some white taken out of both. */
export const NOTE: Box = { x: 80, y: 384, w: 372, h: 184 }, isInk = (r: number, g: number, b: number) => b - r > 25 && r < 150 && g < 170;
const PAPER: Way = { to: "clean", on: NOTE, do: [["click", 130, 470]], help: "Click it for me" }, OK: Box = { x: 1044, y: 491, w: 81, h: 28 };
const URL = "https://docs.gimp.org/3.2/en/gimp-filter-color-to-alpha.html";

export const SIGN: Kit = {
  id: "sign", title: "Sign a form without printing it", short: "a goldfish’s papers", program: "GIMP",
  plea: "I’m stuck in the adoption papers of a goldfish. Open this, and show me where to click:",
  card: { title: "Your Turn: sign a form without printing it", text: "Gerald the goldfish can move in today, if somebody signs. Watch for half a minute. Then the computer in the film is yours, and the paper around the name goes with one click.", alt: "Adoption papers for a goldfish, with a yellow note stuck on them. A hand points at the note." },
  stages: {
    "note": [["move", 270, 404], ["wait", 1.2]],
    "menu": [["click", 308, 67], ["wait", 0.9], ["click", 360, 632], ["wait", 1.4]],
    "dropper": [["click", 1112, 353], ["wait", 1]],
    "your turn": [["move", 1160, 680], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Gerald can move in today. His papers only need a name.",
    "open": "Here they are, in GIMP. I signed a yellow note, and laid a picture of it on top.",
    "note": "But it brought its paper along, and that hides the part about the cat.",
    "menu": "So: Colors, Color to Alpha. It makes one colour as clear as glass.",
    "dropper": "White, it says, and that isn’t it. This dropper takes the colour that I show it.",
    "your turn": "And which colour is too much here?",
  },
  skipped: "A form, and a name on a yellow note that covers half of it.",
  notes: { "menu": "Alpha is the word for how much you can see through something.", "note": "Any paper will do, as long as it has one colour." },
  looks: { "note": 0, "menu": 0, "dropper": 700, "your turn": 0 },
  scenes: {
    start: {
      say: ["Your turn. {Click} the yellow paper, beside the name."], again: "The note is back. {Click} its yellow paper.", look: 0,
      tip: "Anywhere on the yellow, but not on the blue letters.", task: "They have to {click} the yellow paper of the note, so that this colour vanishes.",
      ways: [PAPER, { to: "ink", on: NOTE, only: isInk, do: [["click", 272, 515]] }],
    },
    ink: { say: ["That was the ink. Now the name is a hole in the note.", "{Click} the yellow paper instead."], look: 0, tip: "Anywhere on the yellow, but not on the letters.", task: "They took the colour of the ink away. Now they have to {click} the yellow paper instead.", ways: [PAPER] },
    clean: {
      say: ["The paper is gone, and only the ink is left.", "Now press OK, so that it stays like this."], before: 0, look: 720, tip: "OK is the last button in the grey box, at the lower right.",
      task: "The paper is gone. Now they have to press OK.", ways: [{ to: "signed", on: OK, do: [["click", 1084, 505]], help: "Press OK for me" }],
    },
    signed: { say: ["Signed. And there’s the part about the cat again. Better not tell Gerald."], look: 0, done: true, free: true, task: "They did it. The name is on the form, and the paper around it is gone." },
    yours: { say: [], look: 0, done: true, free: true, task: "That’s their own name on the form." },
  },
  watch: [NOTE, { x: 812, y: 343, w: 60, h: 12 }], rest: [1160, 680],
  instead: "{Click} the yellow paper in this recording", missed: "The recording only answers {click}s on the note, and then on OK.",
  own: { kind: "sign", button: "Sign it myself", more: "Sign again", ask: "Sign here. Any scribble will do.", title: "Your signature", example: "20,150 60,60 90,40 100,70 80,140 90,170 130,120 160,90 170,120 165,160 190,170 230,110 260,90 265,130 262,165 290,160 340,100 370,95 372,130 390,160 450,140 520,100;60,200 200,186 360,188 500,172", put: "Put it on the form", longest: 24_000, writing: "Your note goes on top, and I do the same {click}s again.", done: "That’s your name, and no paper around it. You can still push it around." },
  keep: { button: "Keep the papers", get: "Download the papers", file: "adoption.pdf", type: "application/pdf", saving: "GIMP makes a PDF of it.", saved: "Your own forms go the same way. GIMP opens PDFs too." },
  manual: { alpha: { url: URL, find: "What does the Color to Alpha command do with a selected color?" } },
  line: { "menu": "alpha", "dropper": "alpha", "start": "alpha", "ink": "alpha" },
  home: {
    intro: "In GIMP, which opens a PDF as pictures:", steps: ["Write your name on plain paper with a dark pen, and take a picture of it in daylight.", "Open the form in GIMP. Then choose File, Open as Layers, and take the picture of your name.", ["Choose Colors, Color to Alpha. Press the dropper beside Color, {click} the paper, and press OK.", "alpha"], "Bring your name to the right size and place with the Scale tool and the Move tool. Then choose File, Export As, and give it a name that ends in .pdf.", "Some offices want more than a picture of a name. If it matters, ask first."],
    others: [["Preview on a Mac", "Open the PDF, show the Markup tools, and choose Sign. It takes your name from the trackpad or from the camera."], ["Adobe’s free Acrobat Reader", "Open the PDF and choose Fill & Sign."]],
  },
  credits: [["Starring", "Gerald", "a goldfish, who can’t read"], ["Signed by", "Ada O.", "you met her at the party in lesson 2"], ["Program", "GIMP 3.2", "free, and the real one"]],
};

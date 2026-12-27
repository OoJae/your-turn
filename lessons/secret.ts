// Lesson 6: hide a secret so it stays hidden. A recipe with a black bar on it, in LibreOffice Draw.
import type { Box, Kit, Spot } from "./kit";

export const BAR: Box = { x: 466, y: 466, w: 278, h: 48 }, WORD: Box = { x: 448, y: 464, w: 130, h: 52 }, PAGE: Box = { x: 200, y: 126, w: 940, h: 522 }; // the bar as the teacher draws it, where the secret word is (it moves a little while somebody edits it), and the page
const HOLD: Spot = [605, 490], DOWN: Spot = [605, 582], KETCHUP: Spot = [530, 490], SCISSORS: Spot = [267, 69];
const URL = "https://help.libreoffice.org/latest/en-US/text/shared/guide/redaction.html";

export const SECRET: Kit = {
  id: "secret", title: "Hide a secret so it stays hidden", short: "a secret under a black bar", program: "Draw",
  plea: "I’m stuck with a secret under a black bar. Open this, and show me where to click:",
  card: { title: "Your Turn: hide a secret so it stays hidden", text: "Grandma Rose’s recipe has one secret, and somebody has put a black bar over it. Watch for half a minute. Then the computer in the film is yours, and so is the bar.", alt: "A recipe for walnut cake. Its last word is under a black bar, and a hand reaches for the bar." },
  stages: {
    "tool": [["click", 24, 266], ["wait", 1.2]],
    "bar": [["drag", BAR.x, BAR.y, BAR.x + BAR.w, BAR.y + BAR.h], ["wait", 1.2]],
    "your turn": [["move", 1160, 560], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Everybody wants this recipe. One word of it stays in the family.",
    "open": "Here it is, in LibreOffice Draw. It’s a free program for pictures and PDFs.",
    "tool": "The last word is the secret. So I take the tool that draws boxes.",
    "bar": "One black bar, right on top. Now nobody can read it.",
    "your turn": "I could send this to the whole street now. Couldn’t I?",
  },
  skipped: "A recipe, a secret word, and a black bar on top of it.",
  notes: { "bar": "Many secrets in PDFs have been hidden like this. For a while." },
  looks: { "tool": 0, "bar": 180, "your turn": 180 },
  scenes: {
    start: {
      say: ["Your turn. Take the black bar, and pull it down."], again: "The bar is back. Take it, and pull it down.", look: 180,
      tip: "Press on the bar and hold. Move down, and let go.", task: "They have to pull the black bar away. {Click} on the bar to show them.",
      ways: [{ to: "bare", on: BAR, do: [["drag", ...HOLD, ...DOWN]], help: "Pull it for me", plain: true }],
    },
    bare: {
      say: ["There’s the secret. Everybody who gets this can do what you just did.", "So we do it right. Double-{click} the word “ketchup”."], again: "The word is still there. Double-{click} it.", look: 180,
      tip: "Two quick {click}s on the last word, one right after the other.", task: "The secret was only covered. Now they have to double-{click} the word “ketchup”.",
      ways: [{ to: "chosen", on: { x: 472, y: 472, w: 108, h: 36 }, do: [["double", ...KETCHUP]], help: "Choose it for me" }],
    },
    chosen: { say: ["Now the scissors, at the top. They take the word out."], look: 180, tip: "It’s the small pair of scissors in the row above the page.", task: "The word is chosen. Now they have to press the scissors above the page.", ways: [{ to: "empty", on: { x: 251, y: 53, w: 33, h: 33 }, do: [["click", ...SCISSORS]], help: "Press them for me" }] },
    empty: { say: ["Gone. Now there’s nothing under the bar, wherever anybody pulls it."], look: 180, done: true, free: true, task: "They did it. The word is out, so the bar hides nothing any more." },
    yours: { say: [], look: 180, done: true, free: true, task: "That’s their own secret, under the bar. They can pull at it." },
  },
  watch: [PAGE], rest: [1160, 560],
  instead: "{Click} the black bar in this recording", missed: "The recording only answers {click}s on the bar, on the word under it, and then on the scissors.",
  own: { button: "Hide my own secret", more: "Another secret", ask: "What’s your secret ingredient?", title: "and a spoonful of", example: "cold coffee", put: "Put it under the bar", longest: 18, writing: "It goes into the recipe, and the bar goes on top.", done: "Is it hidden? Pull at the bar, and you’ll know." },
  keep: { button: "Keep a safe copy", get: "Download the recipe", file: "recipe.pdf", type: "application/pdf", saving: "I take the word out first. Then Draw makes a PDF.", saved: "This one is safe to send. There’s nothing under its bar." },
  manual: { what: { url: URL, find: "What does redacting documents do with words or portions of a document?" }, export: { url: URL, find: "How are the redaction shapes exported as pixels, so nobody can select or copy the text?", most: 190 } },
  line: { "tool": "what", "bar": "what", "start": "what", "bare": "what", "chosen": "what" },
  home: {
    intro: "In LibreOffice Draw, which opens PDFs too:", steps: ["Take the words out first. Double-click them, and press Delete.", "If you like, put a bar where they were. Now it hides nothing.", ["For a long PDF, choose Tools, Redact, and mark each place. The export then turns the pages into pictures, and the bars into part of them.", "export"]],
    others: [["Word and Google Docs", "The same: first delete the words. A black highlight only colours them, and whoever copies them can read them."]],
  },
  credits: [["Starring", "Grandma Rose’s walnut cake", "you met it at the party in lesson 2"], ["Program", "LibreOffice Draw", "free, and the real one"]],
};

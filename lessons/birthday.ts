// Lesson 5: find who shares your birthday. A list of 23 people, in LibreOffice Calc.
import type { Box, Kit } from "./kit";

/** The open list of reasons, line by line, and the button that ends it all. */
export const LIST: Box = { x: 815, y: 174, w: 195, h: 537 };
const line = (y: number): Box => ({ x: LIST.x, y: y - 12, w: LIST.w, h: 25 }), OK: Box = { x: 1214, y: 678, w: 57, h: 33 };
export const SHEET: Box = { x: 36, y: 222, w: 508, h: 403 }, CHOSEN: Box = { x: 818, y: 143, w: 170, h: 25 }; // the names and days, and the line of the box that shows what was chosen
const URL = "https://help.libreoffice.org/latest/en-US/text/scalc/01/05120100.html";

export const BIRTHDAY: Kit = {
  id: "birthday", title: "Find who shares your birthday", short: "a list of birthdays", program: "Calc",
  plea: "I’m stuck in a list of birthdays. Open this, and show me where to click:",
  card: { title: "Your Turn: find who shares your birthday", text: "Twenty-three people, twenty-three birthdays. Watch for half a minute, then the computer in the film is yours, and so is the click that finds the twins.", alt: "A list of birthdays, and an open list of rules beside it. A hand points at the line that says: is duplicate." },
  stages: {
    "mark": [["drag", 60, 237, 520, 609], ["wait", 1.1]],
    "menu": [["click", 204, 37], ["wait", 0.9], ["click", 240, 390], ["wait", 0.8], ["click", 540, 390], ["wait", 0.8], ["click", 690, 526], ["wait", 1.5]],
    "aside": [["drag", 560, 61, 836, 61], ["wait", 1]],
    "your turn": [["click", 920, 155], ["wait", 0.8], ["move", 1160, 560], ["wait", 0.8]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Twenty-three people work here, and every birthday gets a cake.",
    "open": "Here they are, in LibreOffice Calc. It’s a free program for tables.",
    "mark": "Two who share a day could share a cake. So I mark the whole list.",
    "menu": "Format, Conditional, Condition. That means a colour, but only for some.",
    "aside": "The box goes aside, so that we can watch the list.",
    "your turn": "And this is the question: who gets the colour?",
  },
  skipped: "A list of birthdays, and the question who gets a colour.",
  notes: { "open": "With 23 people in a room, the chance that two share a birthday is one in two.", "menu": "In Excel this is called Conditional Formatting too." },
  looks: { "menu": 170, "aside": 660, "your turn": 660 },
  untouched: true,
  scenes: {
    start: {
      say: ["Your turn. {Click} “is duplicate”, the line in the ring."], again: "The same question again. This time, {click} “is duplicate”.", look: 660,
      tip: "It’s the ninth line of the open list. Duplicate means that something is there more than once.", task: "They have to choose “is duplicate” in the open list. {Click} on it to show them.",
      ways: [{ to: "twins", on: line(386), do: [["click", 850, 386]], help: "Choose it for me" }, { to: "loners", on: line(411), do: [["click", 850, 411]] }],
    },
    twins: { say: ["Duplicate means that it’s there more than once. Now press OK."], look: 720, low: true, tip: "OK is the last button of the box, at the lower right.", task: "They have chosen it. Now they have to press OK.", ways: [{ to: "cake", on: OK, do: [["click", 1242, 694]], help: "Press OK for me" }] },
    loners: { say: ["Not duplicate? That’s everybody who is alone. Press OK, and see."], look: 720, low: true, tip: "OK is the last button of the box, at the lower right.", task: "They chose the other line, so everybody who is alone gets the colour. Now they have to press OK.", ways: [{ to: "others", on: OK, do: [["click", 1242, 694]], help: "Press OK for me" }] },
    others: { say: ["Now everybody has the colour, except the four who matter.", "Useful, but not for cake. I’ll put the question back."], look: 0, back: true, task: "Everybody has the colour, except the four who share a day. The teacher puts the question back." },
    cake: { say: ["There. Chidi and Uma, Greta and Sam. That’s two cakes fewer."], look: 0, done: true, task: "They did it. Whoever shares a birthday has the colour now." },
    yours: { say: [], look: 0, done: true, free: true, task: "That’s their own birthday, and somebody famous who shares it." },
  },
  watch: [SHEET, CHOSEN], rest: [1160, 560],
  instead: "{Click} “is duplicate” in this recording", missed: "The recording only answers {click}s on the two lines with “duplicate”, and on OK.",
  own: { kind: "day", button: "Add my birthday", more: "Another day", ask: "When is your birthday?", title: "My birthday", example: "14 March", put: "Put me on the list", longest: 12, writing: "You go on the list, and I invite somebody who fits.", done: "There you are, at the end. And somebody famous shares your day." },
  keep: { button: "Keep this list", get: "Download the list", file: "birthdays.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", saving: "Calc saves it for Excel, with the rule inside.", saved: "Write your own friends over ours. The colour finds the twins by itself." },
  manual: { duplicate: { url: URL, find: "When is the condition “is duplicate” true for a cell?" }, each: { url: URL, find: "To what is the formatting applied individually, and on what may the condition depend?" } },
  line: { "menu": "each", "aside": "each", "your turn": "duplicate", "start": "duplicate", "twins": "duplicate" },
  home: {
    intro: "In LibreOffice Calc:", steps: ["Mark the list. Leave the years out of the birthdays, or no two of them will be the same.", ["Choose Format, Conditional, Condition, and then “More rules…”.", "each"], ["Choose “is duplicate”, and a style that has a colour. Press OK.", "duplicate"]],
    others: [["Excel", "Mark the list. Choose Home, Conditional Formatting, Highlight Cells Rules, Duplicate Values."], ["Google Sheets", "Choose Format, Conditional formatting, “Custom formula is”. For days in column B, the formula is =COUNTIF(B:B, B1)>1"]],
  },
  credits: [["Starring", "Chidi, Uma, Greta and Sam", "made up, like everybody who works there"], ["Also starring", "366 famous people", "one for every day of the year, from Wikidata"], ["Program", "LibreOffice Calc", "free, and the real one"]],
};

// Lesson 10: see where the money went. Sixty payments and one pivot table, in LibreOffice Calc.
import type { Box, Kit } from "./kit";

/** The four boxes of the pivot table's window: filters, columns, rows and data. Without their edges, where a dotted line comes and goes. */
const BOXES: Box[] = [{ x: 327, y: 229, w: 187, h: 86 }, { x: 534, y: 229, w: 226, h: 86 }, { x: 327, y: 360, w: 187, h: 106 }, { x: 534, y: 360, w: 226, h: 106 }];
const name = (y: number): Box => ({ x: 781, y: y - 12, w: 106, h: 25 }), OK: Box = { x: 875, y: 560, w: 85, h: 34 };
const GUIDE = "https://help.libreoffice.org/latest/en-US/text/scalc/guide/";

export const MONEY: Kit = {
  id: "money", title: "See where the money went", short: "where the money went", program: "Calc",
  plea: "I’m stuck between sixty payments and one question. Open this, and show me where to drag:",
  card: { title: "Your Turn: see where the money went", text: "Sixty payments in December, and nobody knows what for. Watch for half a minute. Then the computer in the film is yours, and you turn sixty lines into six.", alt: "A long list of payments, and a window with four boxes. A hand points at the words What for." },
  stages: {
    "sum": [["move", 600, 256], ["wait", 1]],
    "menu": [["click", 598, 253], ["wait", 0.6], ["click", 146, 37], ["wait", 0.8], ["click", 187, 145], ["wait", 1.5]],
    "box": [["move", 600, 372], ["wait", 1.4]],
    "rows": [["move", 420, 410], ["wait", 1]],
    "your turn": [["move", 1160, 560], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "It was December. Sixty payments, and one question: what for?",
    "open": "Here they are, in LibreOffice Calc. Every bus, every coffee, one line each.",
    "sum": "This small table adds it all up. But a sum doesn’t say where it went.",
    "menu": "It’s called a pivot table. I click on it, and choose Insert, Pivot Table.",
    "box": "This is how it’s made. It adds up “Paid”, that’s all it was told.",
    "rows": "And the box for the rows is empty. So there’s only one line.",
    "your turn": "Let’s give it a word.",
  },
  skipped: "Sixty payments, and a small table that only knows the sum.",
  notes: { "menu": "Excel and Google Sheets have the same thing, with the same name." },
  looks: { "open": 0, "sum": 260, "menu": 60, "box": 330, "rows": 320, "your turn": 340 },
  untouched: true,
  scenes: {
    start: {
      say: ["Your turn. Drag “What for” into the box called Row Fields."], again: "The boxes are as before. Drag “What for” into Row Fields.", look: 316,
      tip: "“What for” is in the list on the right. Hold it, and pull it to the lower left box.", task: "They have to drag “What for” from the right into the box called Row Fields, at the lower left.",
      ways: [{ to: "placed", on: name(286), do: [["drag", 811, 286, 420, 400]], help: "Drag it for me" }, { to: "where", on: name(261), do: [["drag", 806, 261, 420, 400]] }],
    },
    placed: {
      say: ["Good. One line for each thing, then.", "Now press OK."], before: 320, look: 410, tip: "OK is at the lower right of the window.", task: "The word is in its box. Now they have to press OK.",
      ways: [{ to: "summed", on: OK, do: [["click", 917, 577]], help: "Press OK for me" }],
    },
    where: { say: ["“Where” is the name of the shop. Let’s see what comes of it."], look: 340, task: "They dragged the shops into the box. The teacher shows them what comes of it.", then: { to: "shops", do: [["click", 917, 577]] } },
    shops: { say: ["Thirteen shops. Now I know where I was, but not what for.", "I’ll open the boxes again."], look: 320, back: true, task: "The table shows the shops now, and not what the money was for. The teacher opens the boxes again." },
    summed: { say: ["Sixty lines are six now. The rent, the food, and in third place a goldfish.", "Gerald has three castles. I had no idea."], look: 320, done: true, task: "They did it. Sixty payments have become six lines." },
    yours: { say: [], look: 290, done: true, free: true, task: "They added a payment of their own, and the table has a line for it." },
  },
  watch: BOXES, rest: [1160, 560],
  instead: "Drag “What for” into Row Fields, in this recording", missed: "The recording only knows “What for” and “Where”, in the list on the right, and then OK.",
  own: { button: "Add something I bought", more: "Something else", ask: "What did you buy, and what did it cost?", title: "My payment", example: "Cinema 12.50", put: "Add it", longest: 24, writing: "It goes on the list. Then I tell the table to look again, because it never does that by itself.", done: "There it is, with a line of its own. The table knows as soon as you choose Refresh." },
  keep: { button: "Keep the sheet", get: "Download the sheet", file: "december.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", saving: "Calc saves it for Excel, table and all.", saved: "Put your own December in, and the table does the rest." },
  manual: { what: { url: `${GUIDE}datapilot.html`, find: "What does a pivot table let you do?" }, drag: { url: `${GUIDE}datapilot_createtable.html`, find: "How do you add a field to the Row Fields area of a pivot table?" }, refresh: { url: `${GUIDE}datapilot_updatetable.html`, find: "How do you update a pivot table after the source data has changed?" } },
  line: { "sum": "what", "menu": "what", "box": "what", "rows": "drag", "your turn": "drag", "start": "drag", "summed": "refresh" },
  home: {
    intro: "In LibreOffice Calc:", steps: [
      "Click anywhere in your list. Each column needs a name in the first line. Choose Insert, Pivot Table, and press OK.",
      ["Drag what you want a line for into Row Fields, and what has to be added up into Data Fields. Press OK.", "drag"],
      ["Has the list changed? Right-click the table and choose Refresh.", "refresh"]],
    others: [["Excel", "Click in the list, choose Insert, PivotTable, and press OK. Then drag the names into Rows and Values."], ["Google Sheets", "Choose Insert, Pivot table, and press Create. Then press Add beside Rows, and Add beside Values."]],
  },
  credits: [["Starring", "Sixty payments", "22 of them for coffee"], ["Most expensive fish", "Gerald", "156.05, and that’s without the bowl"], ["Program", "LibreOffice Calc", "free, and the real one"]],
};

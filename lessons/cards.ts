// Lesson 9: name cards from a list. Eleven guests and twelve cards, in LibreOffice Writer.
import type { Box, Kit } from "./kit";

/** The three buttons of the list that wake up as soon as a line is chosen, and all twelve cards. */
const button = (x: number): Box => ({ x: x - 16, y: 133, w: 33, h: 32 });
export const CARDS: Box = { x: 180, y: 345, w: 848, h: 325 };
/** Where the chosen lines of the list are blue. */
export const CHOSEN: Box = { x: 430, y: 196, w: 700, h: 78 };
const HELP = "https://help.libreoffice.org/latest/en-US/text/shared/main0212.html";

export const NAME_CARDS: Kit = {
  id: "cards", title: "Make name cards from a list", short: "twelve name cards", program: "Writer",
  plea: "I’m stuck in front of twelve empty name cards. Open this, and show me where to click:",
  card: { title: "Your Turn: make name cards from a list", text: "Eleven guests, twelve empty cards, and nobody wants to type. Watch for half a minute. Then the computer in the film is yours, and one click fills them all.", alt: "A list of guests above twelve cards. Only Maya has a name on hers. A hand points at a small button." },
  stages: {
    "list": [["move", 330, 235], ["wait", 1]],
    "one": [["click", 266, 201], ["wait", 0.8], ["click", 634, 149], ["wait", 1.5]],
    "only": [["move", 600, 520], ["wait", 1]],
    "all": [["click", 266, 181], ["wait", 1]],
    "your turn": [["move", 1130, 500], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Eleven guests, twelve cards, and nobody types a single name.",
    "open": "Here are the cards, in LibreOffice Writer. Each one is waiting for a name.",
    "list": "And here’s the guest list. It knows who comes, and what they bring.",
    "one": "I choose Maya’s line, and press this small button.",
    "only": "Maya has a card. Everybody else has no name, and brings nothing.",
    "all": "The button only takes the lines I’ve chosen. So I choose them all, with this corner.",
    "your turn": "And now the same button again.",
  },
  skipped: "A guest list, and twelve cards. Only Maya has a name so far.",
  notes: { "open": "The words in the pointed brackets are the names of the columns." },
  looks: { "open": 180, "list": 0, "one": 220, "only": 180, "all": 0, "your turn": 420 },
  scenes: {
    start: {
      say: ["Your turn. {Click} the button in the ring."], again: "All the lines are chosen again. {Click} the button in the ring.", look: 420,
      tip: "It’s in the row above the list, the second of three small pages. Its name is “Data to Fields”.", task: "They have to press “Data to Fields”, a small button above the list. {Click} on it to show them.",
      ways: [{ to: "filled", on: button(634), do: [["click", 634, 149]], help: "Press it for me" }, { to: "text", on: button(600), do: [["click", 600, 149]] }, { to: "letters", on: button(667), do: [["click", 667, 149]] }],
    },
    filled: { say: ["Eleven names with one {click}. And no typing mistakes, because nobody typed.", "One card is still free."], look: 180, done: true, task: "They did it. Eleven guests have their cards, and one card is still free." },
    text: { say: ["This one puts the list itself on the page, as a table.", "Good to know, but the cards would stay empty. I’ll close the window."], look: 420, back: true, task: "They pressed the button beside it, which puts the list itself on the page. The teacher closes its window." },
    letters: { say: ["That’s for letters. Five pages of questions, and at the end it says Dear Maya.", "We only want her name. I’ll close it."], look: 220, back: true, task: "They pressed the button for letters, which asks five pages of questions. The teacher closes it." },
    yours: { say: [], look: 420, done: true, free: true, task: "Their own name is on the last card now." },
  },
  watch: [CARDS], rest: [1130, 500],
  instead: "{Click} the button in the ring, in this recording", missed: "The recording only answers {click}s on the three small buttons in the middle, above the list.",
  own: { button: "Put me on the last card", more: "Another name", ask: "And who are you?", title: "My card", example: "Aunt Sam", put: "Invite me", longest: 20, writing: "You go on the list, and then the same button again.", done: "You’re on the list now. You bring a chair, because we only have eleven." },
  keep: { button: "Keep the cards", get: "Download the cards", file: "name-cards.pdf", type: "application/pdf", saving: "All twelve go on one sheet of paper.", saved: "Print it, and cut along the lines." },
  manual: { fields: { url: HELP, find: "What does Data to Fields do?" }, text: { url: HELP, find: "What does the Data to Text button insert?" }, letters: { url: HELP, find: "What does the Mail Merge icon do?" } },
  line: { "one": "fields", "only": "fields", "all": "fields", "your turn": "fields", "start": "fields", "text": "text", "letters": "letters" },
  home: {
    intro: "In LibreOffice:", steps: [
      "Make the list in Calc: a line for each guest, and a name above each column. Save it.",
      "In Writer, choose Insert, Field, More Fields. Under Database, press Browse and pick the list. Then close that window.",
      "Choose File, New, Labels. Pick the list there, bring its columns over with the arrow, and choose the size of a card. Press New Document.",
      ["Choose View, Data Sources. Click the corner of the list, and then “Data to Fields”.", "fields"]],
    others: [["Word", "Keep the list in Excel. Choose Mailings, Start Mail Merge, Labels. Then Select Recipients, Insert Merge Field on the first card, and Update Labels. Finish & Merge fills them all."]],
  },
  credits: [["Starring", "Eleven guests", "You met them in lesson 2"], ["Also invited", "Gerald", "Ada brings him"], ["Program", "LibreOffice Writer", "free, and the real one"]],
};

// Lesson 8: let the contents page write itself. The manual for a goldfish, in LibreOffice Writer.
import type { Box, Kit } from "./kit";

/** The open list of styles, line by line, and the menu of the contents page. */
const style = (y: number): Box => ({ x: 6, y: y - 15, w: 266, h: 31 }), line = (y: number): Box => ({ x: 432, y: y - 13, w: 214, h: 26 });
/** The first words of the lines on the contents page, left of the menu that opens above them. */
export const CONTENTS: Box = { x: 282, y: 240, w: 144, h: 112 }, TITLE: Box = { x: 198, y: 512, w: 330, h: 54 };
const GUIDE = "https://help.libreoffice.org/latest/en-US/text/swriter/guide/";

export const CONTENTS_PAGE: Kit = {
  id: "contents", title: "Let the contents page write itself", short: "a contents page", program: "Writer",
  plea: "I’m stuck in the manual for a goldfish. Open this, and show me where to click:",
  card: { title: "Your Turn: let the contents page write itself", text: "A goldfish has a manual, and one chapter is missing from its contents page. Watch for half a minute. Then the computer in the film is yours, and two clicks put the chapter where it belongs.", alt: "A contents page with three chapters, and an open list of styles. A hand points at Heading 1." },
  stages: {
    "find": [["move", 420, 540], ["wait", 1]],
    "mark": [["click", 420, 540], ["wait", 1]],
    "list": [["click", 174, 108], ["wait", 1.2]],
    "your turn": [["move", 1160, 560], ["wait", 1]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Gerald has a manual now. And nobody typed its contents page.",
    "open": "Here it is, in LibreOffice Writer. It’s a free program for writing.",
    "find": "Page two is about the cat. But the contents page has never heard of it.",
    "mark": "These letters are large, and to Writer that’s only decoration.",
    "list": "So I open the list of styles. They say what a line is, not only how it looks.",
    "your turn": "And this line is the title of a chapter.",
  },
  skipped: "A manual, and a chapter that’s missing from its contents page.",
  notes: { "list": "Word and Google Docs have the same list, and the same names in it." },
  looks: { "find": 180, "mark": 180, "list": 0, "your turn": 0 },
  untouched: true,
  scenes: {
    start: {
      say: ["Your turn. {Click} “Heading 1”, in the ring."], again: "The list is open again. {Click} “Heading 1”.", look: 0,
      tip: "It’s the sixth line of the open list, in dark red letters.", task: "They have to choose “Heading 1” in the open list. {Click} on it to show them.",
      ways: [{ to: "styled", on: style(305), do: [["click", 80, 304]], help: "Choose it for me" }, { to: "smaller", on: style(337), do: [["click", 80, 337]] }, { to: "title", on: style(242), do: [["click", 52, 243]] }],
    },
    styled: { say: ["Now Writer knows that it’s a chapter.", "The contents page doesn’t yet, so I open its menu for you."], look: 190, task: "The line is a chapter now. The teacher opens the menu of the contents page.", then: { to: "menu", do: [["click", 580, 284], ["wait", 0.5], ["key", "shift+F10"], ["wait", 0.9]] } },
    smaller: { say: ["Heading 2 is for a chapter inside another one. The cat deserves Heading 1.", "I’ll open the list again."], look: 190, back: true, task: "They chose Heading 2, which is for a chapter inside another one. The teacher opens the list again." },
    title: { say: ["Now it’s the title of the whole book. The cat would like that.", "But it’s a chapter. I’ll open the list again."], look: 190, back: true, task: "They chose Title, which is for the whole book. The teacher opens the list again." },
    menu: {
      say: ["{Click} “Update Table of Contents”."], look: 190, tip: "It’s the second line of the small menu. Not the fourth one.", task: "They have to choose “Update Table of Contents” in the small menu.",
      ways: [{ to: "listed", on: line(331), do: [["click", 540, 331]], help: "Choose it for me" }, { to: "deleted", on: line(385), do: [["click", 540, 385]] }],
    },
    deleted: { say: ["Deleted. The whole contents page, just like that.", "It happens to everybody once. I’ll bring it back."], look: 190, back: true, task: "They deleted the contents page. The teacher brings it back." },
    listed: { say: ["There’s the cat, on page two. And nobody had to type the number."], look: 420, done: true, task: "They did it. The missing chapter is on the contents page now." },
    yours: { say: [], look: 420, done: true, free: true, task: "That’s a chapter of their own, and the contents page has counted again." },
  },
  watch: [CONTENTS, TITLE], rest: [1160, 560],
  instead: "{Click} “Heading 1” in this recording", missed: "The recording only answers {click}s on Title, Heading 1 and Heading 2, and then in the small menu.",
  own: { button: "Add my own chapter", more: "Another chapter", ask: "What else should people know about Gerald?", title: "My chapter", example: "What he sings at night", put: "Put it in the manual", longest: 34, writing: "It goes in front, and the contents page counts again.", done: "There it is, and all the others have moved by one page." },
  keep: { button: "Keep the manual", get: "Download the manual", file: "manual.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", saving: "Writer saves it for Word, contents and all.", saved: "In Word it goes the same way: Heading 1, and then Update Table." },
  manual: { styles: { url: `${GUIDE}indices_toc.html`, find: "What is the best way to generate a table of contents?", most: 200 }, update: { url: `${GUIDE}indices_edit.html`, find: "What do you right-click and choose to update a table of contents?" } },
  line: { "list": "styles", "your turn": "styles", "start": "styles", "menu": "update" },
  home: {
    intro: "In LibreOffice Writer:", steps: [["Put the cursor into the title of a chapter, and choose “Heading 1” in the list of styles, at the left above the page. Do that for each chapter.", "styles"], "Put the cursor where the contents belong. Choose Insert, Table of Contents and Index, and then the line with the same name. Press OK.", ["After a change, right-click the contents and choose “Update Table of Contents”.", "update"]],
    others: [["Word", "Choose Heading 1 on the Home tab for each chapter. Then References, Table of Contents. After a change, press Update Table."], ["Google Docs", "Choose Heading 1 in the list of styles for each chapter. Then Insert, Table of contents. The round arrow beside it updates it."]],
  },
  credits: [["Starring", "Gerald", "a goldfish. You met him in lesson 7"], ["Not mentioned", "The cat", "and please leave it like that"], ["Program", "LibreOffice Writer", "free, and the real one"]],
};

// Lesson 4: move a picture without wrecking the page. A flyer about a lost cat, in LibreOffice Writer.
import type { Box, Kit, Spot, Step } from "./kit";

/** The six buttons that say what the words do about a picture, from the left: none, on both sides, where there is most room, before it, after it, and right through. */
export const WRAPS = [72, 105, 138, 171, 204, 237].map((x): Spot => [x, 108]);
export const SIDE = 185, PAGE: Box = { x: 236, y: 147, w: 808, h: 515 }; // how large the picture is on the screen, and where the page lies
export const HOME: Spot = [895, 400]; // the picture's middle where the teacher drops it
const THERE: Spot = [420, 372], button = (n: number): Box => ({ x: WRAPS[n][0] - 16, y: 91, w: 33, h: 34 }), press = (n: number): Step[] => [["click", ...WRAPS[n]]];
const cat: Box = { x: HOME[0] - 90, y: HOME[1] - 90, w: 180, h: 180 };

export const PICTURE: Kit = {
  id: "picture", title: "Move a picture without wrecking the page", short: "a picture that wrecks the page", program: "Writer",
  plea: "I’m stuck with a picture that wrecks the page. Open this, and show me where to click:",
  card: { title: "Your Turn: move a picture without wrecking the page", text: "Watch half a minute of someone writing a flyer about a lost cat. Then the computer in the film is yours, and so is the click that makes the words behave.", alt: "A flyer about a lost ginger cat. Its words are torn apart by the cat’s picture." },
  stages: {
    "pick": [["click", 640, 560], ["wait", 1.2]],
    "drag": [["drag", 640, 560, ...HOME], ["wait", 1.4]],
    "your turn": [["move", 120, 175], ["wait", 0.7], ["move", 1160, 560], ["wait", 0.8]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Biscuit is gone. So somebody is writing a flyer.",
    "open": "Here it is, in LibreOffice Writer. It’s a free program for letters.",
    "pick": "His picture is all the way down here. I want it beside the words.",
    "drag": "So I take it, and I put it there. And look what happens.",
    "your turn": "It tore the words apart. These six small buttons decide that.",
  },
  skipped: "A flyer, a cat, and a hole in the middle of the words.",
  notes: { "your turn": "Word has the same six choices, behind the small arch beside a picture." },
  looks: { "pick": 330, "drag": 420, "your turn": 0 },
  scenes: {
    start: {
      say: ["Your turn. {Click} the third button, the one in the ring."], again: "There’s the hole again. {Click} the third button.", look: 0,
      tip: "Six small pictures in a row, above the page. The third one from the left.", task: "They have to press the third of the six small buttons above the page. {Click} on it to show them.",
      ways: [{ to: "flow", on: button(2), do: press(2), help: "Click it for me" }, { to: "flow", on: button(1), do: press(1) }, { to: "flow", on: button(3), do: press(3) }, { to: "covers", on: button(5), do: press(5) }],
    },
    hole: { say: ["He moves, and the hole moves with him. First the third button, the one in the ring."], look: 0, free: true, tip: "Six small pictures in a row, above the page. The third one from the left.", task: "The picture has moved, and so has the hole. They have to press the third of the six small buttons.", ways: [{ to: "moved", on: button(2), do: press(2), help: "Click it for me" }] },
    covers: {
      say: ["Now Biscuit sits on top of the words. That button lets them run on behind him.", "The third button is the kind one. {Click} it."], look: 0,
      tip: "It’s the button in the ring, the third of the six.", task: "The cat sits on the words now. They have to press the third of the six small buttons. {Click} on it to show them.",
      ways: [{ to: "flow", on: button(2), do: press(2), help: "Click it for me" }, { to: "start", on: button(0), do: press(0) }],
    },
    flow: {
      say: ["And the words move over. That was one {click}.", "Now drag Biscuit anywhere you like, and watch the words."], look: 420,
      tip: "Press on the cat and hold. Move to the left, and let go.", task: "The words make room now. They can drag the cat wherever they like.",
      ways: [{ to: "moved", on: cat, do: [["drag", ...HOME, ...THERE]], help: "Drag it for me", plain: true }, { to: "covers", on: button(5), do: press(5) }, { to: "start", on: button(0), do: press(0) }],
    },
    moved: { say: ["The words let him through, wherever he goes. That’s the whole trick."], look: 200, done: true, free: true, task: "They did it. The words make room, wherever the cat goes." },
    yours: { say: [], look: 420, done: true, free: true, task: "That’s their own flyer. They can still drag the picture around." },
  },
  watch: [PAGE], rest: [1160, 560],
  instead: "{Click} the third button above the page in this recording", missed: "The recording only answers {click}s on those six buttons and on the cat.",
  own: { button: "Write my own flyer", more: "Another name", ask: "Somebody else is missing. Who?", title: "Have you seen", example: "Grandma’s teeth", put: "Put it on the flyer", longest: 22, writing: "Every Biscuit on the page gets that name.", done: "There. Now drag the picture to where it looks best." },
  keep: { button: "Keep this flyer", get: "Download my flyer", file: "my-flyer.pdf", type: "application/pdf", saving: "Writer is making a PDF of it.", saved: "That’s your flyer, straight from Writer. Send it to somebody who needs a laugh." },
  manual: { none: { url: "https://help.libreoffice.org/latest/en-US/text/swriter/01/05060200.html", find: "Where does the text in the document appear with the wrap type None?" }, optimal: { url: "https://help.libreoffice.org/latest/en-US/text/swriter/01/05060200.html", find: "What does the Optimal wrap type do with text on the left, the right, or all four sides?" } },
  line: { "drag": "none", "your turn": "none", "start": "optimal", "hole": "optimal", "covers": "optimal" },
  home: {
    intro: "In LibreOffice Writer:", steps: ["Click the picture once. A row of buttons appears above the page.", ["Press “Optimal”, the third of the six small pictures with lines around a square.", "optimal"], "Drag the picture to where you want it. The words make room."],
    others: [["Word", "Click the picture, then the small arch beside it, and choose “Square”."], ["Google Docs", "Click the picture, and choose “Wrap text” in the row below it."]],
  },
  credits: [["Starring", "Biscuit", "a cat that we drew. He isn’t really gone"], ["Program", "LibreOffice Writer", "free, and the real one"]],
};

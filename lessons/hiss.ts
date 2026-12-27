// Lesson 12: take the hiss out of a recording. Grandma Rose's tape, in Audacity. What Audacity plays can be heard: the page follows its playhead (src/kit/hear.tsx).
import type { Box, Kit, Step, Way } from "./kit";

/** The track, from its first moment to its last, and the end of the quiet piece before her first word. */
export const TRACK: Box = { x: 183, y: 167, w: 1067, h: 421 }; const WORDS = 346;
const OK: Box = { x: 732, y: 545, w: 86, h: 35 }, PLAY: Box = { x: 73, y: 56, w: 51, h: 52 };
/** Effect, Noise Removal and Repair, Noise Reduction. The mouse has to go straight across, or the menu closes. */
const NOISE: Step[] = [["click", 403, 37], ["wait", 0.6], ["move", 488, 256], ["wait", 0.8], ["move", 740, 256], ["wait", 0.3], ["click", 752, 337], ["wait", 1.3]];
/** Audacity learns the hiss from what is chosen. Then all of the tape is chosen, and the same box opens once more. */
const LEARN: Step[] = [...NOISE, ["click", 639, 248], ["wait", 1], ["key", "ctrl+a"], ["wait", 0.6], ...NOISE];
const HELLO = "“Hello? Is it running? Good. This is Grandma Rose.”", AS_IT_WAS = "Hear it as it was";
const ways: Way[] = [
  { to: "quiet", on: { x: TRACK.x, y: TRACK.y, w: WORDS - TRACK.x, h: TRACK.h }, do: [["drag", 196, 440, 332, 440]], help: "Drag it for me" },
  { to: "voice", on: { x: WORDS, y: TRACK.y, w: TRACK.x + TRACK.w - WORDS, h: TRACK.h }, do: [["drag", 545, 440, 640, 440]] },
];

export const HISS: Kit = {
  id: "hiss", title: "Take the hiss out of a recording", short: "the hiss on a tape", program: "Audacity",
  plea: "I’m stuck between my grandmother and a lot of hiss. Open this, and show me where to drag:",
  card: { title: "Your Turn: take the hiss out of a recording", text: "Grandma Rose left a tape, and it hisses. Watch for half a minute. Then the computer in the film is yours, and you take the hiss out. You can hear it.", alt: "The wave of a recording with a thick band of noise. A hand points at the quiet piece before the first word." },
  stages: {
    "play": [["click", 98, 82], ["wait", 6.6], ["click", 155, 82], ["wait", 0.6]],
    "hills": [["move", 357, 300], ["wait", 0.5], ["move", 509, 330], ["wait", 0.4], ["move", 590, 290], ["wait", 0.6], ["move", 668, 377], ["wait", 1.2]],
    "only": [["move", 403, 60], ["wait", 1]],
    "your turn": [["move", 264, 330], ["wait", 1.2], ["move", 1160, 560], ["wait", 0.6]],
  },
  say: {
    "leader": "Watch first. Then the computer in the film is yours.",
    "leader, no computer": "Watch first. Then you try it yourself.",
    "card": "Grandma Rose left us a tape. And a great deal of hiss.",
    "open": "Here it is, in Audacity. That’s a free program for sound.",
    "play": HELLO,
    "hills": "Every hill is a word. The thick band along the middle is the hiss, and it never stops.",
    "only": "Audacity can take it out. But first somebody has to show it hiss, and nothing else.",
    "your turn": "Luckily she took her time before she spoke.",
  },
  skipped: "An old tape, with a voice and a great deal of hiss.",
  notes: { "open": "Grandma Rose is an AI voice, and we added the hiss ourselves.", "play": "Switch on the sound, and you hear the tape." },
  looks: { "open": 0, "play": 0, "hills": 150, "only": 60, "your turn": 40 },
  untouched: true,
  scenes: {
    start: {
      say: ["Your turn. Drag across the quiet piece, from the left edge to her first word."], again: "The tape is as before. Drag across the quiet piece, before her first word.", look: 60,
      tip: "Press inside the ring, near its left side, and pull to the right. Stop before the first hill.", task: "They have to drag across the quiet piece at the left, before the first hill.",
      ways, hear: { file: "tape", button: "Hear the tape" },
    },
    short: {
      say: ["A little more. Audacity wants about a second of it."], look: 60, free: true, tip: "Press near the left side of the ring, and pull to the right until just before the first hill.", task: "They chose a piece that is too short. It has to reach from the left edge almost to the first hill.",
      ways, hear: { file: "tape", button: "Hear the tape" },
    },
    quiet: {
      say: ["Nothing but hiss. That’s all it has to know.", "I tell it: this is the noise. Then I choose the whole tape, and open the same box again."], look: 60, task: "They chose nothing but hiss. The teacher shows it to Audacity now, and opens the box for them.",
      then: { to: "box", do: LEARN }, hear: { file: "tape", button: "Hear the tape" },
    },
    box: {
      say: ["Eighteen decibels less, wherever it sounds like that. Now press OK."], look: 330, tip: "OK is at the lower right of the window.", task: "Audacity knows the hiss. Now they have to press OK.",
      ways: [{ to: "clean", on: OK, do: [["click", 775, 563]], help: "Press OK for me" }],
    },
    clean: {
      say: ["The band is gone, and the hills still stand.", "Now press Play. The real one, at the top left."], look: 0, done: true, task: "They did it. The hiss is gone. Now they can press Play and hear it.",
      ways: [{ to: "clean", on: PLAY, do: [["click", 98, 82]] }], hear: { file: "clean", live: true, button: "Press Play for me", before: AS_IT_WAS, then: "And there the tape ends. Of course it does." },
    },
    voice: {
      say: ["That’s her voice, and not the hiss. Let’s see what Audacity makes of it."], look: 200, task: "They chose her voice instead of the hiss. The teacher shows them what comes of it.",
      then: { to: "ruined", do: [...LEARN, ["click", 775, 563], ["wait", 1.2]] }, hear: { file: "tape", button: "Hear the tape" },
    },
    ruined: {
      say: ["The hiss is gone. And so is most of Grandma.", "Press Play, if you dare. After that I’ll put the tape back."], look: 0, back: true, task: "The hiss is gone, but so is most of the voice. The teacher puts the tape back.",
      hear: { file: "ruined", live: true, button: "Press Play for me", then: "She deserves better. I’ll put the tape back." },
    },
    yours: { say: [], look: 0, done: true, free: true, task: "They cleaned a recording of their own.", hear: { file: "", live: true, button: "Press Play for me", before: AS_IT_WAS, then: "The same voice, and a quiet room." } },
  },
  watch: [TRACK], rest: [1160, 560],
  sound: {
    play: PLAY, stop: [155, 82], hush: "Ssssssssssssh…", seconds: 15.72, yours: "This is you.",
    says: [[2.45, "“Hello? Is it running?”"], [3.9, ""], [4.5, "“Good. This is Grandma Rose.”"], [6.8, ""], [7.3, "“The secret in my walnut cake was never ketchup.”"], [10.9, "“I only told people that.”"], [12.6, ""], [13.15, "“What’s really in it, is…”"], [14.9, ""]],
    cuts: { [HELLO]: { from: -0.35, to: 6.95, words: [2480, 2880, 3160, 3360, 4560, 5280, 5560, 5760, 6240] } },
  },
  instead: "Drag across the quiet piece at the left, in this recording", missed: "The recording only knows the quiet piece at the left, her voice, and then OK.",
  own: {
    kind: "voice", button: "Clean my own voice", more: "Another recording", ask: "Eight seconds of you. Say nothing for the first two: they are for the hiss of your room.", title: "My recording", example: "What’s the secret in your cake?", put: "Take the hiss out", longest: 30,
    writing: "I look for the quietest second in it. That’s your hiss. Then the same as before.", done: "Your own hills, without the band. Press Play, and listen.",
  },
  keep: { button: "Keep the recording", get: "Download the recording", file: "my-recording.mp3", type: "audio/mpeg", saving: "Audacity turns it into an MP3.", saved: "An MP3. Every phone and every computer can play it." },
  manual: { what: { url: "https://manual.audacityteam.org/man/noise_reduction.html", find: "What does Noise Reduction do?", most: 180 }, less: { url: "https://manual.audacityteam.org/man/noise_reduction.html", find: "Which noise reduction setting in dB should you use?" } },
  line: { "hills": "what", "only": "what", "start": "what", "box": "less", "clean": "less" },
  home: {
    intro: "In Audacity, which is free for Windows, Mac and Linux:", steps: [
      "Drag across a piece where nobody speaks. A second is enough. When you record something yourself, let the empty room run first.",
      ["Choose Effect, Noise Removal and Repair, Noise Reduction. Press Get Noise Profile, and the box closes.", "what"],
      ["Press Ctrl+A, or Command+A on a Mac. Open the same box again, and press OK. Too much of it, and the voice sounds as if it were under water.", "less"]],
    others: [],
  },
  credits: [["Starring", "Grandma Rose", "an AI voice, by AssemblyAI"], ["Hiss", "Added by us", "she never held a tape recorder"], ["Program", "Audacity", "free, and the real one"]],
};

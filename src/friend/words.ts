// What the page says when two people share a computer.
import { words } from "../../lessons/kit";
import { kitOf } from "../../lessons/shelf";

export const NOBODY = "Your friend";
export const CARD = "Whoever opens this link sees this computer and can point for you. It works until your time is up.";
export const CLOSED = "No more friends today. Too many people have asked for one.";
/** What the friend is told about where the visitor is. `step` comes from the visitor's own page. */
export function task(step: string, phone: boolean) {
  const press = phone ? "Tap" : "Click", other = kitOf(step)?.scenes[step.split(":")[1]]?.task; if (other) return words(other, phone);
  return ({
    click: `They have to click the big sail. ${press} on it to show them.`,
    see: "There, the pink is gone. That was one click.",
    drag: `They can drag the box away now. ${press} on its top bar to show them.`,
    ok: `They have to press OK, at the bottom right of the box. ${press} on it to show them.`,
    undo: "They kept it. Now they can make it all go backwards.",
    old: "That’s how the photo looked before.",
    end: "They did it. One click, and fifty years of pink are gone.",
    lost: "The box closed. The teacher opens it again.",
    gone: "Something went wrong on this computer. They can start again.",
    choose: `They have to choose one of the two buttons in the box. ${press} on the one you’d take.`,
    apart: "Oh no. Only the names moved, and now somebody else has the nut allergy.",
    arrow: `They have to undo that, with the curved arrow at the top. ${press} on it to show them.`,
    together: "Well done. Every guest kept their own row.",
    letter: `They have to press the letter A, above the names. ${press} on it to show them.`,
    sort: `They have to press Sort, the button with A above Z. ${press} on it to show them.`,
    placed: "They did it. They’re on the list, in the right place.",
    lower: `They have to press the arrow that points down, under the list. ${press} on it to show them.`,
    behind: "There, the year went behind the sail. That was one click.",
    pull: "Now they have to pull the year out from behind the sail, by dragging it to the right.",
    there: "They did it. The year stands behind the sail.",
    dare: "What happens if they press the same arrow once more?",
    raise: `The year is under the whole photo now. They have to press the arrow that points up. ${press} on it to show them.`,
    stacked: "They did it. Whatever is higher in the list covers what is lower.",
    yours: "That’s their own word. They can pull it wherever they like.",
    "own word": "They’re thinking of a word of their own.",
    "own writing": "Their own words are on their way into the program.",
    "own pile": "The teacher stacks the pile again.",
    "own poster": "Their poster is ready.",
    "own name": "They’re writing themselves on the guest list.",
    "own hand": "The teacher’s hand is at work on the list.",
    dropped: "Their connection dropped. It comes back by itself.",
    "own pick": "They’re choosing a photo of their own.",
    "own sending": "Their own photo is on its way into GIMP.",
    "own teaching": "The teacher prepares their photo.",
    "own words": "They’re thinking of words of their own.",
    "own page": "The teacher puts the page back.",
    "own file": "Their file is ready.",
    "own yours": `This is their own photo. What in it should be white or grey? ${press} on it to show them.`,
    "own saving": "The program is saving their work.",
    "own saved": "Their photo has its colours back.",
  } as Record<string, string>)[step] ?? "This is their computer. Point at something, and they see your hand.";
}
export const LENT = "You have the mouse. What you do now happens on their computer.";
export const LOOKING = "Looking for your friend’s computer…", TAKEN = "Somebody else is helping them already.", OVER = "That computer is gone. Each one lasts a few minutes, and then it is wiped.";

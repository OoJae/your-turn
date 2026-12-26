// What the page says when two people share a computer.

export const NOBODY = "Your friend";
export const CARD = "Whoever opens this link sees this computer and can point for you. It works until your time is up.";
export const CLOSED = "No more friends today. Too many people have asked for one.";
/** What the friend is told about where the visitor is. `step` comes from the visitor's own page. */
export function task(step: string, phone: boolean) {
  const press = phone ? "Tap" : "Click";
  return ({
    click: `They have to click the big sail. ${press} on it to show them.`,
    see: "There, the pink is gone. That was one click.",
    drag: `They can drag the box away now. ${press} on its top bar to show them.`,
    ok: `They have to press OK, at the bottom right of the box. ${press} on it to show them.`,
    undo: "They kept it. Now they can make it all go backwards.",
    old: "That’s how the photo looked before.",
    end: "They did it. One click, and fifty years of pink are gone.",
    lost: "The box closed. The teacher opens it again.",
    dropped: "Their connection dropped. It comes back by itself.",
    "own pick": "They’re choosing a photo of their own.",
    "own sending": "Their own photo is on its way into GIMP.",
    "own teaching": "The teacher prepares their photo.",
    "own yours": `This is their own photo. What in it should be white or grey? ${press} on it to show them.`,
    "own saving": "GIMP is saving their photo.",
    "own saved": "Their photo has its colours back.",
  } as Record<string, string>)[step] ?? "This is their computer. Point at something, and they see your hand.";
}
export const LENT = "You have the mouse. What you do now happens on their computer.";
export const LOOKING = "Looking for your friend’s computer…", TAKEN = "Somebody else is helping them already.", OVER = "That computer is gone. Each one lasts a few minutes, and then it is wiped.";

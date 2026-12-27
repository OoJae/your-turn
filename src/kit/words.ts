// What the teacher says in every lesson that is a list of screens. The rest stands in the lesson itself.
export const PUT_BACK = "Something else happened there. I’ll put it back for you.", GONE = "I can’t find the page any more. Start again for a fresh computer.";
export const FAILED = "That didn’t work. Try once more.", LATE = "The time is nearly up, so I’m saving yours now.";
export const UNLOADED = "That answer didn’t load. Check your connection and {click} again.";
export const FILMED = "The real program did this when we filmed it.";
export const WIPED_WITH = "It goes straight to your cloud computer, and is wiped with it.";
/** One line of letters, numbers and simple signs. */
export const clean = (text: string, longest: number) => [...text.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .,!?&’'()+:/-]/gu, "").replace(/^\s+/, "")].slice(0, longest).join("");

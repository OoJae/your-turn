// What every page with a film in it begins with.
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/caprasimo/400.css";
import "@fontsource-variable/jost";
import "./style.css";
import "./live/broke";
import { Friend } from "./friend/Friend";
import { together } from "./friend/together";

const code = location.hash.match(/^#with=([\w-]{36})$/)?.[1]; // a friend's link. What stands after the # never leaves this browser with the page's address
addEventListener("hashchange", () => location.reload()); // somebody put such a link into a page that was open already
export const start = (lesson: ReactNode) => createRoot(document.getElementById("root")!).render(code && together ? <Friend code={code} /> : lesson);

// The page with all lessons on it, and how many people have done each.
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/caprasimo/400.css";
import "@fontsource-variable/jost";
import "../style.css";
import type { Clicks } from "../live/desk";
import { Shelf } from "./Shelf";

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
function All() {
  const [counts, setCounts] = useState<Clicks>(); // asked once: a page that only lists the lessons needs no line to Convex
  useEffect(() => { if (url) void fetch(`${url}/api/query`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "answers:sea", args: {}, format: "json" }) }).then((r) => r.json()).then(({ value }: { value: Clicks | null }) => { if (value) setCounts(value); }, () => {}); }, []);
  return (
    <main className="words all">
      <h1><a href="/">Your Turn</a></h1>
      <p className="lead">Short films about real problems in free programs. At the best moment, the computer in the film is yours.</p>
      <Shelf counts={counts} />
      <p><a href="/about">About this page</a></p>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<All />);

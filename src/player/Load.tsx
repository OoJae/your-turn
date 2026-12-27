import { useEffect, useState, type ReactNode } from "react";
import { Film } from "./film";

/** Loads a lesson's film, and what else it needs before it can begin. The rest of the film arrives while it plays. */
export function Load<T>({ name, also, children }: { name: string; also: () => Promise<T>; children: (film: Film, also: T) => ReactNode }) {
  const [film, setFilm] = useState<Film>(), [more, setMore] = useState<{ is: T }>(), [failed, setFailed] = useState(false);
  useEffect(() => {
    let here = true;
    const sad = () => here && setFailed(true);
    Film.load(`/film/${name}`).then((f) => { if (here) setFilm(f); return f.whole; }).catch(sad);
    also().then((is) => setMore({ is }), sad);
    return () => { here = false; };
  }, []);
  if (failed) return <p className="note">The film didn’t load. Check your connection and reload the page.</p>;
  return film && more ? children(film, more.is) : <p className="note">Threading the film…</p>;
}

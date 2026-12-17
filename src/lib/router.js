// Tiny hash router (no dependency). Routes:
//   #/  #/series  #/movie/:id  #/tv/:id  #/person/:id  #/category/:key  #/search?q=  #/list  #/coming-soon  #/profiles
import { useEffect, useState } from "react";

const parse = () => {
  const raw = window.location.hash.slice(1) || "/";
  const [path, qs] = raw.split("?");
  return { parts: path.split("/").filter(Boolean), query: new URLSearchParams(qs || "") };
};

export const navigate = (to) => {
  window.location.hash = to;
};

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

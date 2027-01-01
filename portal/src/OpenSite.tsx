import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Mark } from "./site/Mark";

/** Asks for a pass and goes to the business's own site with it. Also where a site's "Sign in with Makarios" lands. */
export function OpenSite() {
  const [problem, setProblem] = useState<{ text: string; signIn?: boolean } | null>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    fetch("/api/site/pass", { method: "POST" })
      .then(async (res) => {
        const body = await res.json();
        if (res.ok) return location.replace(body.url);
        setProblem(res.status === 401 ? { text: "Log in to Makarios to open your workspace.", signIn: true } : { text: body.error });
      })
      .catch(() => setProblem({ text: "Your workspace could not be opened. Please try again." }));
  }, []);
  return <div className="auth-page"><Link to="/"><Mark /></Link><div className="auth-card">
    <h1>{problem ? "Your workspace" : "Opening your workspace…"}</h1>
    {problem && <><p>{problem.text}</p><p><Link to={problem.signIn ? "/login?next=/open-site" : "/app"}>{problem.signIn ? "Log in" : "Back to your overview"}</Link></p></>}
  </div></div>;
}

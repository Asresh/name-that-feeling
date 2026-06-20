import { useState, useEffect, useRef } from "react";

// ── Local storage helpers ────────────────────────────────────────────────
const STORAGE_KEY = "ntf.entries.v1";
const NAME_KEY = "ntf.name.v1";

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* ignore quota errors */
  }
}

// ── API call ─────────────────────────────────────────────────────────────
async function nameTheFeeling(description) {
  const system =
    "You are an emotional-granularity guide. The user describes a vague feeling, " +
    "a situation, or what their body senses. Respond ONLY with a JSON object, no " +
    "markdown, no backticks, with exactly these keys: " +
    '{"emotion": string (one precise emotion word, prefer a specific term over a broad one ' +
    'e.g. \\"wistful\\" not \\"sad\\"), ' +
    '"runnerUp": string (a second plausible emotion word), ' +
    '"why": string (2 sentences explaining why this fits, written warmly and in second person), ' +
    '"prompt": string (one short reflective question to help them sit with it)}. ' +
    "Never diagnose, never give medical advice, keep it human and grounded.";

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system,
      messages: [{ role: "user", content: description }],
    }),
  });
  if (!res.ok) throw new Error("Request failed");
  const data = await res.json();
  const text = data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .replace(/```json|```/g, "")
    .trim();
  return JSON.parse(text);
}

// ── Components ───────────────────────────────────────────────────────────
function Landing({ onStart }) {
  const [name, setName] = useState("");
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <div className="mb-8 text-[var(--ink)]">
          <p className="tracking-[0.3em] text-xs uppercase opacity-50 mb-6">
            Emotional granularity
          </p>
          <h1 className="font-display text-5xl leading-[1.05] mb-5">
            Name that<br />feeling.
          </h1>
          <p className="opacity-70 leading-relaxed">
            You know something's there but not what it's called.
            Describe it in your own words and get a precise name,
            a reason it fits, and a question to sit with.
          </p>
        </div>
        <div className="text-left">
          <label className="block text-xs uppercase tracking-wide opacity-50 mb-2">
            What should I call you?
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onStart(name.trim() || "friend")}
            placeholder="Your name"
            className="w-full bg-transparent border-b border-[var(--line)] py-3 text-lg outline-none focus:border-[var(--accent)] transition-colors"
          />
          <button
            onClick={() => onStart(name.trim() || "friend")}
            className="mt-8 w-full bg-[var(--ink)] text-[var(--bg)] py-4 rounded-full font-medium hover:opacity-90 transition-opacity"
          >
            Begin
          </button>
          <p className="text-xs opacity-40 mt-4 text-center">
            Everything stays on this device. Nothing is shared.
          </p>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ name, entries, setEntries }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);

  async function submit() {
    const desc = text.trim();
    if (!desc || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const r = await nameTheFeeling(desc);
      setResult(r);
      const entry = { ...r, description: desc, at: Date.now() };
      const next = [entry, ...entries].slice(0, 100);
      setEntries(next);
      saveEntries(next);
      setText("");
      setTimeout(
        () => resultRef.current?.scrollIntoView({ behavior: "smooth" }),
        50
      );
    } catch {
      setError("Something went wrong naming that. Try rephrasing it.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen px-6 py-10 max-w-xl mx-auto">
      <header className="flex items-baseline justify-between mb-8">
        <h2 className="font-display text-2xl">Hello, {name}.</h2>
        <span className="text-xs uppercase tracking-[0.2em] opacity-40">
          Name that feeling
        </span>
      </header>

      <div className="mb-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          rows={4}
          placeholder="A tight chest before a message I haven't sent. Half wanting to, half dreading it…"
          className="w-full bg-[var(--card)] border border-[var(--line)] rounded-2xl p-4 outline-none focus:border-[var(--accent)] transition-colors resize-none leading-relaxed"
        />
      </div>
      <button
        onClick={submit}
        disabled={loading || !text.trim()}
        className="w-full bg-[var(--ink)] text-[var(--bg)] py-4 rounded-full font-medium disabled:opacity-30 transition-opacity"
      >
        {loading ? "Listening…" : "Name it"}
      </button>
      {error && <p className="text-sm text-[var(--accent)] mt-3">{error}</p>}

      {result && (
        <div
          ref={resultRef}
          className="mt-8 bg-[var(--card)] border border-[var(--line)] rounded-2xl p-6"
        >
          <p className="text-xs uppercase tracking-wide opacity-40 mb-1">
            It sounds like
          </p>
          <h3 className="font-display text-4xl mb-1 text-[var(--accent)]">
            {result.emotion}
          </h3>
          <p className="text-sm opacity-50 mb-5">
            or maybe {result.runnerUp}
          </p>
          <p className="leading-relaxed mb-5">{result.why}</p>
          <div className="border-t border-[var(--line)] pt-4">
            <p className="text-xs uppercase tracking-wide opacity-40 mb-1">
              Sit with this
            </p>
            <p className="italic opacity-80">{result.prompt}</p>
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <section className="mt-12">
          <h4 className="text-xs uppercase tracking-[0.2em] opacity-40 mb-4">
            Your log
          </h4>
          <ul className="space-y-3">
            {entries.map((e) => (
              <li
                key={e.at}
                className="bg-[var(--card)] border border-[var(--line)] rounded-xl px-4 py-3"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-lg text-[var(--accent)]">
                    {e.emotion}
                  </span>
                  <span className="text-xs opacity-40">
                    {new Date(e.at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm opacity-60 mt-1 line-clamp-2">
                  {e.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function App() {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || "");
  const [entries, setEntries] = useState(loadEntries);

  useEffect(() => {
    if (name) localStorage.setItem(NAME_KEY, name);
  }, [name]);

  const palette = `
    :root {
      --bg: #1a1726;
      --card: #221d33;
      --ink: #efe9ff;
      --line: #38324d;
      --accent: #d9a8ff;
    }
    .font-display { font-family: 'Fraunces', Georgia, serif; }
    body { font-family: 'Inter', system-ui, sans-serif; }
  `;

  return (
    <div
      className="min-h-screen text-[var(--ink)]"
      style={{ background: "var(--bg)" }}
    >
      <style>{palette}</style>
      {!name ? (
        <Landing onStart={setName} />
      ) : (
        <Dashboard name={name} entries={entries} setEntries={setEntries} />
      )}
    </div>
  );
}

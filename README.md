# Name That Feeling 🌒

You know something's there but you can't name it. **Name That Feeling** takes a
vague description of a feeling, a situation, or what your body senses, and gives
you back a *precise* emotion word, a short reason it fits, and one reflective
question to sit with. Think of it as emotional-granularity training — moving from
"I feel bad" to "I feel *wistful*."

This is **not** therapy, diagnosis, or medical advice. It's a small reflective tool.

---

## Why this idea

Most AI writing tools rewrite, summarize, or generate. Very few help you *understand
your own inner state*. Naming emotions precisely (emotional granularity) is linked
in psychology research to better regulation. This app does one thing well: it names
the feeling and hands you a prompt to reflect — nothing more, nothing bloated.

---

## Features

1. **Precise naming** — describe a feeling in plain words, get one specific emotion
   word (plus a runner-up) rather than a generic label.
2. **A reason it fits** — two warm sentences explaining *why* that word matches what
   you described.
3. **A reflective prompt** — one short question to help you sit with the feeling.
4. **Private local log** — every entry is saved in your browser's local storage.
   Nothing leaves your device except the text you submit for naming.

---

## Tech stack

- **Frontend:** React + Tailwind (utility classes via CDN in the standalone build)
- **AI:** Anthropic Claude API (`claude-sonnet-4-6`)
- **Data persistence:** browser `localStorage` — no database, no accounts
- **Backend:** optional tiny Node/Express proxy (`server/`) so your API key never
  ships to the browser. See below.

---

## Project structure

```
name-that-feeling/
├── index.html          # Standalone single-file app (open directly / GitHub Pages)
├── src/App.jsx         # React component (for a Vite build)
├── server/server.js    # Optional Node proxy that holds your API key
├── package.json
└── README.md
```

---

## Run it

### Option A — Standalone (fastest)

`index.html` is a complete app. To use it with a real key, run the proxy in
Option B and point the fetch URL at `http://localhost:8787/api/name`.

### Option B — With the Node proxy (recommended, keeps your key secret)

```bash
# 1. install
npm install

# 2. add your key
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

# 3. start the proxy
npm run server        # runs on http://localhost:8787

# 4. in another terminal, start the frontend
npm run dev           # Vite dev server
```

The browser calls **your** proxy at `/api/name`; the proxy adds the API key and
calls Anthropic. Your key is never exposed to the client.

### Option C — Vite dev (frontend only)

```bash
npm install
npm run dev
```

---

## Environment variables

| Variable            | Where      | Purpose                          |
| ------------------- | ---------- | -------------------------------- |
| `ANTHROPIC_API_KEY` | `server/`  | Your Anthropic key (never commit)|
| `PORT`              | `server/`  | Proxy port (default `8787`)      |

Add `.env` to `.gitignore` — it's already listed.

---

## How it works

1. You type a description and hit **Name it**.
2. The frontend sends the text to the backend proxy.
3. The proxy calls Claude with a system prompt that forces a strict JSON shape:
   `{ emotion, runnerUp, why, prompt }`.
4. The frontend parses that JSON and renders the card, then saves the entry to
   `localStorage`.

---

## License

MIT — do what you like, no warranty.

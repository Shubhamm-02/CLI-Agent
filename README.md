# Assignment 02: AI Agent CLI Tool

A conversational terminal agent that can generate a Scaler Academy inspired webpage using plain HTML, CSS, and JavaScript.

The project is intentionally small so the agent loop is easy to understand during a 2 to 3 minute demo.

## What It Does

- Runs as a CLI chat tool in the terminal.
- Accepts natural language instructions.
- Detects Scaler website clone requests.
- Loops through multiple agent steps instead of generating everything silently.
- Writes real browser-ready files into `output/`.
- Generates:
  - `index.html`
  - `style.css`
  - `script.js`

## How The Agent Works

The CLI and the agent are separate:

```text
Terminal input
  -> src/cli.js
  -> src/agent.js
  -> Gemini or offline planner
  -> safe file tools
  -> output/index.html
```

The visible loop is:

```text
1. Understand request
2. Plan page structure
3. Generate HTML
4. Generate CSS
5. Generate JavaScript
6. Review output
```

That loop is printed in the terminal so it is easy to show in the YouTube demo.

## Setup

You need Node.js 18 or newer.

```bash
cd Assignment*CLI*Tool
```

Optional Gemini setup:

```bash
cp .env.example .env
```

Then add your key:

```text
GOOGLE_API_KEY=your_google_gemini_api_key_here
```

The CLI still works in offline mode without an API key.

## Run The CLI

Interactive chat:

```bash
npm start
```

Then type:

```text
Clone the Scaler Academy website with header, hero section, and footer
```

One-shot generation:

```bash
npm run generate
```

Offline demo mode:

```bash
npm run demo
```

## Output

After generation, open:

```text
output/index.html
```

The page includes a sticky Scaler-style header, a hero section, responsive cards, a footer, and small JavaScript interactions for the mobile menu, dropdowns, and callback form.

## Demo Video Checklist

Show these in your 2 to 3 minute video:

1. Run `npm start`.
2. Enter the Scaler clone instruction.
3. Show the multi-step agent loop in the terminal.
4. Show `output/index.html`, `output/style.css`, and `output/script.js`.
5. Open `output/index.html` in a browser.
6. Briefly point out the header, hero section, footer, and responsive behavior.

## Notes

- File tools only write inside the configured output directory.
- No npm dependencies are required.
- Gemini is used for planning text when `GOOGLE_API_KEY` is available.
- The generated webpage uses local CSS/JS and a small number of public Scaler asset URLs for brand resemblance.

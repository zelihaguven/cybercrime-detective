# CyberCrime Detective

A narrative investigation game that teaches cyber security by letting students solve cases, not by reciting a list of rules. You play a detective in a cybercrime unit, walk illustrated crime scenes, collect evidence, and name the attack.

**Game Design Document:** [CyberCrime_Detective_GDD.pdf](CyberCrime_Detective_GDD.pdf)

Best EdGame and Best Design at the SEMCON26 demo day. Built as a team project for Design Thinking and UX at Hochschule Heilbronn (2026).

**Showcase page:** [zelihaguven.github.io/cybercrime-detective](https://zelihaguven.github.io/cybercrime-detective/). It shows the films and the cases. The game itself is not hosted at the moment; to play it, [run it locally](#running-locally).

---

## Two ways to play

### On your own

Click what looks wrong, pin the clues to the evidence board, then name the attack.

![Solo mode: clicking clues in Hilde's kitchen and filling the evidence board](docs/media/solo.gif)

### In a team

Open a room, share the four-digit code, and compare notes: the clues are dealt among the players, so nobody sees all of them.

![Team mode: a phone joins the room by code, then two players compare different clues](docs/media/team.gif)

### The films

Click a picture to watch the film with sound.

| Solo, 23 seconds | Team, 22 seconds |
|---|---|
| [![Watch the solo film](docs/media/solo-cover.jpg)](https://zelihaguven.github.io/cybercrime-detective/media/solo.mp4) | [![Watch the team film](docs/media/team-cover.jpg)](https://zelihaguven.github.io/cybercrime-detective/media/team.mp4) |

---

## What it is

Each case starts with the person who was harmed: a grandmother who lost money to a fake SMS, a teenager whose Discord account was taken over, a company hit by ransomware from a USB stick left in the car park. You explore the scene, click hotspots to collect clues, pin them to an evidence board, and then accuse by choosing the attack that explains the evidence.

- **Audience:** students aged 13 to 18
- **Platform:** browser, desktop and mobile
- **Languages:** English, German, Turkish

The full design (learning goals, design pillars, core loop, scoring, content, UX decisions, playtesting and future ideas) is in the [Game Design Document](CyberCrime_Detective_GDD.pdf).

---

## Cases

Cases 1 to 6 are solo and unlock in order. Cases 7 to 10 are played only in multiplayer rooms.

| # | Title | Attack type | Difficulty | Mode |
|---|-------|-------------|------------|------|
| 1 | The Morning Message | SMS phishing (smishing) | Easy | Solo |
| 2 | Link in the Chat | Credential phishing | Easy | Solo |
| 3 | The Creative Compromise | Credential stuffing | Medium | Solo |
| 4 | Wednesday Morning Crisis | Ransomware via USB drop | Medium | Solo |
| 5 | The Exam That Never Happened | DDoS / booter service | Hard | Solo |
| 6 | The Midnight Heist | Spear phishing (CEO impersonation) | Hard | Solo |
| 7 | The Leaked Exam | Unauthorised data access | Medium | Multiplayer |
| 8 | The Fake Webshop | E-commerce fraud | Hard | Multiplayer |
| 9 | The Voice That Wasn't Hers | AI voice fraud | Hard | Multiplayer |
| 10 | The Free Poster | QR code phishing (quishing) | Hard | Multiplayer |

### The six solo scenes

| | | |
|---|---|---|
| ![Kitchen with a phone, a tablet and a fridge note](docs/media/case-1.webp) | ![Dark gaming room with two monitors](docs/media/case-2.webp) | ![Bright home office with pinboards](docs/media/case-3.webp) |
| 1. The Morning Message | 2. Link in the Chat | 3. The Creative Compromise |
| ![Café back office with a red warning on screen](docs/media/case-4.webp) | ![School IT room with a traffic spike](docs/media/case-5.webp) | ![Company IT room at night](docs/media/case-6.webp) |
| 4. Wednesday Morning Crisis | 5. The Exam That Never Happened | 6. The Midnight Heist |

---

## Features

- **Interactive crime scenes:** required and bonus clues are hidden as hotspots in illustrated rooms (kitchen, gaming room, home office, café, school IT room, company office).
- **Evidence board:** found clues stay pinned so you can re-read them before accusing.
- **Quick start:** one click on the title screen opens case 1 directly, without name entry, intro or tutorial.
- **Keyboard and screen reader:** every clue is a labelled button. Tab moves between clues, Enter opens one, Escape closes it.
- **Handbook:** each case has a glossary with a short definition, an everyday analogy, and an "in this case" note for every term.
- **Accusation:** the button appears only after all required clues are found. A wrong answer can be retried.
- **Tutorial:** a four-step tutorial on case 1.
- **Detective creation:** name, portrait, badge, and a specialty. The specialty gives +5 XP for each found clue of its matching type.
- **XP, ranks and badges:** five ranks from Junior Investigator to Chief Investigator, and seven badges.
- **Multiplayer rooms:** create or join a room with a four-digit code. The host picks one of cases 7 to 10, the clues are dealt among the players, and the group makes a shared accusation. Rooms expire after two hours.

![Evidence board of case 1 with seven pinned clues, some linked by red string](docs/media/evidence-board.webp)

Add `?fast=1` to the URL to skip the intro and go straight to case 1 (used for demos).

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Realtime | Native WebSocket client, `ws` server on Express |
| Room storage | SQLite (`better-sqlite3`) |
| Solo progress | Browser `localStorage` |
| Hosting | One Node 20 process serves the built frontend and the room server. Solo play also runs on any static host. |

---

## Running locally

**Prerequisites:** Node.js 20

```bash
git clone https://github.com/zelihaguven/cybercrime-detective.git
cd cybercrime-detective
npm install

# Terminal 1: room server (WebSocket on :3001)
npm start

# Terminal 2: frontend dev server
npm run dev
```

Open `http://localhost:5173`. Solo play works without the server; multiplayer needs it. To join from a phone in the same network, open the *Network* address that `npm run dev` prints.

`npm install` in the root installs both the frontend and the room server, which is an npm workspace in `server/`. Add a server package with `npm install <package> --workspace server`.

### End-to-end tests

```bash
npx playwright install chromium   # once
npm run test:e2e
```

The tests build the app, start the server on port 4173 and play it at desktop and phone size. Set `PW_CHANNEL=chrome` to use an installed Chrome instead of downloading Chromium.

---

## Project structure

```
src/
  components/       # Screens, scenes and UI
    multiplayer/    # Create/join room, lobby, game and result screens
  data/
    levels.ts       # All 10 cases (English)
    levels.de.ts    # German case text
    levels.tr.ts    # Turkish case text
    glossary.ts     # Handbook terms
    characters.ts   # NPC definitions
    badges.ts       # Badge definitions and unlock logic
  contexts/         # Language context
  hooks/            # useRoom (multiplayer state)
  i18n/             # UI strings
  types/            # TypeScript types
  utils/            # Detective/XP helpers, room actions, layout helpers
  socket.ts         # WebSocket client
server/
  index.js          # Express + WebSocket room server with SQLite
  package.json      # Server dependencies (npm workspace)
tests/e2e/          # Playwright tests
docs/               # Showcase page for GitHub Pages
  media/            # Films, GIFs and pictures (also used in this README)
CyberCrime_Detective_GDD.pdf   # Game Design Document
```

---

## Characters

- **Chief Inspector Weber:** head of the Cybercrime Division. Assigns cases and gives the verdict.
- **Analyst Mia:** digital forensics specialist. Gives technical context and traces attacks.
- **Officer Jonas:** field evidence officer. Secures the scene and talks to victims.

---

## Deployment

The build uses relative paths, so it runs at a domain root or in a subfolder. There are two ways to host it.

**With multiplayer:** any host that runs Node 20. One process serves the game and the room server.

```bash
npm ci
npm run build
npm start
```

| Variable | Purpose |
|----------|---------|
| `PORT` | Port to listen on (default 3001) |
| `DATA_DIR` | Folder for the SQLite room database (default: current folder) |

`.npmrc` installs the build tools even when the host sets `NODE_ENV=production`. `render.yaml` holds these steps for [Render](https://render.com).

**Solo only:** any static file host. Run `npm run build` and upload `dist/`. To add multiplayer, build with `VITE_SERVER_URL` set to the URL of a running room server.

**Showcase page:** `docs/` is a static page with the films and pictures, without the game. To publish it on GitHub Pages, start the *Deploy to GitHub Pages* workflow by hand in the Actions tab. It does not run on push.

---

## License

[MIT](LICENSE)

# CyberCrime Detective

A narrative investigation game that teaches cyber security by letting students solve cases, not by reciting a list of rules. You play a detective in a cybercrime unit, walk illustrated crime scenes, collect evidence, and name the attack.

**Live demo:** [cybercrime-detective.onrender.com](https://cybercrime-detective.onrender.com)
**Game Design Document:** [CyberCrime_Detective_GDD.pdf](CyberCrime_Detective_GDD.pdf)

Best EdGame and Best Design at the SEMCON26 demo day. Built as a team project for Design Thinking and UX at Hochschule Heilbronn (2026).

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

---

## Features

- **Interactive crime scenes:** required and bonus clues are hidden as hotspots in illustrated rooms (kitchen, gaming room, home office, café, school IT room, company office).
- **Evidence board:** found clues stay pinned so you can re-read them before accusing.
- **Handbook:** each case has a glossary with a short definition, an everyday analogy, and an "in this case" note for every term.
- **Accusation:** the button appears only after all required clues are found. A wrong answer can be retried.
- **Tutorial:** a four-step tutorial on case 1.
- **Detective creation:** name, portrait, badge, and a specialty. The specialty gives +5 XP for each found clue of its matching type.
- **XP, ranks and badges:** five ranks from Junior Investigator to Chief Investigator, and seven badges.
- **Multiplayer rooms:** create or join a room with a four-digit code. The host picks one of cases 7 to 10, the clues are dealt among the players, and the group makes a shared accusation. Rooms expire after two hours.

Add `?fast=1` to the URL to skip the intro and go straight to case 1 (used for demos).

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Realtime | Native WebSocket client, `ws` server on Express |
| Room storage | SQLite (`better-sqlite3`) |
| Solo progress | Browser `localStorage` |
| Hosting | Render (Node 20). One process serves the built frontend and the room server. |

---

## Running locally

**Prerequisites:** Node.js 20

```bash
git clone https://github.com/zelihaguven/cybercrime-detective.git
cd cybercrime-detective
npm install

cp .env.example .env   # sets VITE_SERVER_URL=http://localhost:3001

# Terminal 1: room server (WebSocket on :3001)
npm start

# Terminal 2: frontend dev server
npm run dev
```

Open `http://localhost:5173`. Solo play works without the server; multiplayer needs it.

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
CyberCrime_Detective_GDD.pdf   # Game Design Document
```

---

## Characters

- **Chief Inspector Weber:** head of the Cybercrime Division. Assigns cases and gives the verdict.
- **Analyst Mia:** digital forensics specialist. Gives technical context and traces attacks.
- **Officer Jonas:** field evidence officer. Secures the scene and talks to victims.

---

## Deployment

`render.yaml` deploys the app to [Render](https://render.com):

```yaml
buildCommand: npm install && npm run build
startCommand: node server/index.js
```

---

## License

MIT

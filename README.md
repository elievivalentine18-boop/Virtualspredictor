# Virtuals Predictor — Football Quiz Arena

A responsive, free-to-play football learning and trivia website. It is not a betting service and has no odds, wagers, deposits, cash-outs or cash prizes.

## Features
- Responsive dark green dashboard and mobile navigation
- Searchable directory of 12 well-known football clubs
- Football questions across Rules, World Football, African Football and Tactics
- Timed multiple-choice quiz rounds with explanations
- Points, accuracy and streak tracking
- Local leaderboard and player nickname
- Local Question Lab for adding/removing custom questions
- Node.js serverless question and health APIs
- Basic security response headers and search/social metadata

## Run locally
Requires Node.js 20 or newer.

```bash
npm start
```

Then open http://localhost:3000.

## Deploy on Vercel
Import this GitHub repository in Vercel and use the project root as the Root Directory. No build command or environment variables are required for this demo. Pushes to the connected main branch can trigger production deployments.

## Data and production limits
Quiz scores, nickname and custom questions are stored in browser localStorage. They are local to the current browser/device and are not shared between users. The Question Lab is a demo content editor, not a secure admin system. The club directory is a static starter list, not a live fixtures, standings or results feed. A public multi-user release would need a database, authentication, admin authorization, monitoring and privacy review.

## API
- `GET /api/questions` — returns the built-in question bank
- `GET /api/health` — returns app health information

# Virtuals Predictor — Football Quiz Arena

A responsive, free-to-play football trivia website. This project is a knowledge quiz, not a betting service: it has no odds, wagers, deposits, cash-outs or cash prizes.

## Features
- Responsive dark green dashboard
- Football questions across Rules, World Football, African Football and Tactics
- Timed multiple-choice quiz rounds
- Explanations after each answer
- Points, accuracy and streak tracking
- Local leaderboard and player nickname
- Local Question Lab for adding/removing custom questions
- Small Node.js serverless API for the question bank and health check

## Run locally
Requires Node.js 20 or newer.

```bash
npm start
```

Then open http://localhost:3000. The app is plain HTML, CSS and JavaScript; the API routes are compatible with Vercel Functions.

## Deploy on Vercel
Import this GitHub repository in Vercel and use the project root as the Root Directory. No build command or environment variables are required for this demo.

## Data note
Quiz scores, nickname and custom questions are saved in the browser's localStorage. They are local to the current browser/device and are not shared between users. The Question Lab is a demo content editor, not a secure admin system. To support real multi-user accounts, a persistent database and authenticated admin role would need to be configured.

## API
- `GET /api/questions` — returns the built-in question bank
- `GET /api/health` — returns app health information

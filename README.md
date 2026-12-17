# Crowns

A daily logic puzzle built as a **Domo custom app**, made as an entry for a **Progress community challenge** and built entirely with AI. Place one crown in every row, every column and every coloured region. Crowns may never touch, not even diagonally.

▶️ **Watch the 1-minute demo:** https://youtu.be/AclJCJXrgJQ

[![Crowns demo video](https://img.youtube.com/vi/AclJCJXrgJQ/hqdefault.jpg)](https://youtu.be/AclJCJXrgJQ)

The challenge was a chance to show what Domo, now part of Progress, can do beyond dashboards. So instead of another report, this entry is a game the whole community can play together. It runs as a full-page card inside Domo, written in the browser-based Pro-code Editor with plain HTML, CSS and JavaScript. Every player's finish time is stored in Domo's own database (AppDB), so the leaderboard lives next to your other data and can feed regular Domo charts.

Every day brings a new puzzle in four sizes, the same board for everyone, so you can compare times with colleagues. Each board has exactly one solution. Stuck? A hint doesn't simply give the answer away: it marks the cells where a crown can't go and explains the reasoning, so you learn the techniques as you play.

The repository also contains a standalone version that runs in any browser, and a test script that checks the hint logic on hundreds of generated boards.

![Crowns game board with hint marks](docs/screenshot.png)

> Community challenge entry by Sabrie Nedzhip, built on the Domo Community instance. Not an official Progress Software or Domo product.

## Built with AI

Everything in this repository was built with AI, using Claude (Anthropic's AI assistant) as the developer. No line of code was written by hand. Sabrie Nedzhip (Enso DX) chose the game, set the direction and tested every step, and Claude did the building:

- wrote the puzzle generator, the solver, the hint engine and the game UI
- set the app up in Domo through the browser: created the app in the Pro-code Editor, added the `crowns_scores` collection, created the card and the dashboard
- found and fixed issues from play-testing, like cells that grew when clicked and a timer that started before the player was ready
- tested the hint logic on 240 generated boards and wrote this README

The whole thing, from "what is Domo?" to a working game with a shared leaderboard, took one evening of conversation.

## Features

- **Daily puzzle**: everyone gets the same board each day, for each size (6×6 to 9×9). It is generated from the date, so no puzzle data is stored anywhere.
- **Random puzzles**: a fresh board on every *New game*.
- **Always exactly one solution**: the generator checks every board with a solver and repairs it until only one solution is left.
- **Logic hints**: a hint marks × on cells that cannot hold a crown and explains why (a region squeezed into one row, a cell that would block a region, and so on). It only reveals a crown when no simpler step exists.
- **Start screen**: the board stays hidden and the timer stays at 0:00 until you press *Start*.
- **Leaderboard**: best times for today and all time. In Domo the scores are stored in an AppDB collection (`crowns_scores`).
- **No libraries**: plain HTML, CSS and JavaScript.

## Repository layout

```
domo-app/       The Domo custom app (Pro-code Editor files)
  index.html
  app.css
  app.js        Generator, solver, hint engine, game UI, AppDB scores
  manifest.json
standalone/     Single-file version: download and open in any browser to play
tests/          Node script that checks the hints on hundreds of boards
docs/           Screenshot
```

## Run it in Domo

1. In Domo, go to **Create → Cards → Enterprise App** (Asset Library) and create a new app from the **Hello World** template. This opens the Pro-code Editor.
2. Replace `index.html`, `app.css` and `app.js` with the files from `domo-app/`.
3. Under **Resources → Collections**, add a collection named `crowns_scores`.
4. In `manifest.json`, set the size to 2 × 2 and *Full Page* to Yes.
5. **Save All**, then use **Save and create new card** to put it on a dashboard.

To find the code of an existing card later: open the card, click the **wrench** icon, choose **Edit Card**, then **Edit App**.

## Play without Domo

Download [`standalone/index.html`](standalone/index.html) and open it in any browser. It is one self-contained file with no installs and no internet connection needed.

It is the same game: a new daily puzzle every day (the same board for everyone, since it is generated from the date), random puzzles, hints and the timer. The only difference: outside Domo, your best times are saved in your own browser.

## Tests

```
node tests/hint-soundness.js
```

Generates 240 boards (6×6 to 9×9, some with deliberate wrong moves) and solves each one with hints only. The script fails if a hint ever marks × on a cell that needs a crown.

## How it works

- **Generator**: places crowns so none share a row or column or touch, grows coloured regions out from them, then runs a backtracking solver. If a second solution exists, it moves a cell between regions and checks again.
- **Hints**: a small deduction engine. Rules are tried in order: fix wrong marks, cells around placed crowns, regions/rows/columns confined to the same lines (groups of 1 to 3), cells that would block a group, a single remaining spot, and finally reveal a crown.

## License

MIT, see [LICENSE](LICENSE).

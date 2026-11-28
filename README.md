# Pocket Auction

A cozy bluffing auction game. Bid in secret for treasures, chase a secret collection goal, and outwit three rivals. Plain HTML, CSS and JavaScript, no build step. Single-player against bots; online multiplayer comes later.

## Run / deploy
Open `index.html`, or `python3 -m http.server`. To publish: push to `main`, then Settings → Pages → Source: **GitHub Actions** (workflow included).

## How the stage works
- `assets/plate.webp` is your painted hall (podium, chairs, crowd, windows), cleaned of its baked-in HUD text.
- All live UI sits on top in the plate's own pixel coordinates (`W=1230, H=725` in `game.js`), so everything stays locked to the art at any screen size.
- Items stand on the podium at `ANCHOR=[615,553]` with a contact shadow. Each item has its own `sz` (width in plate pixels), so sizes stay in proportion. They pop in once and then stay still.
- Bidders are seated in the chairs (`CHAIRS`). Swap `avatarSVG()` in `art.js` for painted characters when you have them.

## Game states
Title → Registration (first launch) → Lobby (Auction, My Collection, Friends, Leagues, Shop) → Match (intro, bidding with digital clock, time-up, reveal, round result) → Final.
The nav bar and shell menus only appear in the lobby. A match shows the stage, the clock and the bid panel.

## How screens connect
Items you win land in My Collection immediately. Matches award Gold and XP, move League points (10/6/3/1) and head-to-head records on Friends. Gold buys room themes in the Shop, which re-colour the hall. Progress is saved in `localStorage` (`pocketAuction.v2`).

## Rules
10 coins, 6 rounds, sealed bids, highest wins and pays, a tie withdraws the item. Score = item points + goal bonus (+6 for 2, +9 for 3) + 1 per 2 spare coins. Time running out auto-submits your current bid.

## Assets and tools
`assets/items/` holds the nine item prefabs sliced from your sheet; `assets/ui/` holds icons and the logo cut from your mock-up. `tools/` has the scripts that made them (`slice_items.py`, `clean_items.py`, `prep_ui.py`; Pillow, NumPy, SciPy, OpenCV).

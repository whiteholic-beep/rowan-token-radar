# rowan-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/whiteholic-beep/rowan-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/whiteholic-beep/rowan-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar — a token launch radar for pre-token DeFi protocols. It reads a sealed DeFiLlama snapshot, ranks the protocols that still record no token by the implied value of the token they might one day issue, and hands each one a costed farm plan. The multiple is fitted, not picked: per-category median market-cap-to-TVL of the snapshot's own live-token protocols, shrunk toward the global median and clamped, with a held-out check stated in the dashboard. The dashboard is a static page that renders with no network: the ranked board, a detail view for every protocol, a live-token view set aside with real market caps, and a filter.

## Run it

```sh
# with the sealed snapshot at snapshot.json:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input snapshot.json
```

That writes `out/board.json` (200 ranked rows), `out/data.js`, `out/dashboard/` and `out/screenshots/`, plus `out/dossier.json`. Open `out/dashboard/index.html` in a browser — it reads `out/data.js` and needs no network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zx2vqcpc&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

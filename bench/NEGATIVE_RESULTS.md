# Engine Tuning — Negative Results (do NOT re-attempt)

These levers were measured via `tools/benchmark.ts` (8s self-play, 40 games,
alternate colors) and found to NOT improve the engine. Recorded so future
sessions don't waste time re-testing them.

## Mobility weight (WIDERLEGT)

- Test: AGGRESSIVE (mobilityWeight 1.3) vs SOLID (mobilityWeight 0.9) @ 8s.
- Result: SOLID won 23:8 (D=9), implied Elo diff -137 (less mobility = stronger).
- File: `bench/mobility_hyp_agg_vs_solid.txt`
- Conclusion: at 9x9, HIGHER mobility weight makes the engine WEAKER. The
  default NORMAL/SOLID config (mobility 0.9–1.0) is already correct. Do not
  raise mobilityWeight.

## Search time / depth (ALREADY MERGED — H3)

- Raising MAX_SEARCH_TIME 5s -> 8s gave +999 Elo (40:0 sweep). See PR #149.
- Further raises (10s) also swept 5s 40:0, but 8s is the chosen UI/UX trade-off.

## Levers confirmed neutral / saturated

- More pure depth alone, without more time, does not help once time-limited
  (the 5s budget caps effective depth ~7). Time is the lever, not depth param.
- Opening-book asymmetry (38:2 white-skew) is the normal first-move advantage
  amplified by the book — NOT an engine defect (see `bench/remis_study_nobook.txt`:
  without book, balanced-vs-balanced is symmetric, eloDiff 0, ~85% draws — a
  9x9 board property).

## H-P1 centered PSQT (REVERTED 2026-07-31)

- Geometric `buildCenteredPST` tables (peak at 4,4) for N/B/R/Q/A/C/E.
- matchRefs tactical FENs, elo 1600, maxMoves 40:
  - main(H-P1) vs v1.5.0 → **5:10** (n=24) — main weaker
  - main(H-P1) vs pre-H-P1 → **5:8** (n=20) — H-P1 cluster weaker
  - hand-tuned vs H-P1 → **6:5** (n=20) — hand-tuned wins
- Conclusion: do **not** wire production tables to `buildCenteredPST`.
  Helper may stay exported for experiments. Hand-tuned tables restored.

## Eval-Term experiments (n=40 vs SF-1400, 2026-08-21) — do NOT re-attempt

- mobilityWeight 1.0→1.2 → score 0.063 (≈ −470). Reverted.
- pawn=110 → score 0.100 (≈ −382). Reverted.
- TEMPO_BONUS 10→20 → score 0.125 (≈ −338), n.s. Reverted.
- eg passed-pawn 2.5× → not better than 2.0×. Reverted.

## Search-knob experiments (d5, n=40, 2026-08-21)

- LMR_MAX_REDUCTION 3→2 → score 0.125, same as untuned d5. Keep 3.
- PROBCUT_REDUCTION 3→2 → score 0.150 vs 0.163 (LMR4 winner). Keep 3.
- Pure depth 5 without search retune → 0.125, _worse_ than d4 0.138.

## Self-play depth 4 and 5, August 2026 (raw logs removed, last in `v2.4.0`)

balanced vs aggressive, both 2500. The five debug logs held nothing else:

| Run                        | Games | W–B–D    | Elo diff |
| -------------------------- | ----- | -------- | -------- |
| d5 (`bench_d5_result.txt`) | 40    | 7–23–10  | −147     |
| d4, LMR 2                  | 40    | 7–13–20  | −53      |
| d4, LMR 3 (v1.7.0 release) | 40    | 1–0–39   | +9       |
| d5, before IIR correction  | 80    | 12–15–53 | −13      |

## Results from logs removed after `v2.4.0`

The raw logs are gone, last present in tag `v2.4.0`. These are the results that
stood nowhere else. Order is always first side, draws, second side.

Self-play at depth 3 unless noted, first side against the baseline:

| Change               | Games | W–D–L   | Elo diff |
| -------------------- | ----- | ------- | -------- |
| depth 4 vs depth 3   | 30    | 22–6–2  | +280     |
| `bp50`               | 30    | 10–6–14 | −47      |
| `pp25`               | 30    | 8–9–13  | −59      |
| `lmr3`               | 30    | 1–8–21  | −280     |
| `lmr5`               | 30    | 10–9–11 | −12      |
| `nmr2`               | 30    | 10–9–11 | −12      |
| baseline vs `nnue30` | 80    | 32–45–3 | +132     |

Against Stockfish 1400 at depth 8, ours first:

| Run                     | Depth | Games | W–D–L   | Score | Elo diff |
| ----------------------- | ----- | ----- | ------- | ----- | -------- |
| canonical Track B       | 4     | 20    | 0–3–17  | 0.075 | −436     |
| v1.7.0 release          | 4     | 20    | 0–1–19  | 0.025 | −636     |
| v1.7.0                  | 4     | 40    | 4–3–33  | 0.138 | −319     |
| `bishop50`              | 4     | 40    | 0–5–35  | 0.063 | −470     |
| eg passed-pawn 2.5×     | 4     | 40    | 2–2–36  | 0.075 | −436     |
| `egpasspawn25`          | 4     | 40    | 1–4–35  | 0.075 | −436     |
| v1.8.0 `nmpfix`         | 5     | 40    | 6–9–25  | 0.263 | −180     |
| v1.8.0 `nmpfix_bugfix`  | 5     | 40    | 7–8–25  | 0.275 | −168     |
| v1.8.0 `fullfix`        | 5     | 40    | 12–8–20 | 0.400 | −70      |
| v1.8.0 `fullfix`, debug | 5     | 20    | 4–5–11  | 0.325 | −127     |
| `m1_fixed`              | 5     | 40    | 7–6–27  | 0.250 | −191     |
| `mst10`                 | 5     | 40    | 13–9–18 | 0.438 | −44      |

White against black in `balanced` self-play:

| Run                                    | Games | W–D–B   |
| -------------------------------------- | ----- | ------- |
| balanced d8 vs aggressive d8           | 40    | 6–31–3  |
| balanced d8 vs balanced d4             | 40    | 1–31–8  |
| elo 1200 vs elo 2500                   | 40    | 19–3–18 |
| elo 2500, depth 3 vs depth 7           | 24    | 17–0–7  |
| elo 2500, depth 8 vs depth 8, after H3 | 40    | 38–0–2  |
| depth 7 at 5 s vs depth 8 at 8 s       | 40    | 0–0–40  |
| depth 7 at 5 s vs depth 9 at 10 s      | 40    | 0–0–40  |

Tactical FENs, first side against v1.5.0: hand-tuned 5–12–7 (24 games), main
2–5–5 (12 games), pre-H-P1 5–9–6 (20 games).

## Keepers (for v1.8 freeze, see docs/ROADMAP.md M0)

- LMR_BASE_DEPTH=4 → 0.163 / ≈ −285
- NULL_MOVE_R=1 (with LMR4) → **0.175 / ≈ −269** (best Track B)

## What this means

Cheap eval terms and extra pruning knobs are exhausted. H-P1 is closed
(same class as Mobility). Do not re-open the rows above.

Structural follow-ups, already done or in flight (do not re-test the knobs):

- M1.1 incremental Zobrist + quiescence fix is merged (`f91e116`). The
  per-node 81-square rehash is gone. Canonical Track B:
  `bench/sf_match_m1_symfix_n40.log` — 17–12–11, score 0.575, +52 Elo
  vs SF 1400 (d5 vs d8, colors alternate, 0 illegal-ours, CI about −55..+171).
  The “−269 Elo” figure is the v1.8.0 row above, not the current engine.
- M1.3 64-bit Zobrist is merged (`fb20831`, #215) and measured.
  `bench/sf_match_m13_n40.log`: 19–6–15, score 0.550, +35 Elo
  (CI about −73..+151), 0 illegal-ours. Within noise of the M1.1 log.
  Not an Elo lever.
- M1.2 (castling/en-passant hash keys) stays closed. Both n=40 logs have
  0 illegal-ours.

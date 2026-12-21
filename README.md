# [Achievement Atlas](https://coolcode.ca/achievementatlas/)
By Jeffrey Dyer

<!-- coolcode:guide -->
Compare Tetris on Game Boy and NES. The saved sets have 13 and 37 achievements. Enter 5 earned in A to see 8 left, or choose a different pair from the collection.
<!-- /coolcode:guide -->

## Reproduce a result

A fixed selection of 91 base sets across eight systems was reviewed December 19, 2026 from public [RetroAchievements](https://retroachievements.org/) listings. This is a handpicked sample, with an emphasis on comparing related releases across platforms. It cannot establish console coverage or difficulty. The date is the review date. Individual listings may have been cached earlier. Each game ID resolves to its own source. Compare [508](https://retroachievements.org/game/508) with [2022](https://retroachievements.org/game/2022) to check the initial example. The signed difference is 37 − 13 = 24. The first bar occupies 13/37 of the scale and the longer bar is full. Points are base totals for whole sets.

Only factual game metadata is included. No user history, protected artwork, game files, hashes or challenge descriptions. Game names belong to their respective owners. CoolCode is independent of RetroAchievements. Check the [terms](https://retroachievements.org/terms) and [API documentation](https://api-docs.retroachievements.org/getting-started) before expanding the service. RetroAchievements records are separate from this repository’s code licence.

The local comparison does not require an account or keys. Earned counts, typed searches and filters stay in memory and are discarded on reload. A shared URL fragment includes only two saved game IDs. CoolCode counts a tool-level visit. The optional lookup passes only a console ID to the reference Worker, which holds the `RETROACHIEVEMENTS_API_KEY` secret. The server requests supported games with hashes disabled and keeps reduced lists for up to a day. The browser shows a maximum of 1,500 titles and flags partial results. These lists may include subsets and never overwrite the saved collection. Errors and unavailable credentials appear beside the console button.

## Follow progress across games

Enter earned counts in the two comparison panels. Choose **Find a game** to filter the collection by **In progress** or **Completed** and sort by **Fewest left**. Progress counts reflect the current title, system and size filters. A game counts as complete only when its full, nonzero set has been earned. Games without recorded progress use their full set size for sorting. **Back to game list** returns to the last selection when it remains visible. **Reset filters** keeps the counts. **Clear progress** or reloading removes them.

## Expand or customize

Add records in `web/library.json`. Confirm the current base set at `https://retroachievements.org/game/ID`, keep the integer game ID and original system number, record the name, count and base points, then review the sample and update the date and fixture checks. Git preserves earlier editions. Edit the default IDs, system labels, result page size or endpoint in `web/config.mjs`. The server also enforces its own console list. No scheduled data jobs.

## Test and publish

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, then `python3 scripts/build.py`. Install browser dependencies with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`, then run `python3 tests/browser_smoke.py`. Preview using `python3 -m http.server --directory dist`. Push to main for the Pages workflow, then check the deployed comparison before adding it to the CoolCode catalogue.

# GitRelic

[Open the research workspace](https://cianmanrun.github.io/CodeDNA/app/) · [Original question](https://x.com/toly/status/2102114612498116962) · [Methods](https://cianmanrun.github.io/CodeDNA/app/#/methods)

An interactive history of Rust source in the Solana Labs and Agave validator lineage. Independent of Solana Labs, Anza and Anatoly Yakovenko. No credentials or wallet required.

**Entry point** — The complete application lives in `app/`. The repository root only redirects to that folder. Replace the root index with a separate introduction when ready. Link to `./app/` from that page. Keep the relative URLs in the application.

## Journal edition

The reading interface follows the layout of [Orb Economy](https://orbeconomy.com/). GitRelic uses its own implementation, pixel diagrams, validator research and source data. The introduction at the domain root remains independent. Hash routes work on plain static hosting and preserve the selected snapshot in shareable links.

- Overview, six chapters and the contents page give different paths through the study.
- Twelve field guides and twelve paired notes include charts, downloadable datasets and commands for independent inspection.
- The index of figures, glossary, note index and methods page serve as the reference desk.
- The survival lab compares patch cohorts by original filename. Line explorer, contributor profiles and the release browser operate on the complete local datasets.

The active journal is assembled by app/journal.js with app/writing.js, app/art.js and app/journal.css. The main router and data tools are in app/app.js. The X handle is configured in app/token.js.

## Onchain archive

[Inspect editions](https://cianmanrun.github.io/CodeDNA/app/#/archive) and [verify or restore the packages](ARCHIVE.md). Source packages are prepared independently from mainnet publication.

## Live contract address

The address register is address.json on the independent ca-live branch of cianmanrun/CodeDNA. GitHub Pages publishes main only. Use an authenticated GitHub CLI account with Contents write access. No write credentials are sent to visitors. Confirm the official mint independently before publishing. The client and publisher check that the base58 representation decodes to 32 bytes, which does not establish mint ownership or mainnet status.

Run these commands from the checkout. Replace the placeholder with a verified public mint.

```sh
python publish_ca.py --status
python publish_ca.py --set <MINT_ADDRESS>
python publish_ca.py --clear
python publish_ca.py --probe
```

The writer checks the existing GitHub blob ID on each change. A stale ID stops the update. Run --status to inspect the latest value before retrying. A local cache of the public revision and blob ID lives in ~/.cache/gitrelic. The probe writes a new revision while preserving the address. Clearing records an empty string and shows TBA. Use this script for every change so revisions increase.

Active tabs subscribe to ntfy.sh for a refresh signal. The relay sees connection metadata such as IP addresses. The message contains no CA. The only address source is the public GitHub Contents endpoint. Clients reject invalid addresses and older revisions. The app also checks every 90 seconds, on reconnect and on return to the tab. Network restrictions, relay failures and GitHub rate limits can delay updates. If the first read fails the default is TBA. Subsequent failures keep the last accepted revision while the client retries.

Run python test_ca.py http://127.0.0.1:8080/app/ with Playwright and Chrome for an isolated integration test. It intercepts CA reads and never publishes a test mint.

## Run and publish

Run `python -m http.server 8080 --bind 127.0.0.1` from this directory and visit http://127.0.0.1:8080/app/ in a current browser. Use HTTP for module imports and fetch. The research pages run without a build or external APIs. Live CA updates require an internet connection. GitHub Pages can serve the root of main with .nojekyll. Use a host that serves .js as JavaScript and .gz as binary. The app also handles automatically decompressed responses.

## Research scope

12 fully indexed source snapshots span v0.1.1 through v4.5.2. The 645 stable tags in the release table use direct, adjacent version-order comparisons. Prereleases are excluded. The repository cutoff is v1.17.25. All earlier matching tags come from solana-labs/solana and later tags from anza-xyz/agave. Git tag commit dates may differ from announcements. The selected snapshot defaults to v4.3.0.

Overview and Explorer count nonblank Rust lines, including braces, comments and tests. The 2,830 lines for Anatoly Yakovenko are a last-touch count at Agave v4.3.0. Do not interpret 0.47% as his original code's survival rate. Git's default blame follows full-file renames. Whitespace changes can affect attribution. Author names use Git's mailmap-aware field grouped case-insensitively. This does not resolve every alias or distinguish different people sharing a name. Bot authors are included.

A separate first-commit measure traces the earliest author timestamp matching Yakovenko in the history of v4.3.0. The original patch 01359717 added 430 nonblank Rust lines. The snapshot generator checks each surviving original path and line number against that patch. This measure captures unchanged attribution and cannot prove whether an algorithm still exists after rewrites.

Compare matches the multiset of originating commit, original path and original line number. It pairs duplicates one to one. A change of attribution may represent a move, formatting, rewriting or actual deletion. Release diffs include physical blank lines. Charts use equal horizontal spacing by indexed release. Some series exclude the first snapshot because it predates the patch or has no baseline. Author icons use deterministic name patterns.

## Reproduce the data

Use Python 3.11+, Git, and an empty working directory outside this repository for the bare clone and cache. The commands below assume the current directory is the GitRelic checkout. A complete clone is required. No upstream code is compiled or executed.

```sh
git clone --bare --no-tags --single-branch --branch master https://github.com/anza-xyz/agave.git ../validator.git
git -C ../validator.git fetch origin '+refs/tags/*:refs/tags/*'
git -C ../validator.git fetch --no-tags https://github.com/solana-labs/solana.git '+refs/tags/v*:refs/tags/legacy/v*'
git -C ../validator.git commit-graph write --reachable --changed-paths
python releases.py ../validator.git
python blame.py ../validator.git ../cache v4.3.0 v4.5.2 v4.4.0 v4.2.0 v3.0.0 v2.0.0 v1.18.26 legacy/v1.14.0 legacy/v1.8.0 legacy/v1.0.0 legacy/v0.20.0 legacy/v0.1.1
python indexer.py ../validator.git ../cache
python summary.py ../validator.git
python metrics.py
python check.py
```

Set JOBS to limit concurrent git blame processes. Preserve the tag hashes in app/data/index.json and app/data/releases.json when reproducing this publication. For a new snapshot, add its tag to blame.py arguments and to the indexer default list, update the stable release cutoff in releases.py, and update document text and regression expectations. Include the upstream license in the snapshot folder. Keep the raw blame cache outside the served site. It contains Git metadata excluded from the web build.

`python check.py` checks source row coverage, totals, attribution and the release ID for every snapshot. To run browser tests install Playwright for Python and Chrome, then run `python test_ui.py http://127.0.0.1:8080/app/` while the server runs.

## Files

- app/data/metrics.json combines the compact snapshot reports with per-year counts, original-file cohorts, matched origins and word-filter totals. Regenerate it with python metrics.py after updating the snapshots.

- app/data/index.json contains snapshot statistics and immutable commit references.
- app/data/releases.json contains adjacent Git diff --numstat -M50% results restricted to *.rs.
- Each lines.gz is gzip JSON. The files, authors and commits arrays use zero-based indices. Each commit is [hash, author index, author time in UTC seconds, subject excerpt]. Each file has ordered blocks [first physical line, count, commit index, first original line, optional original path]. Line numbers are one-based.
- Each text.gz contains corresponding arrays of physical source lines without terminators. summary.json is the initial view. No source text download is required to display Overview.

## Credits

Validator source extracts and attribution records are derived from [Solana Labs](https://github.com/solana-labs/solana) and [Agave](https://github.com/anza-xyz/agave). Source lines were split, serialized and compressed for research. Upstream notices are included in each version folder and the Apache License 2.0 is in app/assets/apache.txt. The public profile thumbnail and short quotation attribute the linked X post to @toly. No endorsement is implied.

The GitRelic header, footer and favicon use the transparent vector mark. The square PNG is a browser rendering of the same vector for social previews and Apple touch icons. The original supplied artwork stays in assets/GitRelic.png. [Jersey 15](https://fonts.google.com/specimen/Jersey+15) is served locally under the bundled SIL Open Font License.

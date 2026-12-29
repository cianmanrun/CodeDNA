# GitRelic editions

[Open the archive](https://cianmanrun.github.io/CodeDNA/app/#/archive)

## What is preserved

An edition is a committed source tree, including the research data, brand files, licenses and tools. It excludes Git internals, untracked files, generated `app/editions/` packages, external services and the separate live CA register. The 12 Rust snapshots cover selected validator releases. They cannot reproduce every upstream Git object.

The initial package corresponds to commit `2da7ff62cb03656577dfeed7ab8b10777309911c`. Its SHA-256 is `2b63bc7490f5cec9425b27b4b9d55bf41a00f09b6015170d6ede1fc46027dc65`. Record the latest package hash independently. Hashes provided solely by a website share that site's trust boundary.

## Build and verify

Python 3.11+ and Git are sufficient for source packaging. From a complete checkout on main:

```sh
python archive.py prepare HEAD
python archive.py verify
python archive.py verify --edition 1 --root 2b63bc7490f5cec9425b27b4b9d55bf41a00f09b6015170d6ede1fc46027dc65 --restore ../edition-01
```

Restoration requires a new directory. The browser also exports a verified tar of the selected source tree. The edition register itself requires the generated edition files. Run a restored website with a local HTTP server using the README instructions.

The GitHub workflow builds the latest main tree after source pushes, verifies reconstruction, commits generated packages if necessary and requests a branch-based Pages build. Closely spaced pushes can coalesce. Use full history and fast-forward local main before editing. Changes only to generated packages are ignored. If Actions lacks write permissions, prepare locally and push the generated directory. The workflow never accesses Solana keys or publishes transactions.

Each deterministic USTAR package starts with GITRELIC.json. This manifest contains the committed Git SHA and UTC timestamp, the preceding tar SHA-256 or null, every path with its byte count and SHA-256, a changed path list, and a deletion list. Only changed files follow. Headers use mode 0644 and time zero. The content digest of the tar is the edition identifier. Original names must fit the supported portable path rules. Submodules, links and executable files are rejected. A single edition must stay under 99 MiB. Monitor repository and Pages storage before adding large datasets. Review public redistribution rights and never commit credentials.

## Solana transaction history

Install `solders==0.27.1` in a dedicated environment. The reader and writer share the same format. Each legacy transaction has one fee payer signature and one SPL Noop instruction. Program `noopb9bkMVfRPU8AsbpTUg8AQkHtKwMYZiFUjNRtMmV` receives one readonly, unsigned account whose public key is the 32-byte package digest. This is a lookup key, never a payment destination. Noop stores no account state. Instruction data is a 44-byte header followed by at most 900 raw tar bytes.

| Offset | Field |
| --- | --- |
| 0 | ASCII GR01 |
| 4 | 32-byte tar SHA-256 |
| 36 | Zero-based fragment index, little-endian u32 |
| 40 | Total fragment count, little-endian u32 |
| 44 | Payload, 900 bytes except the final fragment |

Noop does not enforce authorship or uniqueness. Indexing services can return unrelated records. Pin the public publisher and expected digest separately. The reader pages through getSignaturesForAddress and retrieves successful finalized transactions using getTransaction with base64 encoding. It verifies Ed25519 signatures, signer, locator, program, frame, ordering and digest. It tolerates identical duplicates, rejects conflicting payloads and requires every index. The RPC is trusted for chain membership and finality. Use independent archival RPCs to cross-check, and retain offline copies in case older entries become unavailable.

## Operations

`python ledger.py plan` is offline. Set GITRELIC_RPC privately to an HTTPS archival RPC supporting batched requests. Select mainnet or devnet explicitly and check the genesis hash. Run read-only audits from the current checkout:

```sh
python ledger.py audit --network mainnet --publisher PUBLIC_KEY --out ../audit
python ledger.py recover --network mainnet --publisher PUBLIC_KEY --roots ROOT_1 ROOT_2 --out ../restored
```

Recovery accepts a chronological list of independently obtained package digests. It works without a local package index. Keep archive.py and ledger.py available independently. Supply a fresh recovery directory. An audit with `--install-receipts` additionally updates the public register only after all editions have passed full mainnet readback. Review and commit index.json and *.proof.json together. Proof records contain zero-based index, transaction signature, slot and optional block time. The browser displays these published receipts and links to Explorer. Use the CLI for a fresh RPC audit.

Publishing is a separate, explicitly funded operator action. It is never performed by the web app or CI. The `publish` subcommand requires the pinned public key, network, dedicated external Solana keypair file, precise approved package digest and a maximum fee in lamports per invocation. Only use a trusted host and endpoint. Run one writer at a time. Check the deployed program before use. This version submits at most ten fragments per batch, waits for finalized status and requires quotes of 5,000 lamports per transaction. Allow substantial time for tens of thousands of transactions. If submission is interrupted, check pending signatures and let outstanding blockhashes expire before resuming. Resumption re-reads finalized fragments. Fees for previous attempts, duplicates, failed transactions, provider fees and retries are separate. Never assume an empty or incomplete RPC response proves that a package has not previously been posted.

## Tests

```sh
python test_archive.py
python test_archive_ui.py http://127.0.0.1:43980/app/
python test_archive_svm.py /path/to/spl-noop.so --full
```

The UI suite uses the existing Chrome and Playwright setup. LiteSVM requires a compatible solders wheel (tested on Linux) and a locally verified executable. The initial VM run used SPL Noop executable SHA-256 `3ebf49dd7d38bd45422caa3482446cd2d4867f956b040b1b75d6aafabdce8db7`, an ephemeral key and test balances. Local success does not prove that any mainnet transaction exists.

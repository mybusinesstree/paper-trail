# Contributing to Paper Trail

Try the [official reader](https://mybusinesstree.com/paper-trail/records.html) or build the community edition using the [README](README.md). Useful contributions include accessibility improvements, verified contact corrections, translations and new record formats.

## Protect the people using the tool

Issues and pull requests are public. Use fictional accounts, dates, identifiers and records. Keep real screenshots, inbox replies, exports and network captures out of this repository, even when a problem occurs only on a particular phone. For a security concern follow [SECURITY.md](SECURITY.md).

## Propose a change

1. Check for related issues and describe the problem in plain language. For a directory change include the official government URL and when you checked it.
2. Make a small change in a branch. Keep evidence processing on the device. Document what a record establishes and what remains unknown.
3. Build and run the tests in the README. For a new detector include a synthetic match, an unrelated record and a malformed input. Confirm the reader still works offline and drafts exclude private values.
4. Review your diff and commit only intended source, tests or documentation. Leave generated builds, reports and local configuration out. SHA256SUMS describes the tagged upstream source release. The release maintainer refreshes it for new packages.
5. In the pull request, describe what changed, what you tested and any limits. Submit only material you have rights to distribute under this project's MIT license.

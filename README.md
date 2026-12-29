# Paper Trail 1.2.1

A free tool for consumers and small businesses reviewing saved Claude records. You can review a file, prepare a separate copy for a regulator or attorney, or write a question for a state office. Use a different label for each device. Downloads, permissions and byte counts alone cannot show that a particular test ran or what was transmitted.

[Open the official app](https://mybusinesstree.com/paper-trail/records.html) · [Read the investigation](https://mybusinesstree.com/paper-trail/index.html) · [Contribute](CONTRIBUTING.md) · [Report a security issue](SECURITY.md) · [Roadmap](ROADMAP.md)

**Keep your evidence private.** GitHub issues and pull requests are public. Only use fictional examples here. The official app and the community edition process selected records locally. Private archive downloads are unencrypted.

## Build without a network connection

Clone this repository or extract the source ZIP. Open a terminal in the folder containing this README. Use Python 3.10 or later. No pip packages, account, API keys or private website checkout are required.

    python3 build.py

On Windows use `py -3 build.py`. Open `article/records.html` directly for the reader or `article/index.html` for the letter builder. To test installation and offline caching, serve the generated web folder locally.

    python3 -m http.server 8000 --bind 127.0.0.1 --directory web

Visit http://127.0.0.1:8000/records.html and wait for Ready offline. For public hosting use HTTPS and serve sw.js as JavaScript. Keep the HTML and service worker unchanged in transit. Script hashes and the offline manifest protect the reviewed files against unintended changes. A compromised host could replace the checks themselves.

## What you can inspect

- records.js handles selected files, Apple reports, private ZIPs and redacted drafts. traces.js reviews dated desktop log entries, markers and existing network archives. android.js handles the optional filtered Android JSON. See ANDROID-READ-ME.txt in source before considering USB access.
- letters.js, states.js and contacts.json power the interactive guide and letter builder. Verify office details against primary public sources before relying on them. The 2026 directory is a dated snapshot.
- pwa.js and sw.js handle installation and offline caching. Only the listed public files are cached. Evidence stays in browser memory unless you download, copy or otherwise share it. Exports are unencrypted. External destinations and hosting providers have separate privacy practices.
- This standalone build uses neutral presentation, the same record review logic and a compact directory page. The publisher’s article, print editions, brand assets, hosting configuration and ORBIT are outside the source release. Print links point to the live publisher and need a connection. Forks can replace those links.

## Contribute safely

Use the Feedback or Suggestion or Report a Bug category at https://mybusinesstree.com/en/contact and mention Paper Trail and the version. Include the expected result, actual result, operating system, browser and smallest fictional example that demonstrates the issue. For contact corrections include an official source. Never share phone reports, network captures, logs, account details, access tokens or private ZIPs. For a sensitive issue request a private contact channel first.

Optional browser tests use Node.js, Playwright and fflate. Installation of test dependencies needs a network connection. The build itself uses only Python. Run from the extracted root after building.

    npm install --no-save playwright@1.63.0 fflate@0.8.3
    npx playwright install chromium
    node tests/test-records.cjs
    node tests/test-traces.cjs
    node tests/states.cjs
    node tests/pwa.cjs

The tests use made-up records and local pages. Rebuild after edits. Keep at least one negative test for every new detector. A match is a lead, not authentication or proof of unauthorized tracking.

## Reuse

Copyright (c) 2026 MyBasic LLC. Paper Trail software and its accompanying source documentation are distributed under the MIT license in LICENSE. Keep the notice with copies or substantial portions. Names and logos do not imply endorsement of forks. The bundled fflate 0.8.3 library carries its own MIT notice in source/vendor/fflate.LICENSE. Public reference links remain subject to their respective publishers’ terms.

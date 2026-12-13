# Third-party notices

Except as listed below, the code in this repository is released under the MIT licence
(see `LICENSE`). The components below keep their own licence.

## ZeroTier rule compiler

- Copyright (c) ZeroTier, Inc. <https://www.zerotier.com>
- Licence: Mozilla Public License 2.0 (`licenses/MPL-2.0.txt`)
- Source: <https://github.com/zerotier/ZeroTierOne/tree/dev/rule-compiler>
- Files: `backend/rule-compiler.js`, and `frontend/src/constants.js`, which takes its
  names and values from the compiler. Both remain under MPL 2.0.

Changes made to `rule-compiler.js`:

1. `ethertype` and `ipprotocol` matches carry a `_sourceValue` field with the value as
   typed, so the preview can show `ipv4` or `0x0800` as you wrote it.
2. A semicolon on its own also closes an empty block, so `accept ;` can be followed by
   further rules.

(Upstream's `package.json` for the compiler still says `GPL-2.0`; the licence header in
the source file and the repository's `LICENSE.txt` say MPL 2.0.)

## Default rule set

`frontend/default-rules.txt` is based on the default flow rules that ZeroTier gives to
new networks, (c) ZeroTier, Inc.

## Dependencies and base image

npm packages (React, Express, Monaco Editor and others) and the `node` Alpine base image
are distributed under their respective licences. The code editor (Monaco) is loaded by
the browser from the jsDelivr CDN.

## No affiliation, no responsibility

This project is not affiliated with, sponsored or endorsed by ZeroTier, Inc. ZeroTier is
a trademark of its owner.

The authors of this project are not responsible for third-party code, services or
documentation. Everything is provided "as is", without warranty. Review every rule set
before you apply it to a network.

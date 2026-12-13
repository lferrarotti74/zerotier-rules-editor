
const { compile } = require('../backend/rule-compiler.js');

const tests = [
  {
    name: "Invalid: ipprotocol icmp (icmp is reserved)",
    src: "accept ipprotocol icmp;",
    expectError: true
  },
  {
    name: "Valid: ipprotocol 1",
    src: "accept ipprotocol 1;"
  },
  {
    name: "Valid: ipprotocol tcp",
    src: "accept ipprotocol tcp;"
  },
  {
    name: "Valid: chr tcp_syn",
    src: "accept chr tcp_syn;"
  },
  {
    name: "Invalid: chr tcpsyn",
    src: "accept chr tcpsyn;",
    expectError: true
  },
  {
    name: "Valid: include with ()",
    src: "macro m() accept; ; cap c id 1 include m(); ;"
  },
  {
    name: "Valid: include without () (optional for no-arg macros)",
    src: "macro m() accept; ; cap c id 1 include m; ;"
  },
  {
    name: "Valid: ethertype ipv4",
    src: "accept ethertype ipv4;"
  },
  {
    name: "Valid: ipprotocol icmpv6",
    src: "accept ipprotocol icmpv6;"
  }
];

console.log("Running rule compiler tests...\n");

let passed = 0;
let failed = 0;

tests.forEach(t => {
  const rules = [];
  const caps = [];
  const tags = [];
  
  try {
    const err = compile(t.src, rules, caps, tags);
    
    if (t.expectError) {
      if (err) {
        console.log(`[PASS] ${t.name}: Got expected error: "${err}"`);
        passed++;
      } else {
        console.log(`[FAIL] ${t.name}: Expected error but got success.`);
        failed++;
      }
    } else {
      if (err) {
        console.log(`[FAIL] ${t.name}: Expected success but got error: "${err}"`);
        failed++;
      } else {
        console.log(`[PASS] ${t.name}: Success.`);
        passed++;
      }
    }
  } catch (e) {
    console.log(`[FAIL] ${t.name}: Exception: ${e.message}`);
    failed++;
  }
});

console.log(`\nTests completed: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exitCode = 1;

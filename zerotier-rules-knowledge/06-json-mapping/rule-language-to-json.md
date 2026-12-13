# Rule Language to JSON Translation

This document provides complete mappings between ZeroTier rule definition language and JSON format.

## Basic Structure

### Rule Language
```
action
  [match]
  [and/or match]
;
```

### JSON Equivalent
```json
[
  {
    "type": "MATCH_*",
    "not": false,
    "or": false,
    ...match-specific fields
  },
  {
    "type": "ACTION_*"
  }
]
```

---

## Actions

| Rule Language | JSON Type | Additional Fields |
|---------------|-----------|-------------------|
| `accept` | `ACTION_ACCEPT` | None |
| `drop` | `ACTION_DROP` | None |
| `break` | `ACTION_BREAK` | None |
| `tee <len> <addr>` | `ACTION_TEE` | `length`, `address` |
| `redirect <addr>` | `ACTION_REDIRECT` | `address` |

### Examples

**accept**
```
accept;
```
```json
{
  "type": "ACTION_ACCEPT"
}
```

**tee**
```
tee 128 deadbeef01;
```
```json
{
  "type": "ACTION_TEE",
  "length": 128,
  "address": "deadbeef01"
}
```

**redirect**
```
redirect abcd123456;
```
```json
{
  "type": "ACTION_REDIRECT",
  "address": "abcd123456"
}
```

---

## Match Conditions

### ethertype

**Rule Language**: `ethertype <type>`

**JSON Type**: `MATCH_ETHERTYPE`

**Fields**:
- `etherType`: Number (decimal)
- `not`: Boolean
- `or`: Boolean

**Example**:
```
accept ethertype ipv4;
```
```json
{
  "type": "MATCH_ETHERTYPE",
  "etherType": 2048,
  "not": false,
  "or": false
}
```

### ipprotocol

**Rule Language**: `ipprotocol <protocol>`

**JSON Type**: `MATCH_IP_PROTOCOL`

**Fields**:
- `ipProtocol`: Number (0-255)
- `not`: Boolean
- `or`: Boolean

**Example**:
```
accept ipprotocol tcp;
```
```json
{
  "type": "MATCH_IP_PROTOCOL",
  "ipProtocol": 6,
  "not": false,
  "or": false
}
```

### dport

**Rule Language**: `dport <port>` or `dport <start-end>`

**JSON Type**: `MATCH_IP_DEST_PORT_RANGE`

**Fields**:
- `start`: Number (1-65535)
- `end`: Number (1-65535)
- `not`: Boolean
- `or`: Boolean

**Examples**:
```
accept dport 80;
```
```json
{
  "type": "MATCH_IP_DEST_PORT_RANGE",
  "start": 80,
  "end": 80,
  "not": false,
  "or": false
}
```

```
accept dport 8000-8080;
```
```json
{
  "type": "MATCH_IP_DEST_PORT_RANGE",
  "start": 8000,
  "end": 8080,
  "not": false,
  "or": false
}
```

### sport

**Rule Language**: `sport <port>` or `sport <start-end>`

**JSON Type**: `MATCH_IP_SOURCE_PORT_RANGE`

**Fields**:
- `start`: Number
- `end`: Number
- `not`: Boolean
- `or`: Boolean

**Example**:
```
accept sport 53;
```
```json
{
  "type": "MATCH_IP_SOURCE_PORT_RANGE",
  "start": 53,
  "end": 53,
  "not": false,
  "or": false
}
```

### ipsrc

**Rule Language**: `ipsrc <ip/prefix>`

**JSON Type**: `MATCH_IPV4_SOURCE` or `MATCH_IPV6_SOURCE`

**Fields**:
- `ip`: String (CIDR notation)
- `not`: Boolean
- `or`: Boolean

**Example** (IPv4):
```
accept ipsrc 10.0.0.0/8;
```
```json
{
  "type": "MATCH_IPV4_SOURCE",
  "ip": "10.0.0.0/8",
  "not": false,
  "or": false
}
```

**Example** (IPv6):
```
accept ipsrc 2001:db8::/32;
```
```json
{
  "type": "MATCH_IPV6_SOURCE",
  "ip": "2001:db8::/32",
  "not": false,
  "or": false
}
```

### ipdest

**Rule Language**: `ipdest <ip/prefix>`

**JSON Type**: `MATCH_IPV4_DEST` or `MATCH_IPV6_DEST`

**Fields**:
- `ip`: String (CIDR notation)
- `not`: Boolean
- `or`: Boolean

**Example**:
```
accept ipdest 192.168.1.0/24;
```
```json
{
  "type": "MATCH_IPV4_DEST",
  "ip": "192.168.1.0/24",
  "not": false,
  "or": false
}
```

### chr

**Rule Language**: `chr <characteristic>`

**JSON Type**: `MATCH_CHARACTERISTICS`

**Fields**:
- `mask`: Number (bitmask)
- `not`: Boolean
- `or`: Boolean

**Example**:
```
break chr tcp_syn and not chr tcp_ack;
```
```json
[
  {
    "type": "MATCH_CHARACTERISTICS",
    "mask": 4,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_CHARACTERISTICS",
    "mask": 2,
    "not": true,
    "or": false
  },
  {
    "type": "ACTION_BREAK"
  }
]
```

### icmp

**Rule Language**: `icmp <type> <code>`

**JSON Type**: `MATCH_ICMP`

**Fields**:
- `icmpType`: Number (0-255 or -1)
- `icmpCode`: Number (0-255 or -1)
- `not`: Boolean
- `or`: Boolean

**Example**:
```
accept icmp 8 0;
```
```json
{
  "type": "MATCH_ICMP",
  "icmpType": 8,
  "icmpCode": 0,
  "not": false,
  "or": false
}
```

### Tag Matches

**tdiff**
```
accept tdiff department 0;
```
```json
{
  "type": "MATCH_TAGS_DIFFERENCE",
  "id": <tag-id>,
  "value": 0,
  "not": false,
  "or": false
}
```

**tseq**
```
accept tseq server_type 1;
```
```json
{
  "type": "MATCH_TAG_SENDER",
  "id": <tag-id>,
  "value": 1,
  "not": false,
  "or": false
}
```

**treq**
```
accept treq server_type 2;
```
```json
{
  "type": "MATCH_TAG_RECEIVER",
  "id": <tag-id>,
  "value": 2,
  "not": false,
  "or": false
}
```

**tand**
```
accept tand permissions 1;
```
```json
{
  "type": "MATCH_TAGS_BITWISE_AND",
  "id": <tag-id>,
  "value": 1,
  "not": false,
  "or": false
}
```

**tor**
```
accept tor permissions 1;
```
```json
{
  "type": "MATCH_TAGS_BITWISE_OR",
  "id": <tag-id>,
  "value": 1,
  "not": false,
  "or": false
}
```

**txor**
```
accept txor environment 0;
```
```json
{
  "type": "MATCH_TAGS_BITWISE_XOR",
  "id": <tag-id>,
  "value": 0,
  "not": false,
  "or": false
}
```

**teq**
```
accept teq zone 100;
```
```json
{
  "type": "MATCH_TAGS_EQUAL",
  "id": <tag-id>,
  "value": 100,
  "not": false,
  "or": false
}
```

### Other Matches

**framesize**
```
accept framesize 64-1500;
```
```json
{
  "type": "MATCH_FRAME_SIZE_RANGE",
  "start": 64,
  "end": 1500,
  "not": false,
  "or": false
}
```

**random**
```
tee 128 monitor01
  random 0.1
;
```
```json
{
  "type": "MATCH_RANDOM",
  "probability": 2576980377,
  "not": false,
  "or": false
}
```
Note: probability is uint32, calculated as: floor(0.1 * 4294967295)

**iptos**
```
accept iptos 0xFC 0x2E-0x2E;
```
```json
{
  "type": "MATCH_IP_TOS",
  "mask": 252,
  "start": 46,
  "end": 46,
  "not": false,
  "or": false
}
```

**ztsrc**
```
accept ztsrc abcdef1234;
```
```json
{
  "type": "MATCH_SOURCE_ZEROTIER_ADDRESS",
  "zt": "abcdef1234",
  "not": false,
  "or": false
}
```

**ztdest**
```
accept ztdest 9876543210;
```
```json
{
  "type": "MATCH_DEST_ZEROTIER_ADDRESS",
  "zt": "9876543210",
  "not": false,
  "or": false
}
```

**macsrc**
```
accept macsrc 00:11:22:33:44:55;
```
```json
{
  "type": "MATCH_MAC_SOURCE",
  "mac": "00:11:22:33:44:55",
  "not": false,
  "or": false
}
```

**macdest**
```
accept macdest aa:bb:cc:dd:ee:ff;
```
```json
{
  "type": "MATCH_MAC_DEST",
  "mac": "aa:bb:cc:dd:ee:ff",
  "not": false,
  "or": false
}
```

---

## Operators

### and (default)

**Rule Language**: `and` or implicit

**JSON**: `"or": false`

**Example**:
```
accept
  ipprotocol tcp
  and dport 80
;
```
```json
[
  {
    "type": "MATCH_IP_PROTOCOL",
    "ipProtocol": 6,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 80,
    "end": 80,
    "not": false,
    "or": false
  },
  {
    "type": "ACTION_ACCEPT"
  }
]
```

### or

**Rule Language**: `or`

**JSON**: `"or": true`

**Example**:
```
accept dport 80 or dport 443;
```
```json
[
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 80,
    "end": 80,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 443,
    "end": 443,
    "not": false,
    "or": true
  },
  {
    "type": "ACTION_ACCEPT"
  }
]
```

### not

**Rule Language**: `not`

**JSON**: `"not": true`

**Example**:
```
drop not ethertype ipv4;
```
```json
[
  {
    "type": "MATCH_ETHERTYPE",
    "etherType": 2048,
    "not": true,
    "or": false
  },
  {
    "type": "ACTION_DROP"
  }
]
```

---

## Constants

### Ethertype Constants

| Name | Decimal | Hex |
|------|---------|-----|
| ipv4 | 2048 | 0x0800 |
| arp | 2054 | 0x0806 |
| wol | 2114 | 0x0842 |
| rarp | 32821 | 0x8035 |
| atalk | 32923 | 0x809B |
| aarp | 33011 | 0x80F3 |
| ipx_a | 33079 | 0x8137 |
| ipx_b | 33080 | 0x8138 |
| ipv6 | 34525 | 0x86DD |

### IP Protocol Constants

| Name | Number |
|------|--------|
| icmp | 1 |
| igmp | 2 |
| ipip | 4 |
| tcp | 6 |
| egp | 8 |
| igp | 9 |
| udp | 17 |
| rdp | 27 |
| esp | 50 |
| ah | 51 |
| icmp6 | 58 |
| l2tp | 115 |
| sctp | 132 |
| udplite | 136 |

### Characteristic Bitmasks

| Name | Hex | Decimal |
|------|-----|---------|
| inbound | 0x8000 | 32768 |
| multicast | 0x4000 | 16384 |
| broadcast | 0x2000 | 8192 |
| ipauth | 0x0400 | 1024 |
| tcp_fin | 0x0001 | 1 |
| tcp_syn | 0x0004 | 4 |
| tcp_rst | 0x0008 | 8 |
| tcp_psh | 0x0010 | 16 |
| tcp_ack | 0x0002 | 2 |
| tcp_urg | 0x0020 | 32 |
| tcp_ece | 0x0040 | 64 |
| tcp_cwr | 0x0080 | 128 |
| tcp_ns | 0x0100 | 256 |
| tcp_rs2 | 0x0200 | 512 |
| tcp_rs1 | 0x0400 | 1024 |
| tcp_rs0 | 0x0800 | 2048 |

---

## Complete Examples

### Example 1: Simple HTTP Allow

**Rule Language**:
```
accept
  ipprotocol tcp
  and dport 80
;
```

**JSON**:
```json
[
  {
    "type": "MATCH_IP_PROTOCOL",
    "ipProtocol": 6,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 80,
    "end": 80,
    "not": false,
    "or": false
  },
  {
    "type": "ACTION_ACCEPT"
  }
]
```

### Example 2: Block Non-IP

**Rule Language**:
```
drop
  not ethertype ipv4
  and not ethertype arp
;
```

**JSON**:
```json
[
  {
    "type": "MATCH_ETHERTYPE",
    "etherType": 2048,
    "not": true,
    "or": false
  },
  {
    "type": "MATCH_ETHERTYPE",
    "etherType": 2054,
    "not": true,
    "or": false
  },
  {
    "type": "ACTION_DROP"
  }
]
```

### Example 3: Multiple Ports

**Rule Language**:
```
accept
  dport 80 or dport 443 or dport 8080
  and ipprotocol tcp
;
```

**JSON**:
```json
[
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 80,
    "end": 80,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 443,
    "end": 443,
    "not": false,
    "or": true
  },
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 8080,
    "end": 8080,
    "not": false,
    "or": true
  },
  {
    "type": "MATCH_IP_PROTOCOL",
    "ipProtocol": 6,
    "not": false,
    "or": false
  },
  {
    "type": "ACTION_ACCEPT"
  }
]
```

### Example 4: TCP Whitelisting

**Rule Language**:
```
accept dport 22;
break chr tcp_syn and not chr tcp_ack;
accept;
```

**JSON**:
```json
[
  {
    "type": "MATCH_IP_DEST_PORT_RANGE",
    "start": 22,
    "end": 22,
    "not": false,
    "or": false
  },
  {
    "type": "ACTION_ACCEPT"
  },
  {
    "type": "MATCH_CHARACTERISTICS",
    "mask": 4,
    "not": false,
    "or": false
  },
  {
    "type": "MATCH_CHARACTERISTICS",
    "mask": 2,
    "not": true,
    "or": false
  },
  {
    "type": "ACTION_BREAK"
  },
  {
    "type": "ACTION_ACCEPT"
  }
]
```

---

## Tags and Capabilities

### Tag Definition

**Rule Language**:
```
tag department
  id 1000
  enum 100 sales
  enum 200 engineering
  default 0
;
```

**JSON** (network controller format):
```json
{
  "tags": [
    {
      "id": 1000,
      "default": 0,
      "enums": {
        "100": "sales",
        "200": "engineering"
      }
    }
  ]
}
```

### Capability Definition

**Rule Language**:
```
cap admin_ssh
  id 100
  accept
    ipprotocol tcp
    and dport 22
  ;
;
```

**JSON** (network controller format):
```json
{
  "capabilities": [
    {
      "id": 100,
      "default": false,
      "rules": [
        {
          "type": "MATCH_IP_PROTOCOL",
          "ipProtocol": 6,
          "not": false,
          "or": false
        },
        {
          "type": "MATCH_IP_DEST_PORT_RANGE",
          "start": 22,
          "end": 22,
          "not": false,
          "or": false
        },
        {
          "type": "ACTION_ACCEPT"
        }
      ]
    }
  ]
}
```

---

## Translation Tips

### 1. Evaluate Left to Right

Rule language evaluates matches left to right:
```
a and b or c
# Is: (a AND b) OR c

b or c and a
# Is: (b OR c) AND a
```

### 2. OR Operator Placement

In JSON, `or` applies to the current match:
```
dport 80 or dport 443
```
Becomes:
```json
[
  {"type": "MATCH_IP_DEST_PORT_RANGE", "start": 80, "end": 80, "or": false},
  {"type": "MATCH_IP_DEST_PORT_RANGE", "start": 443, "end": 443, "or": true}
]
```
The second match has `"or": true`.

### 3. NOT Operator

`not` applies to the immediately following match:
```
not chr tcp_ack
```
Becomes:
```json
{"type": "MATCH_CHARACTERISTICS", "mask": 2, "not": true}
```

### 4. Implicit AND

When no operator is specified, AND is assumed:
```
ipprotocol tcp
dport 80
```
Both matches have `"or": false`.

---

## Validation

When translating, verify:

1. **All constants resolved**: Names converted to numbers
2. **Operators placed correctly**: `or` on correct match
3. **Matches before actions**: Action always last
4. **Valid field combinations**: Each match type has correct fields
5. **IP version detection**: Use IPv4 vs IPv6 match types appropriately

## Next Steps

- Review [Grammar](./grammar.md) for formal syntax
- Study [Examples](../05-examples/) for complex translations
- Use [Validation](../07-validation/) to catch errors

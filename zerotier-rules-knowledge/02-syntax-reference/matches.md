# Match Conditions Reference

Match conditions filter packets based on their properties. Multiple matches can be combined with `and`, `or`, and `not` operators.

## Match Syntax

```
[and|or] [not] <condition> <arguments>
```

Default is `and` if no operator specified.

---

## Network Layer Matches

### ethertype

**Description**: Match Ethernet frame type (layer 2)

**Syntax**: `ethertype <type>`

**Arguments**:
- `<type>`: Ethernet type (name or number)

**Valid Named Types**:
- `ipv4` (2048 / 0x0800)
- `arp` (2054 / 0x0806)
- `ipv6` (34525 / 0x86DD)
- `wol` (2114 / 0x0842) - Wake-on-LAN
- `rarp` (32821 / 0x8035)
- `atalk` (32923 / 0x809B) - AppleTalk
- `aarp` (33011 / 0x80F3) - AppleTalk ARP
- `ipx_a` (33079 / 0x8137) - IPX
- `ipx_b` (33080 / 0x8138) - IPX

**Examples**:
```
# Allow IPv4
accept ethertype ipv4;

# Block IPv6
drop ethertype ipv6;

# Allow IPv4 OR ARP
accept ethertype ipv4 or ethertype arp;

# Block non-IP traffic
drop
  not ethertype ipv4
  and not ethertype arp
;

# Numeric form
accept ethertype 2048;  # Same as ipv4
```

**Use Cases**:
- Protocol whitelisting
- Blocking IPv6
- Allowing only IP + ARP

---

### ipprotocol

**Description**: Match IP protocol number (layer 3/4)

**Syntax**: `ipprotocol <protocol>`

**Arguments**:
- `<protocol>`: Protocol name or number (0-255)

**Valid Named Protocols**:
- `icmp` (1) - ICMPv4
- `igmp` (2) - Internet Group Management
- `ipip` (4) - IP-in-IP encapsulation
- `tcp` (6) - TCP
- `egp` (8) - Exterior Gateway Protocol
- `igp` (9) - Interior Gateway Protocol (deprecated)
- `udp` (17) - UDP
- `rdp` (27) - Reliable Data Protocol
- `esp` (50) - Encapsulating Security Payload
- `ah` (51) - Authentication Header
- `icmp6` (58) - ICMPv6
- `l2tp` (115) - Layer 2 Tunneling Protocol
- `sctp` (132) - Stream Control Transmission Protocol
- `udplite` (136) - UDP-Lite

**Examples**:
```
# Allow TCP
accept ipprotocol tcp;

# Allow UDP
accept ipprotocol udp;

# Allow ICMP (numeric)
accept ipprotocol 1;

# Block all but TCP and UDP
drop
  not ipprotocol tcp
  and not ipprotocol udp
;

# Allow TCP or UDP
accept ipprotocol tcp or ipprotocol udp;
```

**Use Cases**:
- Protocol-based filtering
- Allowing specific transport protocols
- Blocking uncommon protocols

**Common Protocols**:
| Number | Name | Description |
|--------|------|-------------|
| 1 | ICMP | Ping, traceroute |
| 6 | TCP | Reliable connections |
| 17 | UDP | Connectionless |
| 47 | GRE | VPN tunneling |
| 50 | ESP | IPsec encryption |
| 58 | ICMPv6 | IPv6 ICMP |

---

## Port Matches

### dport

**Description**: Match destination port (TCP/UDP only)

**Syntax**: `dport <port>` or `dport <start-end>`

**Arguments**:
- `<port>`: Single port number (1-65535)
- `<start-end>`: Port range (inclusive)

**Examples**:
```
# Single port
accept dport 80;

# Port range
accept dport 8000-8999;

# Multiple ports
accept dport 80 or dport 443;

# Any high port
accept dport 1024-65535;

# Well-known ports
drop dport 0-1023;
```

**Use Cases**:
- Service whitelisting (HTTP, SSH, etc.)
- Blocking specific services
- Port ranges for dynamic protocols

**Common Ports**:
| Port | Service | Protocol |
|------|---------|----------|
| 20, 21 | FTP | TCP |
| 22 | SSH | TCP |
| 25 | SMTP | TCP |
| 53 | DNS | UDP/TCP |
| 80 | HTTP | TCP |
| 443 | HTTPS | TCP |
| 3389 | RDP | TCP |
| 5432 | PostgreSQL | TCP |
| 3306 | MySQL | TCP |

---

### sport

**Description**: Match source port (TCP/UDP only)

**Syntax**: `sport <port>` or `sport <start-end>`

**Arguments**:
- `<port>`: Single port number (1-65535)
- `<start-end>`: Port range (inclusive)

**Examples**:
```
# DNS responses (from port 53)
accept sport 53;

# Ephemeral ports
accept sport 1024-65535;

# DNS bidirectional
accept dport 53 or sport 53;

# Block low source ports (potential spoofing)
drop sport 0-1023;
```

**Use Cases**:
- Allowing server responses
- UDP bidirectional communication
- Detecting port spoofing

**Important**: In stateless filtering, you often need both `dport` and `sport`:
```
# ✅ Correct - allows queries and responses
accept dport 53 or sport 53;

# ❌ Incomplete - only allows queries
accept dport 53;
```

---

## IP Address Matches

### ipsrc

**Description**: Match source IP address or network (IPv4 or IPv6)

**Syntax**: `ipsrc <ip/prefix>`

**Arguments**:
- `<ip>`: Single IP address
- `<ip/prefix>`: CIDR network notation

**Examples**:
```
# Single IPv4 address
accept ipsrc 192.168.1.100;

# IPv4 network
accept ipsrc 10.0.0.0/8;

# IPv6 address
accept ipsrc 2001:db8::1;

# IPv6 network
accept ipsrc 2001:db8::/32;

# Block specific subnet
drop ipsrc 172.16.0.0/12;

# Multiple sources
accept ipsrc 10.0.0.0/8 or ipsrc 192.168.0.0/16;
```

**Use Cases**:
- IP whitelisting/blacklisting
- Geo-blocking (with IP ranges)
- Subnet isolation
- Trusted source filtering

---

### ipdest

**Description**: Match destination IP address or network (IPv4 or IPv6)

**Syntax**: `ipdest <ip/prefix>`

**Arguments**:
- `<ip>`: Single IP address
- `<ip/prefix>`: CIDR network notation

**Examples**:
```
# Single destination
accept ipdest 192.168.1.1;

# Destination network
accept ipdest 10.0.0.0/24;

# Block specific destination
drop ipdest 0.0.0.0/0;  # Block internet (if used with managed IPs)

# IPv6 destination
accept ipdest 2001:db8::1/128;
```

**Use Cases**:
- Restricting access to specific servers
- Subnet-based routing
- Blocking external destinations

---

## ICMP Matches

### icmp

**Description**: Match ICMP type and code (IPv4 or IPv6)

**Syntax**: `icmp <type> <code>`

**Arguments**:
- `<type>`: ICMP type (0-255)
- `<code>`: ICMP code (0-255, or -1 for any)

**Examples**:
```
# Allow ping (echo request)
accept icmp 8 0;

# Allow all destination unreachable
accept icmp 3 -1;

# Allow time exceeded (traceroute)
accept icmp 11 -1;

# Allow all ICMP
accept icmp -1 -1;

# Block redirect messages
drop icmp 5 -1;
```

**Common ICMP Types** (IPv4):
| Type | Code | Description |
|------|------|-------------|
| 0 | 0 | Echo Reply (ping response) |
| 3 | - | Destination Unreachable |
| 5 | - | Redirect |
| 8 | 0 | Echo Request (ping) |
| 11 | - | Time Exceeded |
| 12 | - | Parameter Problem |

**ICMPv6 Types**:
| Type | Code | Description |
|------|------|-------------|
| 1 | - | Destination Unreachable |
| 2 | - | Packet Too Big |
| 3 | - | Time Exceeded |
| 128 | 0 | Echo Request |
| 129 | 0 | Echo Reply |

**Use Cases**:
- Allowing ping
- Blocking ICMP redirects
- Path MTU discovery
- Debugging network issues

---

## Characteristic Matches

### chr

**Description**: Match packet characteristics (bit flags)

**Syntax**: `chr <characteristic>`

**Arguments**:
- `<characteristic>`: Named characteristic or numeric bitmask

**Named Characteristics**:

**Direction**:
- `inbound` - Packet being filtered on receiving side

**Addressing**:
- `multicast` - Destination is multicast or broadcast MAC
- `broadcast` - Destination is broadcast MAC
- `ipauth` - Source IP is ZeroTier-assigned (anti-spoofing)

**TCP Flags**:
- `tcp_fin` - TCP FIN flag
- `tcp_syn` - TCP SYN flag
- `tcp_rst` - TCP RST flag
- `tcp_psh` - TCP PSH flag
- `tcp_ack` - TCP ACK flag
- `tcp_urg` - TCP URG flag
- `tcp_ece` - TCP ECE flag
- `tcp_cwr` - TCP CWR flag
- `tcp_ns` - TCP NS flag
- `tcp_rs2` - TCP reserved bit 2
- `tcp_rs1` - TCP reserved bit 1
- `tcp_rs0` - TCP reserved bit 0

**Examples**:
```
# Block new TCP connections
break chr tcp_syn and not chr tcp_ack;

# Allow only on receiving side
accept chr inbound;

# Block multicast
drop chr multicast;

# Prevent IP spoofing
drop not chr ipauth;

# Allow established TCP
accept chr tcp_ack;

# Block TCP reset attacks
drop chr tcp_rst;
```

**TCP Flag Combinations**:
```
# New connection (SYN without ACK)
chr tcp_syn and not chr tcp_ack

# Server response (SYN+ACK)
chr tcp_syn and chr tcp_ack

# Established (ACK without SYN)
chr tcp_ack and not chr tcp_syn

# Connection close (FIN)
chr tcp_fin

# Abnormal close (RST)
chr tcp_rst
```

**Bitmask Values** (for reference):
| Characteristic | Hex | Decimal |
|---------------|-----|---------|
| inbound | 0x8000 | 32768 |
| multicast | 0x4000 | 16384 |
| broadcast | 0x2000 | 8192 |
| ipauth | 0x0400 | 1024 |
| tcp_fin | 0x0001 | 1 |
| tcp_syn | 0x0004 | 4 |
| tcp_rst | 0x0008 | 8 |
| tcp_psh | 0x0010 | 16 |
| tcp_ack | 0x0002 | 2 |

**Use Cases**:
- TCP connection control
- Anti-spoofing
- Direction-based filtering
- Multicast management

---

## Tag Matches

Tags allow classification-based filtering. See [Tags](../03-advanced-features/tags.md) for details.

### tdiff

**Description**: Absolute difference between sender and receiver tag values

**Syntax**: `tdiff <tag-id> <max-value>`

**Arguments**:
- `<tag-id>`: Tag identifier
- `<max-value>`: Maximum allowed difference

**Examples**:
```
# Same department (difference = 0)
accept tdiff department 0;

# Adjacent floors (difference ≤ 1)
accept tdiff floor 1;

# Security clearance within 2 levels
accept tdiff clearance 2;
```

**Use Cases**:
- Department isolation
- Proximity-based access
- Security level matching

---

### tseq / treq

**Description**: Match sender or receiver tag value

**Syntax**: 
- `tseq <tag-id> <value>` - Sender's tag equals value
- `treq <tag-id> <value>` - Receiver's tag equals value

**Examples**:
```
# Only web servers can initiate
accept
  tseq server_type 1  # Sender is web server
  and dport 5432      # To database port
;

# Only databases can receive
accept
  treq server_type 2  # Receiver is database
  and dport 5432
;

# Combination
accept
  tseq server_type 1
  and treq server_type 2
  and dport 5432
;
```

**Use Cases**:
- Role-based access control
- Server type restrictions
- Asymmetric permissions

---

### tand / tor / txor

**Description**: Bitwise operations on tags

**Syntax**:
- `tand <tag-id> <value>` - Sender AND receiver equals value
- `tor <tag-id> <value>` - Sender OR receiver equals value
- `txor <tag-id> <value>` - Sender XOR receiver equals value

**Examples**:
```
# Either has permission bit set
accept tor permissions 1;

# Both have admin bit
accept tand permissions 1;

# Different environments (XOR)
drop txor environment 0;  # Drop if same environment
```

**Use Cases**:
- Permission flags
- Capability bits
- Environment isolation

---

### teq

**Description**: Both sender and receiver tags have the same value

**Syntax**: `teq <tag-id> <value>`

**Examples**:
```
# Both are in same environment
accept teq environment 1;

# Same security zone
accept teq zone 100;
```

**Use Cases**:
- Environment matching
- Zone isolation
- Same-group communication

---

## Other Matches

### framesize

**Description**: Match Ethernet frame size

**Syntax**: `framesize <size>` or `framesize <start-end>`

**Arguments**:
- `<size>`: Exact frame size in bytes
- `<start-end>`: Size range (inclusive)

**Examples**:
```
# Block jumbo frames
drop framesize 1501-9000;

# Allow only standard frames
accept framesize 64-1500;

# Specific size
accept framesize 1500;
```

**Use Cases**:
- MTU enforcement
- Blocking oversized packets
- Performance optimization

---

### random

**Description**: Match randomly with specified probability

**Syntax**: `random <probability>`

**Arguments**:
- `<probability>`: Float from 0.0 to 1.0

**Examples**:
```
# 10% sampling
tee 128 monitor01
  random 0.1
;

# 50% load balancing
redirect server01
  random 0.5
;
redirect server02;

# 1% of traffic
accept
  random 0.01
;
```

**Use Cases**:
- Traffic sampling
- Load balancing
- Statistical monitoring
- A/B testing

---

### iptos

**Description**: Match IP Type of Service field

**Syntax**: `iptos <mask> <start-end>`

**Arguments**:
- `<mask>`: Bitmask to AND with TOS field
- `<start-end>`: Acceptable value range after masking

**Examples**:
```
# Match DSCP value
accept iptos 0xFC 0x2E-0x2E;  # EF (Expedited Forwarding)

# Match precedence
accept iptos 0xE0 0xC0-0xE0;  # High precedence

# Low delay
accept iptos 0x10 0x10-0x10;
```

**Use Cases**:
- QoS marking
- Priority traffic
- DSCP-based routing

---

## ZeroTier Address Matches

### ztsrc / ztdest

**Description**: Match ZeroTier node addresses (layer 1)

**Syntax**:
- `ztsrc <address>` - Match sender's ZeroTier address
- `ztdest <address>` - Match receiver's ZeroTier address

**Arguments**:
- `<address>`: 10-character hex ZeroTier node ID

**Examples**:
```
# Allow from specific node
accept ztsrc abcdef1234;

# Block specific destination
drop ztdest 9876543210;

# Whitelist specific communication
accept
  ztsrc node_a
  and ztdest node_b
;
```

**Use Cases**:
- Node-specific rules
- Blocking compromised nodes
- Point-to-point restrictions

---

### macsrc / macdest

**Description**: Match MAC addresses (layer 2)

**Syntax**:
- `macsrc <mac>` - Match source MAC
- `macdest <mac>` - Match destination MAC

**Arguments**:
- `<mac>`: MAC address (XX:XX:XX:XX:XX:XX or XXXXXXXXXXXX)

**Examples**:
```
# Specific MAC
accept macsrc 00:11:22:33:44:55;

# Block MAC
drop macdest aa:bb:cc:dd:ee:ff;

# Bridged traffic
accept macdest ff:ff:ff:ff:ff:ff;  # Broadcast
```

**Use Cases**:
- MAC whitelisting
- Bridged network filtering
- Hardware-specific rules

---

## Combining Matches

### AND Logic (default)
```
accept
  ipprotocol tcp
  dport 80
  ipsrc 10.0.0.0/8
;
# All three must match
```

### OR Logic
```
accept
  dport 80 or dport 443 or dport 8080
;
# Any one must match
```

### NOT Logic
```
drop
  not ipprotocol tcp
  and not ipprotocol udp
;
# Must not be TCP AND must not be UDP
```

### Complex Logic
```
accept
  ipprotocol tcp
  and dport 80 or dport 443
  and ipsrc 10.0.0.0/8
;
# Evaluates as: (TCP AND (port 80 OR port 443) AND from 10.0.0.0/8)
```

## Next Steps

- Review [Actions](./actions.md) to understand what happens when matches succeed
- Study [Patterns](../04-patterns/) for common match combinations
- Explore [Tags](../03-advanced-features/tags.md) for classification-based matching

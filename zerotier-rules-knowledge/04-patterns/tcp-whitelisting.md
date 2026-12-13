# TCP Whitelisting Pattern

TCP whitelisting is one of the most common ZeroTier rule patterns. It allows specific TCP ports while blocking all other new TCP connections.

## The Problem

ZeroTier's rules engine is **stateless** - it doesn't track connection state. This means:

❌ **This doesn't work:**
```
accept dport 80;
drop;
```

**Problem**: This blocks TCP reply packets because the stateless engine doesn't know they're part of an "established" connection.

## The Solution

The standard TCP whitelisting pattern has three parts:

```
# 1. Explicitly allow desired ports
accept
  ipprotocol tcp
  and dport <port>
;

# 2. Block new connections (SYN without ACK)
break
  chr tcp_syn
  and not chr tcp_ack
;

# 3. Allow everything else (replies, established connections)
accept;
```

---

## How It Works

### TCP Handshake Reminder

```
Client          Server
  |               |
  |---SYN-------->|  (new connection, SYN=1, ACK=0)
  |               |
  |<--SYN+ACK-----|  (accept connection, SYN=1, ACK=1)
  |               |
  |---ACK-------->|  (established, SYN=0, ACK=1)
  |               |
  |<--data,ACK--->|  (established traffic, SYN=0, ACK=1)
```

### Pattern Breakdown

**Step 1: Whitelist Destination Ports**
```
accept
  ipprotocol tcp
  and dport 22
;
```
- Matches TCP packets going TO port 22
- Accepts the SYN packet (new connection)
- Accepts data packets TO port 22

**Step 2: Block Other New Connections**
```
break
  chr tcp_syn
  and not chr tcp_ack
;
```
- Matches TCP packets with SYN=1 and ACK=0
- This is ONLY the initial connection attempt
- Does NOT match:
  - SYN+ACK (server response)
  - ACK (established connection)
  - Data packets

**Step 3: Allow Replies and Established**
```
accept;
```
- Allows TCP reply packets (which have ACK=1)
- Allows established connection traffic
- Allows UDP, ICMP, and other protocols

---

## Complete Examples

### Example 1: Allow SSH and HTTP

```
# Allow SSH (port 22)
accept
  ipprotocol tcp
  and dport 22
;

# Allow HTTP (port 80)
accept
  ipprotocol tcp
  and dport 80
;

# Block new TCP connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies and other traffic
accept;
```

**What this allows**:
- ✅ New TCP connections to ports 22 and 80
- ✅ TCP replies from any port
- ✅ Established TCP connections
- ✅ UDP traffic (all)
- ✅ ICMP traffic (all)
- ❌ New TCP connections to other ports

### Example 2: Web Server (Multiple Ports)

```
# Allow HTTP, HTTPS, and alt-HTTP
accept
  ipprotocol tcp
  and dport 80 or dport 443 or dport 8080
;

# Block new connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

### Example 3: With ARP and ICMP Explicit

```
# Essential protocols
accept ethertype arp;
accept ipprotocol 1;  # ICMP

# Allow web traffic
accept
  ipprotocol tcp
  and dport 80 or dport 443
;

# Block new connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

### Example 4: Port Ranges

```
# Allow web ports
accept
  ipprotocol tcp
  and dport 80 or dport 443
;

# Allow custom app ports
accept
  ipprotocol tcp
  and dport 8000-8999
;

# Block new connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

---

## Advanced Patterns

### With Capability Override

Allow everyone to access web services, but only admins can SSH:

```
# Allow HTTP/HTTPS for everyone
accept
  ipprotocol tcp
  and dport 80 or dport 443
;

# Block new connections (capabilities can override)
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;

# Capability for SSH access
cap admin_ssh
  id 100
  accept
    ipprotocol tcp
    and dport 22
  ;
;
```

**Usage**:
- All devices: Can access HTTP/HTTPS
- Devices with `admin_ssh` capability: Can also SSH

### With Source Filtering

Allow connections only from specific subnets:

```
# Allow SSH from management network
accept
  ipprotocol tcp
  and dport 22
  and ipsrc 10.0.1.0/24
;

# Allow HTTP from anywhere
accept
  ipprotocol tcp
  and dport 80
;

# Block new connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

### With Tag-Based Access

Allow port access based on device role:

```
tag server_type
  id 1
  enum 0 web
  enum 1 database
  default 2
;

# Web servers can connect to databases
accept
  ipprotocol tcp
  and dport 5432
  and tseq server_type 0  # sender is web server
  and treq server_type 1  # receiver is database
;

# Block new connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

---

## Common Variations

### Bidirectional Port Allow

Allow connections TO and FROM a port:

```
accept
  ipprotocol tcp
  and dport 80 or sport 80
;

break
  chr tcp_syn
  and not chr tcp_ack
;

accept;
```

This is useful when both sides might initiate connections.

### Explicit Established Only

Only allow established connections (rare):

```
# Don't allow NEW connections at all
drop
  chr tcp_syn
  and not chr tcp_ack
;

# Allow established
accept
  chr tcp_ack
;
```

**Warning**: This prevents ANY new connections. Useful for "receive-only" nodes.

---

## Packet Flow Analysis

Let's trace HTTP traffic through the pattern:

### Client → Server (New Connection)

**Packet**: TCP SYN to port 80

```
Rule 1: accept dport 80
  ✓ Matches (destination is 80)
  → ACCEPT, stop evaluation
```

**Result**: ✅ Connection allowed

### Server → Client (SYN+ACK)

**Packet**: TCP SYN+ACK from port 80

```
Rule 1: accept dport 80
  ✗ Doesn't match (destination is ephemeral port, not 80)

Rule 2: break chr tcp_syn and not chr tcp_ack
  ✗ Doesn't match (has both SYN and ACK)

Rule 3: accept
  ✓ Matches (always)
  → ACCEPT
```

**Result**: ✅ Reply allowed

### Client → Server (Data)

**Packet**: TCP ACK with data to port 80

```
Rule 1: accept dport 80
  ✓ Matches
  → ACCEPT
```

**Result**: ✅ Data allowed

### Client → Server (New Connection to Port 22)

**Packet**: TCP SYN to port 22 (not whitelisted)

```
Rule 1: accept dport 80
  ✗ Doesn't match (destination is 22, not 80)

Rule 2: break chr tcp_syn and not chr tcp_ack
  ✓ Matches (SYN=1, ACK=0)
  → BREAK, check capabilities
```

If no capability allows port 22:
**Result**: ❌ Connection blocked

---

## Common Mistakes

### Mistake 1: Final Rule is break or drop

❌ **Wrong**:
```
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
break;  # ← Blocks ALL replies!
```

✅ **Correct**:
```
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;  # ← Allows replies
```

### Mistake 2: Using drop Instead of break

❌ **Wrong**:
```
accept dport 80;
drop chr tcp_syn and not chr tcp_ack;  # ← Can't override with capabilities
accept;
```

✅ **Correct**:
```
accept dport 80;
break chr tcp_syn and not chr tcp_ack;  # ← Capabilities can override
accept;
```

### Mistake 3: Forgetting to Match Protocol

❌ **Wrong**:
```
accept dport 80;  # Matches UDP port 80 too!
break chr tcp_syn and not chr tcp_ack;
accept;
```

✅ **Correct**:
```
accept
  ipprotocol tcp
  and dport 80;  # Only TCP
;
break chr tcp_syn and not chr tcp_ack;
accept;
```

### Mistake 4: Blocking All TCP

❌ **Wrong**:
```
accept dport 80;
drop ipprotocol tcp;  # ← Blocks replies!
accept;
```

✅ **Correct**:
```
accept dport 80;
break chr tcp_syn and not chr tcp_ack;  # Only block new connections
accept;
```

---

## Testing

### Test New Connection (Should Work)

```bash
# To allowed port (80)
curl http://target
# Should connect successfully
```

### Test New Connection (Should Fail)

```bash
# To blocked port (22, if not whitelisted)
ssh target
# Should timeout/refuse
```

### Test Established Connection

```bash
# Make connection to allowed port
nc target 80
# Type data - should work
# TCP ACK packets flow both ways
```

### Test with tcpdump

```bash
# On ZeroTier interface
sudo tcpdump -i <zt-interface> -nn 'tcp[tcpflags] & tcp-syn != 0'

# Should see:
# - SYN packets to whitelisted ports: pass
# - SYN packets to other ports: blocked
# - SYN+ACK packets: pass (not blocked by SYN,!ACK rule)
```

---

## Performance Notes

- **Minimal overhead**: Simple flag checking is very fast
- **No state memory**: Unlike stateful firewalls
- **Both sides evaluate**: Remember rules run on sender AND receiver
- **Order matters**: Put common ports first for faster matching

---

## Summary

**The TCP Whitelisting Pattern**:
1. ✅ Explicitly allow desired destination ports
2. 🛑 Block new TCP connections (SYN,!ACK)
3. ✅ Allow everything else (replies, established, other protocols)

**Key Points**:
- Use `break` (not `drop`) for the SYN,!ACK block
- Always end with `accept` to allow replies
- Remember: stateless means we can't track connections
- Both sender and receiver evaluate rules

**Common Uses**:
- Web servers (80, 443)
- SSH access (22)
- Database access (3306, 5432, etc.)
- Application servers (custom ports)

---

## Next Steps

- Review [UDP Restrictions](./udp-restrictions.md) for UDP patterns
- Study [Capabilities](../03-advanced-features/capabilities.md) for override mechanism
- Check [Common Mistakes](../07-validation/common-mistakes.md) for pitfalls

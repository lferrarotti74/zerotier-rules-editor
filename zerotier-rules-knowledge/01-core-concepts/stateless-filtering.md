# Stateless Filtering in ZeroTier

## What is Stateless Filtering?

**Stateless filtering** means the firewall does not track connection state. Each packet is evaluated independently without knowledge of previous packets.

### Stateful vs Stateless

| Feature | Stateful Firewall | ZeroTier (Stateless) |
|---------|------------------|---------------------|
| Connection tracking | Yes | No |
| Memory per connection | Required | Not required |
| Can detect "new" vs "established" | Automatic | Manual (via flags) |
| Can allow "related" traffic | Yes | No |
| Resource usage | Higher | Lower |
| Complexity | Higher | Lower |

## Why Stateless?

ZeroTier chose stateless filtering for several reasons:

### 1. Minimal Resource Usage
- No connection state tables to maintain
- Works on resource-constrained embedded devices
- Low memory footprint

### 2. Distributed Architecture
- Stateful filtering would require state synchronization
- Synchronization adds complexity and failure modes
- CAP theorem: Can't have consistency + availability + partition tolerance

### 3. Simplicity
- Easier to understand and debug
- Predictable behavior
- No state expiration timers or cleanup

## Implications for Rule Design

### Problem 1: TCP Reply Packets

In stateful firewalls:
```
# Stateful firewall (NOT ZeroTier)
allow new connections to port 80
# Automatically allows replies
```

In ZeroTier (stateless):
```
# ❌ This blocks replies!
accept dport 80;
drop;

# ✅ This works
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;  # Allows replies
```

### Problem 2: UDP "Conversations"

UDP has no connection concept, so stateless filtering affects it differently:

```
# DNS example: Query to server, response from server

# ❌ Only allows queries
accept
  dport 53
  and ipprotocol udp
;
drop;

# ✅ Allows both queries and responses
accept
  dport 53 or sport 53
  and ipprotocol udp
;
```

### Problem 3: ICMP Error Messages

ICMP errors relate to other traffic, but stateless filtering can't track this:

```
# Solution: Allow all ICMP (common approach)
accept ipprotocol 1;

# Or allow specific ICMP types
accept icmp 3 -1;   # Destination unreachable
accept icmp 11 -1;  # Time exceeded
```

## Working With Stateless Rules

### Pattern 1: TCP Whitelisting

The standard pattern for allowing specific TCP ports:

```
# 1. Explicitly allow desired destination ports
accept
  ipprotocol tcp
  and dport 22
;

accept
  ipprotocol tcp
  and dport 80 or dport 443
;

# 2. Block NEW connections (SYN without ACK)
break
  chr tcp_syn
  and not chr tcp_ack
;

# 3. Allow everything else (replies, established connections)
accept;
```

**Why this works**:
- SYN (without ACK) = new connection attempt
- SYN+ACK = server response to new connection
- ACK (without SYN) = established connection traffic
- By blocking only SYN,!ACK, we allow all other TCP traffic

### Pattern 2: Bidirectional UDP

```
# Allow DNS queries and responses
accept
  ipprotocol udp
  and dport 53 or sport 53
;

# Allow NTP
accept
  ipprotocol udp
  and dport 123 or sport 123
;
```

### Pattern 3: Symmetric Rules

Some protocols need identical rules on both ends:

```
# VoIP (SIP + RTP) - both sides need similar rules
accept
  ipprotocol udp
  and dport 5060 or sport 5060  # SIP
;

accept
  ipprotocol udp
  and dport 10000-20000 or sport 10000-20000  # RTP
;
```

## TCP Flag Combinations

Understanding TCP flags is crucial for stateless filtering:

| Flags | Meaning | Allow/Block |
|-------|---------|-------------|
| SYN | New connection attempt | Block if unwanted |
| SYN+ACK | Server accepting connection | Usually allow |
| ACK | Established connection | Usually allow |
| FIN | Connection closing | Usually allow |
| RST | Connection reset | Usually allow |
| PSH | Data push | Usually allow |

### Common Patterns

```
# Block new connections only
break chr tcp_syn and not chr tcp_ack;

# Block connection attempts AND responses (rare)
break chr tcp_syn;

# Allow only established (rare - blocks handshake)
accept chr tcp_ack;

# Block connection teardown (very rare)
break chr tcp_fin;
```

## Advantages of Stateless

Despite the complexity, stateless filtering has benefits:

### 1. Transparency
```
# You can see exactly what's allowed
accept dport 80;
# No hidden "allow related" or "allow established"
```

### 2. Predictability
```
# No surprises from state timeout
# Packet always evaluated the same way
```

### 3. Debugging
```
# Easy to test: Does this packet match?
# No need to consider connection history
```

### 4. Performance
```
# No hash table lookups
# No state memory allocation
# Constant-time evaluation
```

## Common Mistakes

### Mistake 1: Forgetting Reply Path

```
# ❌ Blocks replies
accept dport 80;
drop;

# ✅ Allows replies
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;
```

### Mistake 2: Only Checking One Direction

```
# ❌ UDP query works, response blocked
accept dport 53;
drop ipprotocol udp;

# ✅ Both directions
accept dport 53 or sport 53;
```

### Mistake 3: Blocking All ICMP

```
# ❌ Breaks path MTU discovery
drop ipprotocol 1;

# ✅ Allow at least some ICMP
accept ipprotocol 1;
# Or specific types:
accept icmp 3 -1;  # Destination unreachable
```

## Stateless Workarounds

### Workaround 1: Use Tags for "State"

```
tag connection_initiator
  id 1
  default 0
;

# Clients: connection_initiator = 1
# Servers: connection_initiator = 0

# Allow clients to initiate, servers to respond
accept
  tseq connection_initiator 1
  and treq connection_initiator 0
;
```

### Workaround 2: Asymmetric Rules

```
# On client side
accept
  chr inbound
  and sport 443  # Replies from server
;

# On server side
accept
  chr inbound
  and dport 443  # New connections from clients
;
```

### Workaround 3: Capability-Based "Sessions"

```
# Base: block all new connections
break chr tcp_syn and not chr tcp_ack;
accept;

# Capability: allows specific connections
cap web_client
  id 10
  accept
    ipprotocol tcp
    and dport 80 or dport 443
  ;
;

# This simulates "client-initiated only" without state
```

## Testing Stateless Rules

### Test 1: Bidirectional Flow

```bash
# From A to B on port 80
curl http://B

# If this works but reply doesn't arrive:
# Check that B's rules allow sport 80

# If nothing works:
# Check both A's egress and B's ingress rules
```

### Test 2: SYN Flag Matching

```bash
# Send raw SYN packet
hping3 -S -p 80 <target>

# Should be blocked by:
# break chr tcp_syn and not chr tcp_ack;
```

### Test 3: Established Connection

```bash
# Make connection, then check ongoing traffic
nc <target> 80

# Type data - should work even with SYN,!ACK block
# Because ACK flag is set on established traffic
```

## Best Practices

1. **Always allow reply path**: Use final `accept` after TCP blocking
2. **Bidirectional UDP**: Always include `sport` or `dport` in UDP rules
3. **Allow essential ICMP**: Don't block all ICMP
4. **Test from both sides**: Remember distributed enforcement
5. **Document intent**: Comment why you're allowing specific traffic

## Next Steps

- Learn [TCP Whitelisting Pattern](../04-patterns/tcp-whitelisting.md)
- Review [UDP Restriction Pattern](../04-patterns/udp-restrictions.md)
- Study [Common Mistakes](../07-validation/common-mistakes.md)

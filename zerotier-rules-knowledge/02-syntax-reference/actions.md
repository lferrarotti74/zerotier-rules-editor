# Actions Reference

Actions determine what happens when a rule's match conditions evaluate to true. Each rule must end with exactly one action.

## Action Types

### Terminal Actions
- **accept**: Accept packet and stop all evaluation
- **drop**: Drop packet and stop all evaluation

### Semi-Terminal Actions
- **break**: Stop base rules, continue with capabilities

### Non-Terminal Actions
- **tee**: Copy packet to another node, continue evaluation
- **redirect**: Forward packet to another node, continue evaluation

---

## accept

### Description
Accept the packet and terminate all rule evaluation immediately. The packet is forwarded to its destination.

### Syntax
```
accept;
```

Or with match conditions:
```
accept
  [match conditions]
;
```

### Behavior
1. If match conditions are true (or no conditions exist)
2. Packet is accepted
3. All rule evaluation stops (including capability rules)
4. Packet is forwarded

### Examples

**Example 1: Unconditional Accept**
```
# Accept everything (dangerous!)
accept;
```

**Example 2: Accept Specific Traffic**
```
# Accept HTTP traffic
accept
  ipprotocol tcp
  and dport 80
;
```

**Example 3: Accept Multiple Ports**
```
# Accept web traffic
accept
  ipprotocol tcp
  and dport 80 or dport 443
;
```

### Use Cases
- Explicitly allowing specific traffic
- Whitelisting protocols or ports
- Final rule to allow remaining traffic

### Common Mistakes

❌ **Accepting too broadly early in ruleset**
```
accept ipprotocol tcp;  # Allows ALL TCP
accept dport 80;         # Never reached!
```

✅ **Correct ordering**
```
accept dport 80;         # Specific first
accept ipprotocol tcp;   # General later (if needed)
```

---

## drop

### Description
Drop the packet and terminate all rule evaluation. Cannot be overridden by capabilities.

### Syntax
```
drop;
```

Or with match conditions:
```
drop
  [match conditions]
;
```

### Behavior
1. If match conditions are true (or no conditions exist)
2. Packet is dropped silently
3. All rule evaluation stops
4. Capabilities CANNOT override this

### Examples

**Example 1: Block Non-IP Traffic**
```
# Only allow IPv4 and ARP
drop
  not ethertype ipv4
  and not ethertype arp
;
```

**Example 2: Block IP Spoofing**
```
# Drop packets from non-ZeroTier IPs
drop
  not chr ipauth
;
```

**Example 3: Geo-blocking (with tags)**
```
# Block traffic from specific regions
drop
  tseq region 100  # Region code 100
;
```

### Use Cases
- Enforcing mandatory security policies
- Blocking specific protocols/ethertypes
- Preventing IP spoofing
- Hard security boundaries

### Warning
Use `drop` sparingly. It cannot be overridden by capabilities, limiting flexibility.

### When to Use drop vs break

| Situation | Use |
|-----------|-----|
| Must never allow | `drop` |
| Default deny, but allow exceptions | `break` |
| Security-critical block | `drop` |
| Policy that might need override | `break` |

---

## break

### Description
Stop base rule evaluation but continue evaluating capabilities. Allows capabilities to override the block.

### Syntax
```
break;
```

Or with match conditions:
```
break
  [match conditions]
;
```

### Behavior
1. If match conditions are true (or no conditions exist)
2. Stop evaluating base rules
3. Begin evaluating sender's capabilities
4. If no capability accepts, packet is dropped

### Examples

**Example 1: Block New TCP Connections**
```
# Block new connections, but capabilities can override
break
  chr tcp_syn
  and not chr tcp_ack
;
```

**Example 2: Default Deny**
```
# Allow specific traffic above, then default deny
accept ethertype arp;
accept ipprotocol 1;  # ICMP
break;  # Block everything else unless capability allows
```

**Example 3: Department Isolation**
```
# Block cross-department traffic (overridable)
break
  not tdiff department 0
;
```

### Use Cases
- Default deny with capability exceptions
- TCP whitelisting pattern
- Soft security boundaries
- Flexible policy enforcement

### Difference from drop

```
# With break
break chr tcp_syn and not chr tcp_ack;
# + Capability can allow specific ports

# With drop
drop chr tcp_syn and not chr tcp_ack;
# + Capability CANNOT override
```

---

## tee

### Description
Send a copy of the packet to another ZeroTier node for monitoring/analysis. Evaluation continues.

### Syntax
```
tee <length> <zerotier-address>;
```

Or with match conditions:
```
tee <length> <zerotier-address>
  [match conditions]
;
```

### Parameters
- **length**: Number of bytes to copy
  - Use `-1` to copy entire packet
  - Use specific number (e.g., `128`) to copy headers only
- **zerotier-address**: 10-character hex ZeroTier node ID

### Behavior
1. If match conditions are true (or no conditions exist)
2. Copy first N bytes of packet
3. Send copy to specified ZeroTier node
4. Continue rule evaluation
5. Original packet continues to destination

### Examples

**Example 1: Monitor All Traffic**
```
# Send all packets to monitoring node
tee -1 deadbeef01;
```

**Example 2: Monitor TCP Handshakes**
```
# Monitor connection establishment
tee 128 deadbeef01
  chr tcp_syn
;
```

**Example 3: Sample 10% of Traffic**
```
# Statistical sampling
tee 128 deadbeef01
  random 0.1
;
```

**Example 4: Monitor Specific Ports**
```
# Monitor web traffic
tee -1 deadbeef01
  ipprotocol tcp
  and dport 80 or dport 443
;
```

### Use Cases
- Security monitoring
- Traffic analysis
- Debugging
- Compliance logging
- Statistical sampling

### Important Notes

1. **Non-terminal**: Rule evaluation continues
2. **Best effort**: If bandwidth is insufficient, copies may be dropped
3. **Both sides**: Remember both sender and receiver can tee
4. **Privacy**: Copied packets include full content

### Performance Impact

- **Minimal** if copying headers only (e.g., 128 bytes)
- **Moderate** if copying full packets
- **High** if monitoring high-volume traffic

---

## redirect

### Description
Transparently forward the packet to another ZeroTier node. The packet's headers remain unchanged.

### Syntax
```
redirect <zerotier-address>;
```

Or with match conditions:
```
redirect <zerotier-address>
  [match conditions]
;
```

### Parameters
- **zerotier-address**: 10-character hex ZeroTier node ID

### Behavior
1. If match conditions are true (or no conditions exist)
2. Forward packet to specified node
3. Packet retains original MAC addresses
4. Continue rule evaluation (on receiving node)
5. Receiving node can forward to final destination

### Examples

**Example 1: Inline IDS**
```
# Route all HTTP through security scanner
redirect deadbeef01
  ipprotocol tcp
  and dport 80
;
```

**Example 2: Traffic Shaping Gateway**
```
# Route specific traffic through QoS node
redirect deadbeef02
  ipsrc 10.0.1.0/24
;
```

**Example 3: Protocol Inspector**
```
# Inspect specific protocol
redirect deadbeef03
  dport 1234
;
```

### Use Cases
- Inline security scanning
- Deep packet inspection
- Protocol analysis
- Traffic shaping
- Transparent proxying

### How It Works

```
Client -> [redirect rule] -> Inspector Node -> Destination
   |                              |
   |------ Original packet -------|
          (MAC addrs unchanged)
```

The inspector node:
1. Receives packet with original addresses
2. Can inspect/modify/log
3. Re-sends to destination
4. Transparent to client and server

### Important Notes

1. **Non-terminal**: Rule evaluation continues on receiving node
2. **Transparent**: Layer 2 forwarding (MAC addresses preserved)
3. **Performance**: Adds latency (extra hop)
4. **Single hop**: Cannot chain multiple redirects easily

### Redirect vs Tee

| Feature | tee | redirect |
|---------|-----|----------|
| Original packet | Continues to destination | Sent to redirect target |
| Copy sent | Yes | No (packet diverted) |
| Termination | Non-terminal | Non-terminal |
| Use case | Monitoring | Inline processing |
| Packet modification | Not possible | Possible (by target) |

---

## Action Precedence

When multiple rules match, the first action encountered wins:

```
# Rule 1
accept dport 80;

# Rule 2 - never reached if packet is to port 80
drop ipprotocol tcp;
```

## Combining Actions

You can have multiple non-terminal actions:

```
# Monitor and redirect
tee -1 monitor01;
redirect scanner01
  dport 80
;
accept;
```

This will:
1. Send copy to monitor01
2. Redirect to scanner01
3. If scanner01 forwards it, accept

## Best Practices

### 1. Order Actions by Specificity

```
# ✅ Good
accept dport 22;           # Specific
accept dport 80;           # Specific
break chr tcp_syn and not chr tcp_ack;  # General block
accept;                    # Default allow

# ❌ Bad
accept;                    # Allows everything, others unreachable
accept dport 22;           # Never reached
```

### 2. Use break for Flexibility

```
# ✅ Good - capabilities can override
break chr tcp_syn and not chr tcp_ack;

# ❌ Too restrictive - no override possible
drop chr tcp_syn and not chr tcp_ack;
```

### 3. Always End With accept or break

```
# ✅ Good - allows reply traffic
break chr tcp_syn and not chr tcp_ack;
accept;

# ❌ Bad - blocks everything
break chr tcp_syn and not chr tcp_ack;
break;
```

### 4. tee Early, Redirect Carefully

```
# ✅ Good - monitor before deciding
tee -1 monitor01;
accept dport 80;

# ⚠️  Careful - redirect changes flow
redirect scanner01;
accept dport 80;  # This applies to scanner01's forwarding
```

## Testing Actions

### Test accept
```bash
# Should work if rule accepts
curl http://target:80
```

### Test drop
```bash
# Should timeout/fail if dropped
curl http://target:80
# No response, connection timeout
```

### Test break
```bash
# Without capability: blocked
# With capability: allowed
```

### Test tee
```bash
# On monitoring node, check for received packets
zerotier-cli listpeers
# Should see traffic from tee source
```

### Test redirect
```bash
# Packet should arrive at redirect target
# Check redirect node's interface
tcpdump -i <zt-interface>
```

## Next Steps

- Review [Match Conditions](./matches.md) for filtering
- Study [TCP Whitelisting](../04-patterns/tcp-whitelisting.md) for break usage
- Explore [Capabilities](../03-advanced-features/capabilities.md) for break overrides

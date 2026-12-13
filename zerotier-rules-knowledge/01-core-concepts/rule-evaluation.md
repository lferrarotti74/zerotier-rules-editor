# Rule Evaluation in ZeroTier

## Overview

ZeroTier's rules engine processes network traffic using an ordered list of rules. Each packet is evaluated against rules sequentially until a **terminal action** is taken.

## Key Characteristics

### 1. Stateless Filtering
- **No connection tracking**: Unlike traditional firewalls, ZeroTier does not track connection state
- **Implications**: Cannot distinguish "new" vs "established" connections automatically
- **Solution**: Use SYN/ACK flag matching for TCP connection control

### 2. Distributed Enforcement
- Rules enforced by **both sender and receiver**
- Both sides must evaluate and accept traffic
- Compromising one side is not enough to bypass rules

### 3. Sequential Evaluation
- Rules evaluated **top to bottom**
- First matching action wins
- Order matters significantly

## Rule Structure

Each rule consists of:
```
action
  [match condition]
  [and/or match condition]
  [...more matches...]
;
```

## Evaluation Algorithm

```
FOR each packet:
  FOR each rule in base ruleset:
    IF all match conditions evaluate to TRUE:
      IF action is terminal (ACCEPT/DROP):
        EXECUTE action
        STOP all evaluation
        EXIT
      ELSE IF action is BREAK:
        EXECUTE action
        GOTO capability evaluation
      ELSE:
        EXECUTE action (TEE/REDIRECT)
        CONTINUE to next rule
    ELSE:
      CONTINUE to next rule
  
  IF reached end of base rules:
    IF packet was not accepted:
      GOTO capability evaluation

capability evaluation:
  FOR each capability held by sender:
    FOR each rule in capability:
      [same evaluation as base rules]
  
  IF no capability accepted packet:
    DROP packet
```

## Match Combination Logic

### Default Behavior (AND)
When no operator is specified, matches are combined with AND:

```
accept
  ipprotocol tcp    # Must match
  dport 80          # AND must match
;
```

### OR Operator
Use `or` keyword to create alternative matches:

```
accept
  dport 80 or dport 443  # Match port 80 OR port 443
;
```

### NOT Operator
Use `not` keyword to negate a match:

```
drop
  not ethertype ipv4  # Drop if NOT IPv4
;
```

### Complex Combinations

Matches are evaluated **left to right**:

```
# (a AND b) OR c
accept
  condition_a
  and condition_b
  or condition_c
;

# a AND (b OR c) requires different structure
accept
  condition_a
  and condition_b
;
accept
  condition_a
  and condition_c
;
```

**Note**: The rule language doesn't support parentheses for grouping. Complex logic requires multiple rules.

## Action Types

### Terminal Actions

**ACCEPT**
- Packet is accepted
- All evaluation stops immediately
- Packet is forwarded

**DROP**
- Packet is dropped
- All evaluation stops immediately
- Cannot be overridden by capabilities

### Semi-Terminal Actions

**BREAK**
- Stops base rule evaluation
- Continues to capability evaluation
- Capabilities can override the break

### Non-Terminal Actions

**TEE**
- Copies packet to another node
- Evaluation continues

**REDIRECT**
- Forwards packet to another node
- Evaluation continues

## Examples

### Example 1: Simple Accept

```
accept
  ipprotocol tcp
  and dport 80
;
```

**Flow**:
1. Packet arrives
2. Check: Is it TCP? → Yes
3. Check: Is destination port 80? → Yes
4. Execute: ACCEPT
5. Stop evaluation

### Example 2: Drop with Multiple Conditions

```
drop
  not ethertype ipv4
  and not ethertype arp
;
```

**Flow**:
1. Packet arrives (assume it's IPv6)
2. Check: NOT IPv4? → Yes (it's IPv6)
3. Check: AND NOT ARP? → Yes
4. Execute: DROP
5. Stop evaluation

### Example 3: Break with Capability Override

**Base rules**:
```
break
  chr tcp_syn
  and not chr tcp_ack
;
accept;
```

**Capability**:
```
cap admin_ssh
  id 100
  accept
    ipprotocol tcp
    and dport 22
  ;
;
```

**Flow for packet: TCP SYN to port 22 from device WITH capability**:
1. Base rule 1: Matches (TCP SYN,!ACK)
2. Execute: BREAK
3. Goto capability evaluation
4. Capability rule: Matches (TCP, dport 22)
5. Execute: ACCEPT
6. Packet forwarded

**Flow for packet: TCP SYN to port 22 from device WITHOUT capability**:
1. Base rule 1: Matches (TCP SYN,!ACK)
2. Execute: BREAK
3. No capabilities to evaluate
4. Packet dropped (default)

## Rule Evaluation Best Practices

### 1. Order Specific Before General

```
# ✅ Good
accept dport 22;
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;

# ❌ Bad - specific rules never reached
accept ipprotocol tcp;
accept dport 22;  # Never evaluated!
```

### 2. Always Consider Reply Traffic

```
# ✅ Good - allows replies
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;  # Allows TCP replies

# ❌ Bad - blocks replies
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
break;  # Blocks everything including replies!
```

### 3. Use BREAK for Capability Override

```
# ✅ Good - capabilities can override
break chr tcp_syn and not chr tcp_ack;

# ❌ Bad - capabilities CANNOT override
drop chr tcp_syn and not chr tcp_ack;
```

### 4. Explicit is Better Than Implicit

```
# ✅ Good - clear intent
accept ethertype arp;
accept ipprotocol 1;  # ICMP
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;

# ❌ Bad - unclear what's allowed
accept;  # Allows everything, hard to audit
```

## Common Gotchas

### Gotcha 1: Order Matters for OR

```
# These are DIFFERENT:
accept condition_a and condition_b or condition_c;
# Evaluates as: (a AND b) OR c

accept condition_b or condition_c and condition_a;
# Evaluates as: (b OR c) AND a
```

### Gotcha 2: Stateless Means No Connection Memory

```
# This doesn't work as expected:
accept
  ipprotocol tcp
  and dport 80
;
drop;

# Problem: Blocks reply packets!
# Solution: Allow established connections (all non-SYN,!ACK)
```

### Gotcha 3: Both Sides Evaluate

```
# Sender's rules:
accept dport 80;

# Receiver's rules:
drop;  # Blocks everything!

# Result: Packet is dropped even though sender accepts
```

## Performance Considerations

- **Rule count**: Keep base rules under 100 for best performance
- **Match complexity**: Simple matches (ports, protocols) are fastest
- **Capabilities**: Minimal overhead, only evaluated when needed
- **Tags**: Efficient even with many tag-based rules

## Debugging Tips

1. **Test incrementally**: Add rules one at a time
2. **Use tee for monitoring**: Copy packets to see what's being evaluated
3. **Check both sides**: Remember both sender and receiver evaluate
4. **Verify capability assignment**: Ensure capabilities are actually assigned to devices
5. **Use zerotier-cli dump**: Shows detailed rule evaluation

## Next Steps

- Review [Actions Reference](../02-syntax-reference/actions.md) for detailed action behavior
- Study [Match Conditions](../02-syntax-reference/matches.md) for all available matches
- Explore [TCP Whitelisting Pattern](../04-patterns/tcp-whitelisting.md) for practical examples

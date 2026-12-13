# Common Mistakes in ZeroTier Rules

This document catalogs common mistakes made when writing ZeroTier rules, how to detect them, and how to fix them.

---

## 1. Missing Final Accept

### Problem

Ending ruleset with `break` or `drop` blocks all traffic including replies.

### Detection

```python
def check_final_accept(rules):
    if not rules:
        return {"warning": "Empty ruleset"}
    
    last_rule = rules[-1]
    if last_rule.action in ['break', 'drop'] and not last_rule.matches:
        return {
            "error": "Last rule blocks all traffic",
            "line": len(rules),
            "severity": "high"
        }
    return None
```

### Examples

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

### Fix

Change final `break` or `drop` to `accept`.

### Impact

- **Severity**: HIGH
- **Effect**: Breaks all TCP reply traffic, UDP, ICMP
- **Symptoms**: Connections timeout, no replies received

---

## 2. Overly Broad Capability Rules

### Problem

Capability contains unconditional accept or broad match that makes subsequent rules unreachable.

### Detection

```python
def check_capability_rules(capability):
    for i, rule in enumerate(capability.rules):
        if rule.action == 'accept' and not rule.matches:
            return {
                "error": "Unconditional accept in capability",
                "capability": capability.name,
                "line": i,
                "severity": "medium"
            }
        
        if rule.action == 'accept' and len(rule.matches) == 1:
            match = rule.matches[0]
            if match.type == 'ipprotocol' and not match.is_negated:
                return {
                    "warning": "Capability allows all traffic of protocol",
                    "capability": capability.name,
                    "protocol": match.value,
                    "severity": "medium"
                }
    return None
```

### Examples

❌ **Wrong**:
```
cap admin
  id 1
  accept ipprotocol tcp;  # ← Allows ALL TCP!
  accept dport 22;         # ← Never reached
;
```

✅ **Correct**:
```
cap admin
  id 1
  accept
    ipprotocol tcp
    and dport 22
  ;
;
```

### Fix

Combine matches to be specific, don't use unconditional accepts.

### Impact

- **Severity**: MEDIUM
- **Effect**: Capability grants more access than intended
- **Symptoms**: Security boundary violated

---

## 3. Missing Bidirectional UDP Rules

### Problem

UDP rule only allows one direction (query or response, not both).

### Detection

```python
def check_udp_bidirectional(rules):
    udp_ports = {}
    
    for rule in rules:
        if rule.has_match('ipprotocol', 17):  # UDP
            dport = rule.get_match('dport')
            sport = rule.get_match('sport')
            
            if dport and not sport:
                udp_ports[dport.value] = 'dport_only'
            elif sport and not dport:
                udp_ports[sport.value] = 'sport_only'
            elif dport and sport:
                udp_ports[dport.value] = 'bidirectional'
    
    warnings = []
    for port, direction in udp_ports.items():
        if direction != 'bidirectional':
            warnings.append({
                "warning": f"UDP port {port} only allows {direction}",
                "severity": "medium",
                "fix": f"Add 'or sport {port}' or 'or dport {port}'"
            })
    
    return warnings
```

### Examples

❌ **Wrong**:
```
accept
  ipprotocol udp
  and dport 53;  # ← Only allows queries TO DNS servers
```

✅ **Correct**:
```
accept
  ipprotocol udp
  and dport 53 or sport 53;  # ← Allows both queries and responses
```

### Fix

Add both `dport` and `sport` for common UDP services:
- DNS (53)
- NTP (123)
- DHCP (67, 68)
- SNMP (161, 162)

### Impact

- **Severity**: MEDIUM
- **Effect**: One direction of UDP traffic blocked
- **Symptoms**: Queries work but responses fail (or vice versa)

---

## 4. Unreachable Rules

### Problem

Rules after unconditional terminal action are never evaluated.

### Detection

```python
def check_unreachable_rules(rules):
    unreachable = []
    
    for i, rule in enumerate(rules):
        # Unconditional terminal action
        if rule.action in ['accept', 'drop'] and not rule.matches:
            # Check if there are more rules
            if i < len(rules) - 1:
                unreachable.append({
                    "error": f"Rules after line {i+1} are unreachable",
                    "action": rule.action,
                    "severity": "medium"
                })
                break
    
    return unreachable
```

### Examples

❌ **Wrong**:
```
accept ipprotocol tcp;  # ← Allows ALL TCP
accept dport 80;         # ← Never reached!
break chr tcp_syn and not chr tcp_ack;  # ← Never reached!
accept;
```

✅ **Correct**:
```
accept dport 80;         # Specific first
accept ipprotocol tcp;   # General later (or remove)
break chr tcp_syn and not chr tcp_ack;
accept;
```

### Fix

Reorder rules: specific before general, or remove the general rule.

### Impact

- **Severity**: MEDIUM
- **Effect**: Intended rules not enforced
- **Symptoms**: Too much traffic allowed

---

## 5. Wrong IP Protocol for Ports

### Problem

Using TCP protocol with UDP-only services or vice versa.

### Detection

```python
WELL_KNOWN_PORTS = {
    53: ['tcp', 'udp'],  # DNS uses both
    80: ['tcp'],         # HTTP is TCP only
    443: ['tcp'],        # HTTPS is TCP only
    123: ['udp'],        # NTP is UDP only
    161: ['udp'],        # SNMP is UDP only
    22: ['tcp'],         # SSH is TCP only
}

def check_protocol_port_mismatch(rule):
    protocol = rule.get_match('ipprotocol')
    port = rule.get_match('dport') or rule.get_match('sport')
    
    if protocol and port:
        port_num = port.value
        protocol_num = protocol.value
        
        if port_num in WELL_KNOWN_PORTS:
            expected = WELL_KNOWN_PORTS[port_num]
            actual = {6: 'tcp', 17: 'udp'}.get(protocol_num)
            
            if actual and actual not in expected:
                return {
                    "warning": f"Port {port_num} typically uses {expected}, not {actual}",
                    "severity": "low",
                    "suggestion": f"Consider using ipprotocol {expected[0]}"
                }
    
    return None
```

### Examples

❌ **Wrong**:
```
accept
  ipprotocol tcp
  and dport 53;  # ← DNS is usually UDP (though can be TCP)
```

⚠️ **Warning** (not always wrong):
```
accept
  ipprotocol udp
  and dport 53;  # ← Better, but DNS can also use TCP for large responses
```

✅ **Best**:
```
# Allow both TCP and UDP for DNS
accept
  dport 53 or sport 53;  # Matches both protocols
```

### Fix

Research the protocol used by the service, or allow both TCP and UDP.

### Impact

- **Severity**: LOW to MEDIUM
- **Effect**: Service doesn't work
- **Symptoms**: Connection refused or timeout

---

## 6. Legacy Syntax Usage

### Problem

Using deprecated syntax that doesn't work in newer versions.

### Detection

```python
DEPRECATED_SYNTAX = {
    'icmp4': 'ipprotocol 1',
    'icmp6': 'ipprotocol 58',
}

def check_deprecated(rule_text):
    warnings = []
    for old, new in DEPRECATED_SYNTAX.items():
        if old in rule_text:
            warnings.append({
                "warning": f"'{old}' is deprecated",
                "fix": f"Use '{new}' instead",
                "severity": "medium"
            })
    return warnings
```

### Examples

❌ **Wrong** (deprecated):
```
accept ipprotocol icmp4;  # Old syntax
```

✅ **Correct** (current):
```
accept ipprotocol 1;  # Modern syntax
```

### Fix

Replace deprecated syntax:
- `icmp4` → `ipprotocol 1`
- `icmp6` → `ipprotocol 58`

### Impact

- **Severity**: MEDIUM
- **Effect**: Parse error in newer versions
- **Symptoms**: Rules don't load

---

## 7. Using drop Instead of break

### Problem

Using `drop` when `break` would be more flexible.

### Detection

```python
def check_drop_usage(rules):
    warnings = []
    
    for i, rule in enumerate(rules):
        if rule.action == 'drop':
            # Check if this might benefit from capabilities
            if rule.has_tcp_match():
                warnings.append({
                    "warning": f"Line {i+1}: Using 'drop' prevents capability override",
                    "suggestion": "Consider 'break' if you might need exceptions",
                    "severity": "low"
                })
    
    return warnings
```

### Examples

❌ **Inflexible**:
```
accept dport 80;
drop chr tcp_syn and not chr tcp_ack;  # ← Can't override with capabilities
accept;
```

✅ **Flexible**:
```
accept dport 80;
break chr tcp_syn and not chr tcp_ack;  # ← Capabilities can override
accept;

cap admin_ssh
  id 100
  accept dport 22;  # ← Can now allow SSH for admins
;
```

### When drop is Appropriate

Use `drop` for security-critical blocks:
```
# Prevent IP spoofing (should NEVER be overridden)
drop not chr ipauth;

# Block malicious ethertypes (should NEVER be overridden)
drop ethertype 0x1234;  # Known attack vector
```

### Fix

Change `drop` to `break` unless security-critical.

### Impact

- **Severity**: LOW
- **Effect**: Reduced flexibility, can't use capabilities
- **Symptoms**: Can't grant exceptions without editing base rules

---

## 8. Incorrect Semicolon Placement

### Problem

Semicolons in wrong places or missing.

### Detection

```python
def check_semicolons(rule_text):
    errors = []
    
    # Check for semicolons mid-rule
    lines = rule_text.split('\n')
    for i, line in enumerate(lines):
        line = line.split('#')[0].strip()  # Remove comments
        
        # Semicolon not at end
        if ';' in line and not line.endswith(';'):
            errors.append({
                "error": f"Line {i+1}: Semicolon must be at end of rule",
                "severity": "high"
            })
        
        # Multiple semicolons
        if line.count(';') > 1:
            errors.append({
                "error": f"Line {i+1}: Multiple semicolons not allowed",
                "severity": "high"
            })
    
    return errors
```

### Examples

❌ **Wrong**:
```
accept dport 80; dport 443;  # ← Multiple rules on one line
```

❌ **Wrong**:
```
accept
  ipprotocol tcp;  # ← Semicolon mid-rule
  and dport 80;
```

✅ **Correct**:
```
accept
  ipprotocol tcp
  and dport 80
;  # ← Semicolon at end of complete rule
```

### Fix

- One semicolon per rule
- Only at the end of the complete rule block
- Not after individual matches

### Impact

- **Severity**: HIGH
- **Effect**: Syntax error, rules don't parse
- **Symptoms**: Parse error message

---

## 9. Tag Without Default Value

### Problem

Tag defined without default value can cause unexpected behavior.

### Detection

```python
def check_tag_defaults(tags):
    warnings = []
    
    for tag in tags:
        if tag.default is None:
            warnings.append({
                "warning": f"Tag '{tag.name}' has no default value",
                "suggestion": "Add 'default 0' to tag definition",
                "severity": "low"
            })
    
    return warnings
```

### Examples

❌ **Confusing**:
```
tag department
  id 1000
  enum 100 sales
  enum 200 engineering
  # No default!
;
```

✅ **Clear**:
```
tag department
  id 1000
  enum 100 sales
  enum 200 engineering
  default 0  # ← Devices without assignment get 0
;
```

### Fix

Add `default` value to all tag definitions.

### Impact

- **Severity**: LOW
- **Effect**: Unclear behavior for unassigned devices
- **Symptoms**: Tag matches behave unexpectedly

---

## 10. Missing Essential Traffic

### Problem

Blocking ARP or ICMP breaks network functionality.

### Detection

```python
def check_essential_protocols(rules):
    has_arp = False
    has_icmp = False
    
    for rule in rules:
        if rule.action == 'accept':
            if rule.has_match('ethertype', 2054):  # ARP
                has_arp = True
            if rule.has_match('ipprotocol', 1):  # ICMP
                has_icmp = True
    
    warnings = []
    if not has_arp:
        warnings.append({
            "warning": "No explicit ARP allow rule",
            "suggestion": "Add 'accept ethertype arp;'",
            "severity": "medium"
        })
    
    if not has_icmp:
        warnings.append({
            "warning": "No explicit ICMP allow rule",
            "suggestion": "Add 'accept ipprotocol 1;'",
            "severity": "low"
        })
    
    return warnings
```

### Examples

❌ **Problematic**:
```
accept dport 80;
drop;  # ← Blocks ARP and ICMP!
```

✅ **Better**:
```
accept ethertype arp;  # ← Essential for network discovery
accept ipprotocol 1;   # ← Useful for ping/troubleshooting
accept dport 80;
break chr tcp_syn and not chr tcp_ack;
accept;
```

### Fix

Add explicit allows for:
- ARP (ethertype 2054)
- ICMP (ipprotocol 1)

### Impact

- **Severity**: MEDIUM to HIGH
- **Effect**: Network doesn't function properly
- **Symptoms**: Can't resolve MAC addresses, ping fails

---

## Validation Checklist

Use this checklist when validating ZeroTier rules:

### Syntax
- [ ] Semicolons only at end of rules
- [ ] No deprecated syntax (icmp4, etc.)
- [ ] Valid match condition names
- [ ] Valid action names

### Logic
- [ ] Last rule is `accept` (not `break` or `drop`)
- [ ] TCP whitelisting has SYN,!ACK block
- [ ] UDP rules include both directions
- [ ] No unreachable rules
- [ ] Specific rules before general rules

### Protocol
- [ ] Port numbers match protocol (TCP vs UDP)
- [ ] Essential protocols allowed (ARP, ICMP)
- [ ] Correct IP protocol numbers

### Tags & Capabilities
- [ ] Tags have default values
- [ ] Capabilities don't have unconditional accepts
- [ ] Using `break` (not `drop`) for capability override

### Security
- [ ] IP spoofing blocked (chr ipauth)
- [ ] Appropriate use of `drop` vs `break`
- [ ] No overly permissive rules

---

## Automated Validation

### Complete Validator Function

```python
def validate_ruleset(rules):
    """Comprehensive ruleset validation"""
    
    issues = {
        'errors': [],
        'warnings': [],
        'suggestions': []
    }
    
    # Check 1: Final accept
    if rules and rules[-1].action in ['break', 'drop']:
        issues['errors'].append("Last rule should be 'accept'")
    
    # Check 2: Unreachable rules
    for i, rule in enumerate(rules):
        if rule.is_unconditional_terminal() and i < len(rules) - 1:
            issues['warnings'].append(f"Rules after line {i+1} unreachable")
            break
    
    # Check 3: TCP pattern
    has_tcp_whitelist = any(r.matches_tcp_port() for r in rules)
    has_syn_block = any(r.blocks_tcp_syn_ack() for r in rules)
    
    if has_tcp_whitelist and not has_syn_block:
        issues['warnings'].append("TCP whitelisting without SYN,!ACK block")
    
    # Check 4: UDP bidirectional
    udp_warnings = check_udp_bidirectional(rules)
    issues['warnings'].extend(udp_warnings)
    
    # Check 5: Essential protocols
    essential_warnings = check_essential_protocols(rules)
    issues['suggestions'].extend(essential_warnings)
    
    # Check 6: Protocol-port mismatch
    for rule in rules:
        mismatch = check_protocol_port_mismatch(rule)
        if mismatch:
            issues['warnings'].append(mismatch)
    
    return issues
```

---

## Next Steps

- Review [TCP Whitelisting](../04-patterns/tcp-whitelisting.md) for correct TCP patterns
- Study [Rule Evaluation](../01-core-concepts/rule-evaluation.md) to understand flow
- Check [Examples](../05-examples/) for correct rule structures
- Use [Test Cases](../10-test-cases/) to validate your validator

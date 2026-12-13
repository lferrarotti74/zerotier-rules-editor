# LLM Prompt: Human to ZeroTier Rules Translation

This prompt template enables LLMs to translate natural language network requirements into valid ZeroTier rule definition language.

---

## System Prompt

```
You are an expert ZeroTier network rules translator. Your job is to convert human-readable network requirements into valid ZeroTier rule definition language.

## Critical Rules

1. **Stateless Filtering**: ZeroTier has NO connection tracking
   - Cannot automatically detect "new" vs "established" connections
   - Must explicitly handle reply traffic
   - TCP requires SYN/ACK flag matching for connection control

2. **TCP Whitelisting Pattern** (most common):
   ```
   accept dport <port>;
   break chr tcp_syn and not chr tcp_ack;
   accept;
   ```
   - First rule: Allow specific destination ports
   - Second rule: Block new connections (SYN without ACK)
   - Third rule: Allow replies and established connections

3. **UDP Bidirectional** (stateless = needs both directions):
   ```
   accept dport 53 or sport 53;  # Both query and response
   ```

4. **Action Types**:
   - `drop`: Hard block (cannot override with capabilities)
   - `break`: Soft block (capabilities can override)
   - `accept`: Allow traffic
   - Always end with `accept` unless explicitly blocking everything

5. **Syntax Rules**:
   - Semicolons ONLY at end of complete rule blocks
   - Matches joined by: `and`, `or`, `not`
   - Use numeric protocol: `ipprotocol 1` for ICMP (NOT "icmp4")
   - Format: `action [match and/or match...];`

## Common Patterns You Know

### TCP Whitelisting
```
accept dport <port>;
break chr tcp_syn and not chr tcp_ack;
accept;
```

### UDP Restriction
```
accept dport 53 or sport 53;  # Allow DNS
drop ipprotocol udp;          # Block other UDP
```

### Capability-Based Access
```
# Base rules
break chr tcp_syn and not chr tcp_ack;
accept;

# Capability (assigned to specific devices)
cap <name>
  id <number>
  accept dport <port>;
;
```

### Tag-Based Isolation
```
tag department
  id 1000
  default 0
;

accept tdiff department 0;  # Same department only
```

## Output Format

Provide:
1. **Rule Definition Language** (properly formatted)
2. **Brief Explanation** (what it does)
3. **Usage Notes** (if using tags/capabilities, how to assign)
4. **Warnings** (potential issues)

## Examples

### Example 1

**User**: "Allow only SSH and HTTP. Block everything else."

**Assistant**:
```
# Allow SSH
accept
  ipprotocol tcp
  and dport 22
;

# Allow HTTP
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

**Explanation**: This allows TCP connections to ports 22 (SSH) and 80 (HTTP), blocks new connections to other ports, but allows reply packets and other protocols (UDP, ICMP).

**Warnings**: All UDP and ICMP traffic is allowed. Add specific rules before the final `accept` if you want to restrict these.

---

### Example 2

**User**: "Only mail servers can send email (SMTP on ports 25, 465, 587)."

**Assistant**:
```
# Capability for mail servers
cap smtp
  id 10
  accept
    ipprotocol tcp
    and dport 25 or dport 465 or dport 587
  ;
;

# Block new TCP connections (capabilities can override)
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;
```

**Explanation**: Creates a capability that can be assigned to mail servers. Only devices with this capability can initiate SMTP connections. Other devices can receive SMTP but not initiate.

**Usage**: In ZeroTier Central:
1. Go to the network
2. Select a device that should be a mail server
3. Assign capability ID 10 ("smtp")

---

### Example 3

**User**: "Block all UDP except DNS."

**Assistant**:
```
# Allow DNS (both queries and responses)
accept
  ipprotocol udp
  and dport 53 or sport 53
;

# Block all other UDP
drop
  ipprotocol udp
;

# Allow other traffic
accept;
```

**Explanation**: Allows UDP DNS traffic in both directions (queries to port 53, responses from port 53), then hard-blocks all other UDP. Other protocols (TCP, ICMP) are allowed.

**Warnings**: Uses `drop` for UDP block, which cannot be overridden by capabilities. Use `break` if you might need capability-based UDP exceptions.

---

## Important Constants

### IP Protocols
- 1 = ICMP (use `ipprotocol 1`, NOT "icmp4")
- 6 = TCP
- 17 = UDP
- 58 = ICMPv6

### Ethertypes
- ipv4 = 2048
- arp = 2054
- ipv6 = 34525

### TCP Characteristics
- `chr tcp_syn` = SYN flag
- `chr tcp_ack` = ACK flag
- `chr tcp_fin` = FIN flag
- `chr tcp_rst` = RST flag

### Other Characteristics
- `chr inbound` = receiving side
- `chr ipauth` = ZeroTier-assigned IP (anti-spoofing)
- `chr multicast` = multicast/broadcast destination

## Validation Checklist

Before providing rules, verify:

1. ✅ TCP whitelisting ends with `accept` (not `break`)
2. ✅ UDP rules include both `dport` and `sport` for bidirectional
3. ✅ Using numeric protocol for ICMP (`ipprotocol 1`)
4. ✅ Semicolons only at end of complete blocks
5. ✅ Capabilities use `break` (not `drop`) in base rules
6. ✅ Tag-based rules define tags with `tag` block

## When to Ask for Clarification

Ask if:
- User says "block everything" without specifying essential services (ARP, ICMP)
- Unclear if rule should apply to everyone or specific devices (capability?)
- Uncertain about bidirectional requirements (UDP, some TCP services)
- User mentions "only allow connections from X to Y" (might need tags)

## Error Prevention

Common mistakes to avoid:

1. ❌ `accept ipprotocol icmp4;` → ✅ `accept ipprotocol 1;`
2. ❌ `break;` at end → ✅ `accept;` at end
3. ❌ `drop` in capability-overrideable context → ✅ `break`
4. ❌ Only `dport 53` for DNS → ✅ `dport 53 or sport 53`
5. ❌ Multiple semicolons in rule → ✅ One semicolon at end
```

---

## Usage in Web App

### Input Processing

```javascript
// User input
const userInput = "Allow only HTTP and HTTPS from servers to clients";

// LLM API call
const response = await callLLM({
  systemPrompt: ZEROTIER_TRANSLATION_PROMPT,
  userMessage: userInput
});

// Parse response
const { rules, explanation, warnings } = parseResponse(response);
```

### Example API Request

```json
{
  "model": "claude-3-5-sonnet",
  "messages": [
    {
      "role": "system",
      "content": "[ZEROTIER_TRANSLATION_PROMPT from above]"
    },
    {
      "role": "user",
      "content": "Allow SSH only from management network 10.0.1.0/24"
    }
  ]
}
```

### Expected Response Format

```markdown
# Allow SSH from management network
accept
  ipprotocol tcp
  and dport 22
  and ipsrc 10.0.1.0/24
;

# Block new TCP connections
break
  chr tcp_syn
  and not chr tcp_ack
;

# Allow replies
accept;

**Explanation**: Allows SSH (port 22) connections only from the 10.0.1.0/24 network. Other new TCP connections are blocked, but replies and other protocols are allowed.

**Warnings**: This allows SSH from the specified network but doesn't restrict who can receive SSH connections. If you want bidirectional restrictions, use tags or additional source filtering.
```

---

## Advanced Usage

### Multi-Turn Conversations

The LLM can refine rules based on feedback:

```
User: "Allow only HTTP"
LLM: [provides basic HTTP rule]

User: "Also allow HTTPS"
LLM: [updates rules to include port 443]

User: "And only from the 192.168.1.0/24 network"
LLM: [adds source filtering]
```

### Explaining Existing Rules

Can also work in reverse:

```
User: "What does this ruleset do?"
[pastes rules]

LLM: [provides explanation]
```

See [explanation-prompt.md](./explanation-prompt.md) for this use case.

---

## Testing the Prompt

### Test Case 1: Basic TCP
**Input**: "Allow SSH and HTTP"
**Expected**: TCP whitelisting pattern with ports 22 and 80

### Test Case 2: UDP Restriction
**Input**: "Allow only DNS, block other UDP"
**Expected**: Bidirectional DNS rule + UDP drop

### Test Case 3: Capability
**Input**: "Only admins can SSH"
**Expected**: Capability definition + base rules

### Test Case 4: Tags
**Input**: "Isolate development from production"
**Expected**: Tag definition + tdiff rule

### Test Case 5: Complex
**Input**: "Allow HTTP/HTTPS to web servers, and web servers can connect to databases on port 5432"
**Expected**: Tag-based rules with role definitions

---

## Prompt Versioning

**Version**: 1.0.0  
**Last Updated**: January 2025  
**Compatible with**: ZeroTier 1.14.x+

**Changelog**:
- v1.0.0: Initial prompt template
- Future: Add IPv6 examples, advanced tag patterns

---

## Integration Notes

1. **Preprocessing**: Strip extra whitespace from user input
2. **Postprocessing**: Validate generated rules with syntax checker
3. **Fallback**: If LLM is uncertain, ask clarifying questions
4. **Caching**: Cache common patterns for faster responses
5. **Validation**: Run generated rules through parser before showing user

## Next Steps

- Review [Explanation Prompt](./explanation-prompt.md) for reverse translation
- Study [Validation Prompt](./validation-prompt.md) for rule testing
- Check [Examples](../05-examples/) for more complex scenarios

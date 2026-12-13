import { getCharacteristic } from '../constants';
import { getCustomEtherType, getCustomProtocol, getCustomPort } from '../dictionary';

const RuleVisualizer = ({ data }) => {
  if (!data) return null;

  const { rules, capabilities, tags } = data;
  const groupedRules = rules ? groupRules(rules) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Rules Section */}
      {groupedRules.length > 0 && (
        <div>
          <h3>Rules</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {withKeys(groupedRules).map(({ key, item }, index) => (
              <RuleGroup key={key} group={item} index={index} />
            ))}
          </div>
        </div>
      )}

      {/* Capabilities Section */}
      {capabilities && Object.keys(capabilities).length > 0 && (
        <div style={{ marginTop: '20px', borderTop: '2px solid #eee', paddingTop: '20px' }}>
          <h3>Capabilities</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {Object.entries(capabilities).map(([name, cap]) => (
              <CapabilityCard key={name} name={name} cap={cap} />
            ))}
          </div>
        </div>
      )}

      {/* Tags Section */}
      {tags && Object.keys(tags).length > 0 && (
        <div style={{ marginTop: '20px', borderTop: '2px solid #eee', paddingTop: '20px' }}>
          <h3>Tags</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
            {Object.entries(tags).map(([name, tag]) => (
              <TagCard key={name} name={name} tag={tag} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Compiled rules carry no ids: key them by content, numbering identical items
const withKeys = (items) => {
  const seen = new Map();
  return items.map((item) => {
    const text = JSON.stringify(item);
    seen.set(text, (seen.get(text) ?? 0) + 1);
    return { key: `${text}#${seen.get(text)}`, item };
  });
};

const CapabilityCard = ({ name, cap }) => {
  const groupedRules = cap.rules ? groupRules(cap.rules) : [];
  
  return (
    <div style={{ padding: '15px', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
      <div style={{ 
        fontWeight: 'bold', 
        fontSize: '1.1em', 
        color: '#2c3e50', 
        marginBottom: '10px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        borderBottom: '1px solid #eee',
        paddingBottom: '10px'
      }}>
        <span>{name}</span>
        <span style={{ fontSize: '0.8em', color: '#7f8c8d', fontWeight: 'normal' }}>ID: {cap.id}</span>
      </div>
      
      {groupedRules.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {withKeys(groupedRules).map(({ key, item }, index) => (
            <RuleGroup key={key} group={item} index={index} isCapability={true} />
          ))}
        </div>
      ) : (
        <div style={{ fontStyle: 'italic', color: '#666' }}>No rules defined</div>
      )}
    </div>
  );
};

const TagCard = ({ name, tag }) => (
  <div style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
    <div style={{ fontWeight: 'bold', color: '#2c3e50' }}>{name}</div>
    <div style={{ fontSize: '0.9em', color: '#7f8c8d' }}>ID: {tag.id}</div>
    {tag.enums && Object.keys(tag.enums).length > 0 && (
      <div style={{ marginTop: '5px', fontSize: '0.85em' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>Enums:</div>
        {Object.entries(tag.enums).map(([val, label]) => (
          <div key={val} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{label}</span>
            <span style={{ fontFamily: 'monospace' }}>{val}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const groupRules = (rules) => {
  const groups = [];
  let currentMatches = [];

  rules.forEach(rule => {
    if (rule.type.startsWith('MATCH_')) {
      currentMatches.push(rule);
    } else if (rule.type.startsWith('ACTION_')) {
      groups.push({
        action: rule,
        conditions: currentMatches
      });
      currentMatches = [];
    }
  });

  if (currentMatches.length > 0) {
    groups.push({
      action: { type: 'UNKNOWN_ACTION' },
      conditions: currentMatches
    });
  }

  return groups;
};

const RuleGroup = ({ group, index, isCapability = false }) => {
  const { action, conditions } = group;
  
  const getActionColor = (type) => {
    if (type.startsWith('ACTION_ACCEPT')) return '#4caf50'; // Green
    if (type.startsWith('ACTION_DROP')) return '#f44336';   // Red
    if (type.startsWith('ACTION_TEE')) return '#2196f3';    // Blue
    if (type.startsWith('ACTION_WATCH')) return '#9c27b0';  // Purple
    if (type.startsWith('ACTION_REDIRECT')) return '#ff5722'; // Deep Orange
    if (type.startsWith('ACTION_BREAK')) return '#ff9800';  // Orange
    return '#9e9e9e'; // Grey
  };

  const actionColor = getActionColor(action.type);
  const actionName = formatType(action.type);

  // Adjust styling for nested capability rules
  const containerStyle = isCapability 
    ? { border: `1px solid ${actionColor}`, borderRadius: '6px', overflow: 'hidden', backgroundColor: 'white' }
    : { border: `2px solid ${actionColor}`, borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' };

  return (
    <div style={containerStyle}>
      {/* Header: Action */}
      <div style={{ backgroundColor: actionColor, color: 'white', padding: isCapability ? '8px 12px' : '10px 15px', fontWeight: 'bold', fontSize: isCapability ? '1em' : '1.1em', display: 'flex', alignItems: 'center' }}>
        <span style={{ marginRight: '10px' }}>{index + 1}.</span>
        <span>{actionName}</span>
        {action.address && <span style={{ marginLeft: '10px', fontSize: '0.9em', opacity: 0.9 }}>➜ {action.address}</span>}
      </div>

      {/* Body: Conditions */}
      <div style={{ padding: isCapability ? '10px' : '15px', backgroundColor: isCapability ? '#fff' : '#fafafa' }}>
        {conditions.length === 0 ? (
          <div style={{ fontStyle: 'italic', color: '#666' }}>Always applies (no conditions)</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#555', marginBottom: '5px' }}>IF:</div>
            {withKeys(conditions).map(({ key, item }, i) => (
              <div key={key} style={{ display: 'flex', alignItems: 'center', padding: '8px', backgroundColor: 'white', border: '1px solid #eee', borderRadius: '4px' }}>
                <span style={{ marginRight: '10px', color: '#888', fontSize: '0.8em', minWidth: '20px' }}>{i === 0 ? '' : 'AND'}</span>
                {describeCondition(item)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const formatType = (type) => {
  return type.replace('MATCH_', '').replace('ACTION_', '').replaceAll('_', ' ');
};

// "EtherType is 0x0800 (IPv4)": shows a numeric value as typed, with its name when known
const describeNamed = (label, name, sourceValue, isUnnamed) => {
  if (!sourceValue || Number.isNaN(Number.parseInt(sourceValue))) return `${label} is ${name}`;
  if (isUnnamed || name.toLowerCase() === sourceValue.toLowerCase()) return `${label} is ${sourceValue}`;
  return `${label} is ${sourceValue} (${name})`;
};

const isHex = (text) => text.toLowerCase().startsWith('0x');

const describeCharacteristics = ({ mask }) => {
  let value;
  try {
    // mask is a hex string, e.g. "0000000000000010"
    value = BigInt('0x' + (mask || '0'));
  } catch {
    value = 0n;
  }
  // Only a single set bit has a name
  if (value <= 0n || (value & (value - 1n)) !== 0n) return `Packet has characteristic: ${mask}`;
  return `Packet has characteristic: ${getCharacteristic(value.toString(2).length - 1)}`;
};

const DESCRIPTIONS = {
  MATCH_ETHERTYPE: (rule) => {
    const name = getCustomEtherType(rule.etherType);
    return describeNamed('EtherType', name, rule._sourceValue, isHex(name));
  },
  MATCH_IP_PROTOCOL: (rule) => {
    const name = getCustomProtocol(rule.ipProtocol);
    return describeNamed('Protocol', name, rule._sourceValue, isHex(name) || !Number.isNaN(Number(name)));
  },
  MATCH_IPV4_SOURCE: (rule) => `Source IP is ${rule.ip}`,
  MATCH_IPV6_SOURCE: (rule) => `Source IP is ${rule.ip}`,
  MATCH_IPV4_DEST: (rule) => `Dest IP is ${rule.ip}`,
  MATCH_IPV6_DEST: (rule) => `Dest IP is ${rule.ip}`,
  MATCH_SOURCE_ZEROTIER_ADDRESS: (rule) => `Source ZeroTier Address is ${rule.zt}`,
  MATCH_DEST_ZEROTIER_ADDRESS: (rule) => `Dest ZeroTier Address is ${rule.zt}`,
  MATCH_ICMP: (rule) => `ICMP (Type: ${rule.icmpType ?? 'Any'}, Code: ${rule.icmpCode ?? 'Any'})`,
  MATCH_VLAN_ID: (rule) => `VLAN ID is ${rule.vlanId}`,
  MATCH_VLAN_PCP: (rule) => `VLAN PCP is ${rule.vlanPcp}`,
  MATCH_VLAN_DEI: (rule) => `VLAN DEI is ${rule.vlanDei}`,
  MATCH_IP_TOS: (rule) => `IP TOS mask ${rule.mask} value ${rule.value}`,
  MATCH_IP_SOURCE_PORT_RANGE: (rule) => `Source Port ${formatRange(rule.start, rule.end)}`,
  MATCH_IP_DEST_PORT_RANGE: (rule) => `Dest Port ${formatRange(rule.start, rule.end)}`,
  MATCH_CHARACTERISTICS: describeCharacteristics,
  MATCH_FRAME_SIZE_RANGE: (rule) => `Frame Size ${formatRange(rule.start, rule.end)}`,
  MATCH_MAC_SOURCE: (rule) => `Source MAC is ${rule.mac}`,
  MATCH_MAC_DEST: (rule) => `Dest MAC is ${rule.mac}`,
  MATCH_TAGS_DIFFERENCE: (rule) => `Tag ${rule.id} difference ${rule.value}`,
  MATCH_TAGS_BITWISE_AND: (rule) => `Tag ${rule.id} bitwise AND ${rule.value}`,
  MATCH_TAGS_BITWISE_OR: (rule) => `Tag ${rule.id} bitwise OR ${rule.value}`,
  MATCH_TAGS_BITWISE_XOR: (rule) => `Tag ${rule.id} bitwise XOR ${rule.value}`,
  MATCH_TAGS_EQUAL: (rule) => `Tag ${rule.id} equals ${rule.value}`,
  MATCH_TAG_SENDER: (rule) => `Sender Tag ${rule.id} equals ${rule.value}`,
  MATCH_TAG_RECEIVER: (rule) => `Receiver Tag ${rule.id} equals ${rule.value}`,
  MATCH_RANDOM: (rule) => `Random probability ${(rule.probability / 4294967295 * 100).toFixed(2)}%`,
};

const describeCondition = (rule) => {
  const { type, not, or } = rule;
  const prefix = not ? <span style={{ color: '#d32f2f', fontWeight: 'bold', marginRight: '5px' }}>NOT</span> : null;
  const logic = or ? <span style={{ color: '#1976d2', fontWeight: 'bold', marginLeft: '5px' }}>(OR)</span> : null;
  const description = DESCRIPTIONS[type]?.(rule) ?? JSON.stringify(rule);

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {prefix}
      <span>{description}</span>
      {logic}
    </div>
  );
};

const formatRange = (start, end) => {
  const startStr = getCustomPort(start);
  const endStr = getCustomPort(end);
  if (start === end) return `is ${startStr}`;
  return `between ${startStr} and ${endStr}`;
};

export default RuleVisualizer;
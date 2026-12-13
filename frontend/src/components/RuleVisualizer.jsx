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
            {groupedRules.map((group, index) => (
              <RuleGroup key={index} group={group} index={index} />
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
          {groupedRules.map((group, index) => (
            <RuleGroup key={index} group={group} index={index} isCapability={true} />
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
            {conditions.map((cond, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '8px', backgroundColor: 'white', border: '1px solid #eee', borderRadius: '4px' }}>
                <span style={{ marginRight: '10px', color: '#888', fontSize: '0.8em', minWidth: '20px' }}>{i === 0 ? '' : 'AND'}</span>
                {describeCondition(cond)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const formatType = (type) => {
  return type.replace('MATCH_', '').replace('ACTION_', '').replace(/_/g, ' ');
};

const describeCondition = (rule) => {
  const { type, not, or } = rule;
  const prefix = not ? <span style={{ color: '#d32f2f', fontWeight: 'bold', marginRight: '5px' }}>NOT</span> : null;
  const logic = or ? <span style={{ color: '#1976d2', fontWeight: 'bold', marginLeft: '5px' }}>(OR)</span> : null;

  let description = '';

  switch (type) {
    case 'MATCH_ETHERTYPE':
      {
        const val = rule.etherType;
        const name = getCustomEtherType(val);
        const sourceVal = rule._sourceValue;

        // If source value is provided and different from the resolved name, show both
        if (sourceVal && !isNaN(parseInt(sourceVal))) {
          const isNameHex = name.toLowerCase().startsWith('0x');
          
          if (!isNameHex && name.toLowerCase() !== sourceVal.toLowerCase()) {
             description = `EtherType is ${sourceVal} (${name})`;
          } else {
             description = `EtherType is ${sourceVal}`;
          }
        } else {
           description = `EtherType is ${name}`;
        }
      }
      break;
    case 'MATCH_IP_PROTOCOL':
      {
        const val = rule.ipProtocol;
        const name = getCustomProtocol(val);
        const sourceVal = rule._sourceValue;

        if (sourceVal && !isNaN(parseInt(sourceVal))) {
           const isNameHex = name.toLowerCase().startsWith('0x') || !isNaN(name);
           
           if (!isNameHex && name.toLowerCase() !== sourceVal.toLowerCase()) {
              description = `Protocol is ${sourceVal} (${name})`;
           } else {
              description = `Protocol is ${sourceVal}`;
           }
        } else {
           description = `Protocol is ${name}`;
        }
      }
      break;
    case 'MATCH_IPV4_SOURCE':
    case 'MATCH_IPV6_SOURCE':
      description = `Source IP is ${rule.ip}`;
      break;
    case 'MATCH_IPV4_DEST':
    case 'MATCH_IPV6_DEST':
      description = `Dest IP is ${rule.ip}`;
      break;
    case 'MATCH_SOURCE_ZEROTIER_ADDRESS':
      description = `Source ZeroTier Address is ${rule.zt}`;
      break;
    case 'MATCH_DEST_ZEROTIER_ADDRESS':
      description = `Dest ZeroTier Address is ${rule.zt}`;
      break;
    case 'MATCH_ICMP':
      description = `ICMP (Type: ${rule.icmpType ?? 'Any'}, Code: ${rule.icmpCode ?? 'Any'})`;
      break;
    case 'MATCH_VLAN_ID':
      description = `VLAN ID is ${rule.vlanId}`;
      break;
    case 'MATCH_VLAN_PCP':
      description = `VLAN PCP is ${rule.vlanPcp}`;
      break;
    case 'MATCH_VLAN_DEI':
      description = `VLAN DEI is ${rule.vlanDei}`;
      break;
    case 'MATCH_IP_TOS':
      description = `IP TOS mask ${rule.mask} value ${rule.value}`;
      break;
    case 'MATCH_IP_SOURCE_PORT_RANGE':
      description = `Source Port ${formatRange(rule.start, rule.end)}`;
      break;
    case 'MATCH_IP_DEST_PORT_RANGE':
      description = `Dest Port ${formatRange(rule.start, rule.end)}`;
      break;
    case 'MATCH_CHARACTERISTICS':
      {
        let maskVal;
        try {
          // rule.mask is a hex string (e.g. "0000000000000010")
          maskVal = BigInt('0x' + (rule.mask || '0'));
        } catch {
          maskVal = BigInt(0);
        }

        if (maskVal > 0n && (maskVal & (maskVal - 1n)) === 0n) {
          // It's a power of 2, find the bit index
          let bitIndex = 0;
          while ((maskVal & 1n) === 0n) {
            maskVal >>= 1n;
            bitIndex++;
          }
          description = `Packet has characteristic: ${getCharacteristic(bitIndex)}`;
        } else {
          description = `Packet has characteristic: ${rule.mask}`;
        }
      }
      break;
    case 'MATCH_FRAME_SIZE_RANGE':
      description = `Frame Size ${formatRange(rule.start, rule.end)}`;
      break;
    case 'MATCH_MAC_SOURCE':
      description = `Source MAC is ${rule.mac}`;
      break;
    case 'MATCH_MAC_DEST':
      description = `Dest MAC is ${rule.mac}`;
      break;
    case 'MATCH_TAGS_DIFFERENCE':
      description = `Tag ${rule.id} difference ${rule.value}`;
      break;
    case 'MATCH_TAGS_BITWISE_AND':
      description = `Tag ${rule.id} bitwise AND ${rule.value}`;
      break;
    case 'MATCH_TAGS_BITWISE_OR':
      description = `Tag ${rule.id} bitwise OR ${rule.value}`;
      break;
    case 'MATCH_TAGS_BITWISE_XOR':
      description = `Tag ${rule.id} bitwise XOR ${rule.value}`;
      break;
    case 'MATCH_TAGS_EQUAL':
      description = `Tag ${rule.id} equals ${rule.value}`;
      break;
    case 'MATCH_TAG_SENDER':
      description = `Sender Tag ${rule.id} equals ${rule.value}`;
      break;
    case 'MATCH_TAG_RECEIVER':
      description = `Receiver Tag ${rule.id} equals ${rule.value}`;
      break;
    case 'MATCH_RANDOM':
      description = `Random probability ${(rule.probability / 4294967295 * 100).toFixed(2)}%`;
      break;
    default:
      description = JSON.stringify(rule);
  }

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
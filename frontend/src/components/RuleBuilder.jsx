import { useState, useEffect } from 'react';
import { CHARACTERISTICS } from '../constants';
import { ETHERTYPE_OPTIONS, PROTOCOL_OPTIONS, TAG_CONDITIONS, characteristicKeyword, generateScript } from '../codegen';

const CONDITION_TYPES = [
  { value: 'ethertype', label: 'EtherType' },
  { value: 'ipprotocol', label: 'IP Protocol' },
  { value: 'chr', label: 'Characteristics' },
  { value: 'dport', label: 'Dest Port' },
  { value: 'sport', label: 'Source Port' },
  { value: 'ztsrc', label: 'Source ZeroTier ID' },
  { value: 'ztdest', label: 'Dest ZeroTier ID' },
  { value: 'ipsrc', label: 'Source IP/CIDR' },
  { value: 'ipdest', label: 'Dest IP/CIDR' },
  { value: 'macsrc', label: 'Source MAC' },
  { value: 'macdest', label: 'Dest MAC' },
  { value: 'tand', label: 'Tag AND' },
  { value: 'tor', label: 'Tag OR' },
  { value: 'teq', label: 'Tag EQUAL' },
  { value: 'tdiff', label: 'Tag DIFFERENCE' },
  { value: 'tseq', label: 'Tag SENDER' },
  { value: 'treq', label: 'Tag RECEIVER' }
];

// Every list item gets a key when it is created, so React keys survive reordering and removal
let lastId = 0;
const withKey = (item) => ({ key: ++lastId, ...item });

// The builder's starting point, matching frontend/default-rules.txt
const defaultRules = () => [
  withKey({
    action: 'drop',
    conditions: [
      withKey({ type: 'ethertype', value: 'ipv4', not: true }),
      withKey({ type: 'ethertype', value: 'arp', not: true }),
      withKey({ type: 'ethertype', value: 'ipv6', not: true }),
      withKey({ type: 'ethertype', value: '0x0800', not: true, isCustom: true }),
      withKey({ type: 'ethertype', value: '0x6558', not: true, isCustom: true }),
    ],
  }),
  withKey({ action: 'accept', conditions: [] }),
];

const RuleBuilder = (props) => {
  const { onScriptChange, initialScript, defaultPolicy, onRegisterGenerate } = props;
  const [rules, setRules] = useState(defaultRules);
  
  const [capabilities, setCapabilities] = useState([]);
  const [macros, setMacros] = useState([]); // New: Real functional macros

  // Reset the builder when the editor goes back to the default policy ("Reset Session").
  // State is adjusted while rendering, which avoids a second render pass from an effect.
  const [seenScript, setSeenScript] = useState(initialScript);
  if (initialScript !== seenScript) {
    setSeenScript(initialScript);
    if (initialScript === defaultPolicy) {
      setRules(defaultRules());
      setCapabilities([]);
      setMacros([]);
    }
  }

  const addRule = () => {
    setRules([...rules, withKey({ action: 'drop', conditions: [] })]);
  };

  const updateRule = (index, newRule) => {
    const newRules = [...rules];
    newRules[index] = newRule;
    setRules(newRules);
  };

  const removeRule = (index) => {
    const newRules = [...rules];
    newRules.splice(index, 1);
    setRules(newRules);
  };

  const moveRule = (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === rules.length - 1) return;

    const newRules = [...rules];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap
    [newRules[index], newRules[targetIndex]] = [newRules[targetIndex], newRules[index]];
    setRules(newRules);
  };

  // Capability Management
  const addCapability = () => {
    setCapabilities([...capabilities, withKey({ name: 'my_cap', id: '0', includes: [], rules: [] })]);
  };

  const updateCapability = (index, newCap) => {
    const newCaps = [...capabilities];
    newCaps[index] = newCap;
    setCapabilities(newCaps);
  };

  const removeCapability = (index) => {
    const newCaps = [...capabilities];
    newCaps.splice(index, 1);
    setCapabilities(newCaps);
  };

  // Macro Management (Real Macros)
  const addMacro = () => {
    setMacros([...macros, withKey({ name: 'my_macro', rules: [] })]);
  };

  const updateMacro = (index, newMacro) => {
    const newMacros = [...macros];
    newMacros[index] = newMacro;
    setMacros(newMacros);
  };

  const removeMacro = (index) => {
    const newMacros = [...macros];
    newMacros.splice(index, 1);
    setMacros(newMacros);
  };

  // Give the parent a generator bound to the current state (used by "Generate Code")
  useEffect(() => {
    if (onRegisterGenerate) {
      onRegisterGenerate(() => onScriptChange(generateScript({ macros, capabilities, rules })));
    }
  }, [onRegisterGenerate, onScriptChange, rules, capabilities, macros]);

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3>Visual Rule Builder</h3>
        {/* Button removed from here */}
      </div>
      
      <p style={{ fontSize: '0.9em', color: '#666', marginBottom: '20px' }}>
        Build rules visually. Define macros, capabilities, then the main rule set.
      </p>
      
      {/* Macros Section */}
      <div style={{ marginBottom: '30px', borderBottom: '2px solid #eee', paddingBottom: '20px' }}>
        <h4 style={{ marginBottom: '10px' }}>Macros (Rule Sets)</h4>
        {macros.length === 0 && <div style={{ fontStyle: 'italic', color: '#888', marginBottom: '10px' }}>No macros defined.</div>}
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {macros.map((macro, index) => (
            <MacroEditor 
              key={macro.key} 
              macro={macro} 
              onUpdate={(newMacro) => updateMacro(index, newMacro)} 
              onRemove={() => removeMacro(index)} 
            />
          ))}
        </div>
        
        <button onClick={addMacro} style={{ marginTop: '10px', padding: '6px 12px', cursor: 'pointer', backgroundColor: '#eef', border: '1px solid #ccf', borderRadius: '4px' }}>
          + Add Macro
        </button>
      </div>

      {/* Capabilities Section */}
      <div style={{ marginBottom: '30px', borderBottom: '2px solid #eee', paddingBottom: '20px' }}>
        <h4 style={{ marginBottom: '10px' }}>Capabilities</h4>
        {capabilities.length === 0 && <div style={{ fontStyle: 'italic', color: '#888', marginBottom: '10px' }}>No capabilities defined.</div>}
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {capabilities.map((cap, index) => (
            <CapabilityEditor 
              key={cap.key} 
              cap={cap} 
              availableMacros={macros}
              onUpdate={(newCap) => updateCapability(index, newCap)} 
              onRemove={() => removeCapability(index)} 
            />
          ))}
        </div>
        
        <button onClick={addCapability} style={{ marginTop: '10px', padding: '6px 12px', cursor: 'pointer', backgroundColor: '#eef', border: '1px solid #ccf', borderRadius: '4px' }}>
          + Add Capability
        </button>
      </div>

      {/* Main Rules Section */}
      <div>
        <h4 style={{ marginBottom: '10px' }}>Main Rules</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {rules.map((rule, index) => (
            <RuleEditor 
              key={rule.key} 
              rule={rule} 
              index={index}
              totalRules={rules.length}
              onUpdate={(newRule) => updateRule(index, newRule)}
              onRemove={() => removeRule(index)}
              onMoveUp={() => moveRule(index, 'up')}
              onMoveDown={() => moveRule(index, 'down')}
            />
          ))}
        </div>

        <div style={{ marginTop: '20px' }}>
          <button onClick={addRule} style={{ padding: '8px 15px', cursor: 'pointer' }}>+ Add New Rule</button>
        </div>
      </div>
    </div>
  );
};

const MacroEditor = ({ macro, onUpdate, onRemove }) => {
  const updateField = (field, value) => {
    onUpdate({ ...macro, [field]: value });
  };

  const addRule = () => {
    onUpdate({ ...macro, rules: [...macro.rules, withKey({ action: 'accept', conditions: [] })] });
  };

  const updateRule = (rIndex, newRule) => {
    const newRules = [...macro.rules];
    newRules[rIndex] = newRule;
    onUpdate({ ...macro, rules: newRules });
  };

  const removeRule = (rIndex) => {
    const newRules = [...macro.rules];
    newRules.splice(rIndex, 1);
    onUpdate({ ...macro, rules: newRules });
  };

  const moveRule = (rIndex, direction) => {
    if (direction === 'up' && rIndex === 0) return;
    if (direction === 'down' && rIndex === macro.rules.length - 1) return;

    const newRules = [...macro.rules];
    const targetIndex = direction === 'up' ? rIndex - 1 : rIndex + 1;
    
    [newRules[rIndex], newRules[targetIndex]] = [newRules[targetIndex], newRules[rIndex]];
    onUpdate({ ...macro, rules: newRules });
  };

  return (
    <div style={{ padding: '15px', border: '1px solid #d1c4e9', borderRadius: '6px', backgroundColor: '#ede7f6' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontWeight: 'bold' }}>macro</span>
          <input 
            type="text" 
            value={macro.name} 
            onChange={(e) => updateField('name', e.target.value)} 
            placeholder="Macro Name"
            style={{ fontWeight: 'bold' }}
          />
          <span>()</span>
        </div>
        <button onClick={onRemove} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer' }}>Delete Macro</button>
      </div>
      
      <div style={{ marginLeft: '10px', paddingLeft: '10px', borderLeft: '2px solid #d1c4e9' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {macro.rules.map((rule, i) => (
             <RuleEditor 
               key={rule.key} 
               rule={rule} 
               index={i} 
               totalRules={macro.rules.length}
               onUpdate={(newRule) => updateRule(i, newRule)} 
               onRemove={() => removeRule(i)}
               onMoveUp={() => moveRule(i, 'up')}
               onMoveDown={() => moveRule(i, 'down')}
               isCapabilityRule={true} 
             />
          ))}
        </div>
        <button onClick={addRule} style={{ marginTop: '10px', fontSize: '0.9em', cursor: 'pointer' }}>+ Add Rule to Macro</button>
      </div>
    </div>
  );
};

const CapabilityEditor = ({ cap, availableMacros = [], onUpdate, onRemove }) => {
  const updateField = (field, value) => {
    onUpdate({ ...cap, [field]: value });
  };

  const addInclude = () => {
    const currentIncludes = cap.includes || [];
    onUpdate({ ...cap, includes: [...currentIncludes, withKey({ name: '' })] });
  };

  const updateInclude = (idx, val) => {
    const newIncludes = [...(cap.includes || [])];
    newIncludes[idx] = { ...newIncludes[idx], name: val };
    onUpdate({ ...cap, includes: newIncludes });
  };

  const removeInclude = (idx) => {
    const newIncludes = [...(cap.includes || [])];
    newIncludes.splice(idx, 1);
    onUpdate({ ...cap, includes: newIncludes });
  };

  const addRule = () => {
    onUpdate({ ...cap, rules: [...cap.rules, withKey({ action: 'accept', conditions: [] })] });
  };

  const updateRule = (rIndex, newRule) => {
    const newRules = [...cap.rules];
    newRules[rIndex] = newRule;
    onUpdate({ ...cap, rules: newRules });
  };

  const removeRule = (rIndex) => {
    const newRules = [...cap.rules];
    newRules.splice(rIndex, 1);
    onUpdate({ ...cap, rules: newRules });
  };

  const moveRule = (rIndex, direction) => {
    if (direction === 'up' && rIndex === 0) return;
    if (direction === 'down' && rIndex === cap.rules.length - 1) return;

    const newRules = [...cap.rules];
    const targetIndex = direction === 'up' ? rIndex - 1 : rIndex + 1;
    
    [newRules[rIndex], newRules[targetIndex]] = [newRules[targetIndex], newRules[rIndex]];
    onUpdate({ ...cap, rules: newRules });
  };

  return (
    <div style={{ padding: '15px', border: '1px solid #b3e5fc', borderRadius: '6px', backgroundColor: '#e1f5fe' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="text" 
            value={cap.name} 
            onChange={(e) => updateField('name', e.target.value)} 
            placeholder="Capability Name"
            style={{ fontWeight: 'bold' }}
          />
          <input 
            type="text" 
            value={cap.id} 
            onChange={(e) => updateField('id', e.target.value)} 
            placeholder="ID (0-UINT32)"
            style={{ width: '100px' }}
          />
        </div>
        <button onClick={onRemove} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer' }}>Delete Cap</button>
      </div>
      
      <div style={{ marginLeft: '10px', paddingLeft: '10px', borderLeft: '2px solid #b3e5fc' }}>
        
        {/* Includes Section */}
        <div style={{ marginBottom: '15px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {(cap.includes || []).map((inc, i) => (
              <div key={inc.key} style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9em', fontWeight: 'bold', color: '#555' }}>include</span>
                <select 
                  value={inc.name} 
                  onChange={(e) => updateInclude(i, e.target.value)}
                  style={{ padding: '2px' }}
                >
                  <option value="">-- Select Macro --</option>
                  {availableMacros.map(m => (
                    <option key={m.key} value={m.name}>{m.name}</option>
                  ))}
                </select>
                <button onClick={() => removeInclude(i)} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer' }}>❌</button>
              </div>
            ))}
          </div>
          <button onClick={addInclude} style={{ marginTop: '5px', fontSize: '0.8em', cursor: 'pointer', background: 'none', border: '1px dashed #999', padding: '2px 5px' }}>+ Include Macro</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {cap.rules.map((rule, i) => (
             <RuleEditor 
               key={rule.key} 
               rule={rule} 
               index={i} 
               totalRules={cap.rules.length}
               onUpdate={(newRule) => updateRule(i, newRule)} 
               onRemove={() => removeRule(i)}
               onMoveUp={() => moveRule(i, 'up')}
               onMoveDown={() => moveRule(i, 'down')}
               isCapabilityRule={true}
             />
          ))}
        </div>
        <button onClick={addRule} style={{ marginTop: '10px', fontSize: '0.9em', cursor: 'pointer' }}>+ Add Rule to Cap</button>
      </div>
    </div>
  );
};

const RuleEditor = ({ rule, index, totalRules, onUpdate, onRemove, onMoveUp, onMoveDown, isCapabilityRule = false }) => {
  const updateAction = (action) => {
    onUpdate({ ...rule, action });
  };

  const addCondition = (type) => {
    let defaultValue;
    let defaultId = ''; // For tags
    
    switch (type) {
      case 'ethertype': defaultValue = 'ipv4'; break;
      case 'ipprotocol': defaultValue = 'tcp'; break;
      case 'chr': defaultValue = 'ipauth'; break;
      case 'ztsrc':
      case 'ztdest': defaultValue = '0000000000'; break;
      case 'ipsrc':
      case 'ipdest': defaultValue = '0.0.0.0/0'; break;
      case 'macsrc':
      case 'macdest': defaultValue = '00:00:00:00:00:00'; break;
      case 'tand':
      case 'tor':
      case 'teq':
      case 'tdiff':
      case 'tseq':
      case 'treq':
        defaultId = '0';
        defaultValue = '0';
        break;
      default: defaultValue = '';
    }

    const newCond = withKey({ 
       type, 
       value: defaultValue, 
       id: defaultId, 
       not: false, 
       and: true, 
       isCustom: false 
    });
    onUpdate({ ...rule, conditions: [...rule.conditions, newCond] });
  };

  const updateCondition = (cIndex, field, value) => {
    const newConditions = [...rule.conditions];
    newConditions[cIndex][field] = value;
    onUpdate({ ...rule, conditions: newConditions });
  };

  const removeCondition = (cIndex) => {
    const newConditions = [...rule.conditions];
    newConditions.splice(cIndex, 1);
    onUpdate({ ...rule, conditions: newConditions });
  };
  
  const toggleCustom = (cIndex) => {
    const newConditions = [...rule.conditions];
    newConditions[cIndex].isCustom = !newConditions[cIndex].isCustom;
    onUpdate({ ...rule, conditions: newConditions });
  };

  return (
    <div style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '4px', backgroundColor: '#fff' }}>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ fontWeight: 'bold' }}>{isCapabilityRule ? `Cap Rule ${index + 1}` : `Rule ${index + 1}`}:</span>
        <select 
          value={rule.action} 
          onChange={(e) => updateAction(e.target.value)}
          style={{ padding: '5px' }}
        >
          <option value="accept">ACCEPT</option>
          <option value="drop">DROP</option>
          <option value="break">BREAK</option>
          <option value="tee">TEE</option>
        </select>
        {rule.action === 'tee' && (
          <>
            <input
              type="number"
              value={rule.teeLength ?? '-1'}
              onChange={(e) => onUpdate({ ...rule, teeLength: e.target.value })}
              title="Bytes to copy (-1 for the whole packet)"
              style={{ width: '80px' }}
            />
            <input
              type="text"
              value={rule.teeTarget ?? ''}
              onChange={(e) => onUpdate({ ...rule, teeTarget: e.target.value })}
              placeholder="Target ZeroTier ID"
              maxLength={10}
              style={{ width: '140px', fontFamily: 'monospace' }}
            />
          </>
        )}
        
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '5px' }}>
          <button 
            onClick={onMoveUp} 
            disabled={index === 0}
            title="Move Up"
            style={{ cursor: index === 0 ? 'not-allowed' : 'pointer', border: 'none', background: 'none', opacity: index === 0 ? 0.3 : 1 }}
          >
            ⬆️
          </button>
          <button 
            onClick={onMoveDown} 
            disabled={index === totalRules - 1}
            title="Move Down"
            style={{ cursor: index === totalRules - 1 ? 'not-allowed' : 'pointer', border: 'none', background: 'none', opacity: index === totalRules - 1 ? 0.3 : 1 }}
          >
            ⬇️
          </button>
          <button onClick={onRemove} title="Remove Rule" style={{ color: 'red', cursor: 'pointer', border: 'none', background: 'none' }}>🗑️</button>
        </div>
      </div>

      <div style={{ paddingLeft: '20px' }}>
        {rule.conditions.map((cond, cIndex) => (
          <div key={cond.key} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '5px', flexWrap: 'wrap' }}>
            <span style={{ color: '#888', fontSize: '0.8em', minWidth: '25px' }}>{cIndex === 0 ? 'IF' : 'AND'}</span>
            <label style={{ display: 'flex', alignItems: 'center' }}>
              <input 
                type="checkbox" 
                checked={cond.not} 
                onChange={(e) => updateCondition(cIndex, 'not', e.target.checked)} 
              /> <span style={{ marginLeft: '4px', fontSize: '0.9em' }}>NOT</span>
            </label>
            
            <span style={{ fontWeight: '500' }}>{cond.type}</span>
            
            {/* Condition Value Inputs */}
            {cond.type === 'ethertype' && (
              <>
                {!cond.isCustom ? (
                  <select 
                    value={cond.value} 
                    onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                  >
                    {ETHERTYPE_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                   <input 
                     type="text" 
                     value={cond.value} 
                     onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                     placeholder="0x0800 or ipv4"
                   />
                )}
                <button onClick={() => toggleCustom(cIndex)} style={{ fontSize: '0.8em', textDecoration: 'underline', border: 'none', background: 'none', cursor: 'pointer', color: 'blue' }}>
                  {cond.isCustom ? 'Select' : 'Custom'}
                </button>
              </>
            )}

            {cond.type === 'ipprotocol' && (
              <>
                {!cond.isCustom ? (
                  <select 
                    value={cond.value} 
                    onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                  >
                     {PROTOCOL_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                   <input 
                     type="text" 
                     value={cond.value} 
                     onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                     placeholder="tcp or 6"
                   />
                )}
                <button onClick={() => toggleCustom(cIndex)} style={{ fontSize: '0.8em', textDecoration: 'underline', border: 'none', background: 'none', cursor: 'pointer', color: 'blue' }}>
                  {cond.isCustom ? 'Select' : 'Custom'}
                </button>
              </>
            )}

            {cond.type === 'chr' && (
               <select 
                 value={cond.value} 
                 onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
               >
                  {Object.entries(CHARACTERISTICS).map(([bit, name]) => (
                    <option key={bit} value={characteristicKeyword(name)}>{name}</option>
                  ))}
               </select>
            )}

            {['dport', 'sport', 'vlan', 'vlanpcp', 'vlandei'].includes(cond.type) && (
               <input 
                 type="number" 
                 value={cond.value} 
                 onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                 placeholder="Val"
                 style={{ width: '80px' }}
               />
            )}

            {['ztsrc', 'ztdest'].includes(cond.type) && (
               <input 
                 type="text" 
                 value={cond.value} 
                 onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                 placeholder="10-char ID"
                 maxLength={10}
                 style={{ width: '110px', fontFamily: 'monospace' }}
               />
            )}

            {['ipsrc', 'ipdest'].includes(cond.type) && (
               <input 
                 type="text" 
                 value={cond.value} 
                 onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                 placeholder="IP or CIDR"
                 style={{ width: '140px', fontFamily: 'monospace' }}
               />
            )}

            {['macsrc', 'macdest'].includes(cond.type) && (
               <input 
                 type="text" 
                 value={cond.value} 
                 onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                 placeholder="MAC Address"
                 style={{ width: '150px', fontFamily: 'monospace' }}
               />
            )}

            {TAG_CONDITIONS.includes(cond.type) && (
               <>
                 <input 
                   type="text" 
                   value={cond.id} 
                   onChange={(e) => updateCondition(cIndex, 'id', e.target.value)}
                   placeholder="Tag ID"
                   style={{ width: '80px' }}
                 />
                 <input 
                   type="text" 
                   value={cond.value} 
                   onChange={(e) => updateCondition(cIndex, 'value', e.target.value)}
                   placeholder="Value"
                   style={{ width: '80px' }}
                 />
               </>
            )}

            <button onClick={() => removeCondition(cIndex)} style={{ fontSize: '0.8em', marginLeft: 'auto' }}>❌</button>
          </div>
        ))}

        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.9em' }}>+ Add Condition:</span>
          <select 
            onChange={(e) => addCondition(e.target.value)}
            value=""
            style={{ padding: '4px' }}
          >
            <option value="" disabled>Select Type...</option>
            {CONDITION_TYPES.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default RuleBuilder;

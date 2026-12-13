// Turns the Visual Builder state into ZeroTier rule language.
// Kept free of React so test/builder.test.mjs can run every option through the compiler.
import { ETHERTYPES, IP_PROTOCOLS } from './constants.js';

// Display name -> compiler keyword, where lower-casing the name is not enough
const ETHERTYPE_KEYWORDS = {
  'Wake-on-LAN': 'wol',
  AppleTalk: 'atalk',
  'IPX (Type A)': 'ipx_a',
  'IPX (Type B)': 'ipx_b',
};
// "icmp" is a reserved word in the rule language
const PROTOCOL_KEYWORDS = { ICMP: 'icmp4' };

export const TAG_CONDITIONS = ['tand', 'tor', 'teq', 'tdiff', 'tseq', 'treq'];

export const ETHERTYPE_OPTIONS = Object.entries(ETHERTYPES).map(([code, name]) => ({
  value: ETHERTYPE_KEYWORDS[name] ?? name.toLowerCase(),
  label: `${name} (0x${Number(code).toString(16).padStart(4, '0')})`,
}));

export const PROTOCOL_OPTIONS = Object.entries(IP_PROTOCOLS).map(([code, name]) => ({
  value: PROTOCOL_KEYWORDS[name] ?? name.toLowerCase(),
  label: `${name} (${code})`,
}));

export const characteristicKeyword = (name) =>
  name.toLowerCase().replace(/\s+/g, name.startsWith('TCP') ? '_' : '');

export const generateRuleCode = (rule) => {
  let code = rule.action;
  if (rule.action === 'tee') {
    code += ` ${rule.teeLength || '-1'} ${rule.teeTarget || '0000000000'}`;
  }
  rule.conditions.forEach((cond, i) => {
    const logic = i === 0 ? '' : 'and ';
    const not = cond.not ? 'not ' : '';
    const value = TAG_CONDITIONS.includes(cond.type) ? `${cond.id} ${cond.value}` : cond.value;
    code += `\n  ${logic}${not}${cond.type} ${value}`;
  });
  // The compiler reads "accept;" as the start of a new block and then fails on the next
  // rule, so a rule without conditions needs a space before the semicolon.
  return rule.conditions.length === 0 ? `${code} ;` : `${code};`;
};

export const generateScript = ({ macros = [], capabilities = [], rules = [] }) => {
  let code = '';

  macros.forEach((macro) => {
    code += `macro ${macro.name || 'unnamed'}()\n`;
    macro.rules.forEach((rule) => {
      code += `  ${generateRuleCode(rule)}\n`;
    });
    code += ';\n\n';
  });

  capabilities.forEach((cap) => {
    code += `cap ${cap.name || 'unnamed'} id ${cap.id || '0'}\n`;
    (cap.includes || []).filter((inc) => inc.name).forEach(({ name }) => {
      code += `  include ${name}()\n`;
    });
    cap.rules.forEach((rule) => {
      code += `  ${generateRuleCode(rule)}\n`;
    });
    code += ';\n\n';
  });

  rules.forEach((rule) => {
    code += `${generateRuleCode(rule)}\n\n`;
  });

  return code;
};

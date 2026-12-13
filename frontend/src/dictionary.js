import { ETHERTYPES, IP_PROTOCOLS } from './constants';

export const CUSTOM_ETHERTYPES = {
  // Common mappings already in constants, but adding here for custom lookup if needed
  0x0800: 'IPv4',
  0x0806: 'ARP',
  0x86DD: 'IPv6',
  // Custom / ZeroTier specific
  0x6558: 'Transparent Ethernet Bridging',
  0x88CC: 'LLDP (Link Layer Discovery Protocol)',
};

export const CUSTOM_PROTOCOLS = {
  1: 'ICMP',
  6: 'TCP',
  17: 'UDP',
};

export const getCustomEtherType = (val) => {
  // Handle if val is string "0x..." or number
  const numVal = Number.parseInt(val);
  if (Number.isNaN(numVal)) return val;

  if (ETHERTYPES[numVal]) return ETHERTYPES[numVal];
  if (CUSTOM_ETHERTYPES[numVal]) return `${CUSTOM_ETHERTYPES[numVal]} (0x${numVal.toString(16)})`;
  return `0x${numVal.toString(16)}`;
};

export const getCustomProtocol = (val) => {
  const numVal = Number.parseInt(val);
  if (Number.isNaN(numVal)) return val;

  if (IP_PROTOCOLS[numVal]) return IP_PROTOCOLS[numVal];
  if (CUSTOM_PROTOCOLS[numVal]) return `${CUSTOM_PROTOCOLS[numVal]} (${numVal})`;
  return `${numVal}`;
};

export const getCustomPort = (val) => {
  return val.toString();
};

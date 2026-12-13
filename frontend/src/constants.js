/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Names and values taken from the ZeroTier rule compiler, (c) ZeroTier, Inc.
 * https://github.com/zerotier/ZeroTierOne/tree/dev/rule-compiler
 */

export const ETHERTYPES = {
  0x0800: 'IPv4',
  0x0806: 'ARP',
  0x0842: 'Wake-on-LAN',
  0x8035: 'RARP',
  0x86dd: 'IPv6',
  0x809b: 'AppleTalk',
  0x80f3: 'AARP',
  0x8137: 'IPX (Type A)',
  0x8138: 'IPX (Type B)',
};

export const IP_PROTOCOLS = {
  0x01: 'ICMP',
  0x02: 'IGMP',
  0x04: 'IPIP',
  0x06: 'TCP',
  0x08: 'EGP',
  0x09: 'IGP',
  0x11: 'UDP',
  0x1b: 'RDP',
  0x32: 'ESP',
  0x33: 'AH',
  0x3a: 'ICMPv6',
  0x73: 'L2TP',
  0x84: 'SCTP',
  0x88: 'UDPLite',
};

export const CHARACTERISTICS = {
  63: 'Inbound',
  62: 'Multicast',
  61: 'Broadcast',
  60: 'IP Auth',
  59: 'MAC Auth',
  0: 'TCP FIN',
  1: 'TCP SYN',
  2: 'TCP RST',
  3: 'TCP PSH',
  4: 'TCP ACK',
  5: 'TCP URG',
  6: 'TCP ECE',
  7: 'TCP CWR',
  8: 'TCP NS',
  9: 'TCP RS2',
  10: 'TCP RS1',
  11: 'TCP RS0',
};

export const KEYWORDS = [
  'accept', 'drop', 'break', 'tee',
  'and', 'or', 'not',
  'ethertype', 'ipprotocol', 'ipsrc', 'ipdest', 
  'sport', 'dport', 'chr', 'framesize', 
  'macsrc', 'macdest', 'tag', 'cap', 'macro', 'include'
];

export const CONSTANTS = {
  'ipv4': 0x0800,
  'arp': 0x0806,
  'ipv6': 0x86dd,
  'icmp': 1,
  'tcp': 6,
  'udp': 17,
  'ipauth': 60,
  'macauth': 59,
  'inbound': 63,
  'multicast': 62,
  'broadcast': 61,
  'tcp_fin': 0,
  'tcp_syn': 1,
  'tcp_rst': 2,
  'tcp_psh': 3,
  'tcp_ack': 4,
  'tcp_urg': 5,
  'tcp_ece': 6,
  'tcp_cwr': 7,
  'tcp_ns': 8,
  'tcp_rs2': 9,
  'tcp_rs1': 10,
  'tcp_rs0': 11
};

export const getEtherType = (val) => ETHERTYPES[val] || `0x${val.toString(16)}`;
export const getProtocol = (val) => IP_PROTOCOLS[val] || val;
export const getCharacteristic = (bit) => CHARACTERISTICS[bit] || `Bit ${bit}`;

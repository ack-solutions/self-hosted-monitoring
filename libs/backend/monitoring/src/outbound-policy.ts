import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';

export type BlockReason =
  'invalid_url' | 'unsupported_scheme' | 'credentials_in_url' | 'blocked_address';

export class OutboundPolicyError extends Error {
  constructor(
    readonly reason: BlockReason,
    message: string,
  ) {
    super(message);
    this.name = 'OutboundPolicyError';
  }
}

type Cidr = [ipaddr.IPv4 | ipaddr.IPv6, number];

const ALWAYS_BLOCKED: Cidr[] = [
  ipaddr.parseCIDR('169.254.169.254/32'),
  ipaddr.parseCIDR('100.100.100.200/32'),
  ipaddr.parseCIDR('fd00:ec2::254/128'),
];

export function parseAllowedCidrs(value: string | undefined): Cidr[] {
  if (!value || value.trim() === '') return [];
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      try {
        return ipaddr.parseCIDR(entry);
      } catch {
        throw new Error(`Invalid CIDR in OUTBOUND_ALLOWED_CIDRS: "${entry}"`);
      }
    });
}

function matchesAny(address: ipaddr.IPv4 | ipaddr.IPv6, ranges: Cidr[]): boolean {
  return ranges.some(
    ([range, bits]) => address.kind() === range.kind() && address.match(range, bits),
  );
}

export class OutboundPolicy {
  constructor(private readonly allowedCidrs: Cidr[] = []) {}

  isAddressAllowed(address: string): boolean {
    if (!ipaddr.isValid(address)) return false;
    const parsed = ipaddr.process(address);
    if (matchesAny(parsed, ALWAYS_BLOCKED)) return false;
    if (matchesAny(parsed, this.allowedCidrs)) return true;
    return parsed.range() === 'unicast';
  }

  assertUrlAllowed(rawUrl: string): URL {
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new OutboundPolicyError('invalid_url', 'The URL is not valid.');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new OutboundPolicyError(
        'unsupported_scheme',
        'Only HTTP and HTTPS URLs are supported.',
      );
    }
    if (url.username !== '' || url.password !== '') {
      throw new OutboundPolicyError(
        'credentials_in_url',
        'URLs must not contain a user name or password.',
      );
    }
    const host = stripBrackets(url.hostname);
    if (host === '') {
      throw new OutboundPolicyError('invalid_url', 'The URL must include a host name.');
    }
    if (isIP(host) !== 0 && !this.isAddressAllowed(host)) {
      throw blockedAddressError();
    }
    return url;
  }

  async assertDestinationAllowed(rawUrl: string): Promise<URL> {
    const url = this.assertUrlAllowed(rawUrl);
    const host = stripBrackets(url.hostname);
    if (isIP(host) !== 0) return url;
    let addresses: { address: string }[];
    try {
      addresses = await dnsLookup(host, { all: true });
    } catch {
      return url;
    }
    if (addresses.some(({ address }) => !this.isAddressAllowed(address))) {
      throw blockedAddressError();
    }
    return url;
  }
}

export function blockedAddressError(): OutboundPolicyError {
  return new OutboundPolicyError(
    'blocked_address',
    'The destination resolves to a private or reserved network address, which is not allowed.',
  );
}

export function stripBrackets(hostname: string): string {
  return hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
}

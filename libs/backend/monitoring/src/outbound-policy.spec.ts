import { OutboundPolicy, OutboundPolicyError, parseAllowedCidrs } from './outbound-policy.js';

describe('OutboundPolicy', () => {
  const policy = new OutboundPolicy();

  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '255.255.255.255',
    '224.0.0.1',
    '::1',
    '::',
    'fe80::1',
    'fc00::1',
    'fd00:ec2::254',
    '::ffff:127.0.0.1',
    '::ffff:10.0.0.1',
    '64:ff9b::a00:1',
    '2002:7f00:1::',
  ])('blocks the special-purpose address %s', (address) => {
    expect(policy.isAddressAllowed(address)).toBe(false);
  });

  it.each(['93.184.215.14', '1.1.1.1', '2606:4700:4700::1111'])(
    'allows the public address %s',
    (address) => {
      expect(policy.isAddressAllowed(address)).toBe(true);
    },
  );

  it('rejects values that are not IP addresses', () => {
    expect(policy.isAddressAllowed('example.com')).toBe(false);
  });

  it('allows private ranges only when they are explicitly listed', () => {
    const allowLoopback = new OutboundPolicy(parseAllowedCidrs('127.0.0.1/32, 10.0.0.0/8'));
    expect(allowLoopback.isAddressAllowed('127.0.0.1')).toBe(true);
    expect(allowLoopback.isAddressAllowed('10.20.30.40')).toBe(true);
    expect(allowLoopback.isAddressAllowed('127.0.0.2')).toBe(false);
    expect(allowLoopback.isAddressAllowed('192.168.0.1')).toBe(false);
  });

  it('always blocks cloud metadata addresses, even when allowlisted', () => {
    const permissive = new OutboundPolicy(parseAllowedCidrs('169.254.0.0/16'));
    expect(permissive.isAddressAllowed('169.254.169.254')).toBe(false);
    expect(permissive.isAddressAllowed('169.254.1.1')).toBe(true);
  });

  it('rejects an invalid CIDR configuration', () => {
    expect(() => parseAllowedCidrs('10.0.0.0/99')).toThrow(/Invalid CIDR/);
  });

  describe('assertUrlAllowed', () => {
    const reasonFor = (url: string) => {
      try {
        policy.assertUrlAllowed(url);
        return 'allowed';
      } catch (error) {
        return (error as OutboundPolicyError).reason;
      }
    };

    it('accepts HTTP and HTTPS URLs with public hosts', () => {
      expect(reasonFor('https://example.com/health')).toBe('allowed');
      expect(reasonFor('http://example.com:8080/')).toBe('allowed');
    });

    it('rejects other schemes, embedded credentials and malformed URLs', () => {
      expect(reasonFor('ftp://example.com')).toBe('unsupported_scheme');
      expect(reasonFor('file:///etc/passwd')).toBe('unsupported_scheme');
      expect(reasonFor('https://user:secret@example.com')).toBe('credentials_in_url');
      expect(reasonFor('not a url')).toBe('invalid_url');
    });

    it('rejects literal private addresses, including alternative notations', () => {
      expect(reasonFor('http://127.0.0.1/')).toBe('blocked_address');
      expect(reasonFor('http://[::1]:3000/')).toBe('blocked_address');
      expect(reasonFor('http://0x7f000001/')).toBe('blocked_address');
      expect(reasonFor('http://2130706433/')).toBe('blocked_address');
      expect(reasonFor('http://169.254.169.254/latest/meta-data')).toBe('blocked_address');
    });
  });

  describe('assertDestinationAllowed', () => {
    it('rejects host names that resolve to a blocked address', async () => {
      await expect(policy.assertDestinationAllowed('http://localhost:3000/')).rejects.toMatchObject(
        {
          reason: 'blocked_address',
        },
      );
    });

    it('accepts names that cannot be resolved yet', async () => {
      await expect(
        policy.assertDestinationAllowed('https://does-not-exist.invalid/'),
      ).resolves.toBeInstanceOf(URL);
    });
  });
});

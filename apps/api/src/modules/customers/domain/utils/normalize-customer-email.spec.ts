import { describe, expect, it } from 'vitest';
import { normalizeCustomerEmail } from './normalize-customer-email.js';

describe('normalizeCustomerEmail', () => {
  it('trims and lowercases the email identity key', () => {
    expect(normalizeCustomerEmail('  Ana@Mail.COM ')).toBe('ana@mail.com');
  });
});

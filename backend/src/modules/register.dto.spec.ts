import 'reflect-metadata';
import { validate } from 'class-validator';
import { RegisterDto } from './dto/register.dto';

describe('RegisterDto', () => {
  it('requires confirmation passwords for customer and seller registrations', async () => {
    const customer = Object.assign(new RegisterDto(), { role: 'customer' });
    const seller = Object.assign(new RegisterDto(), { role: 'seller' });

    expect((await validate(customer)).some((error) => error.property === 'confirmPassword')).toBe(true);
    expect((await validate(seller)).some((error) => error.property === 'confirmPassword')).toBe(true);
  });

  it('requires seller signature data and reference', async () => {
    const seller = Object.assign(new RegisterDto(), { role: 'seller' });
    const errors = await validate(seller);

    expect(errors.some((error) => error.property === 'signatureReference')).toBe(true);
    expect(errors.some((error) => error.property === 'signatureData')).toBe(true);
  });

  it('requires terms and privacy acceptance for registration', async () => {
    const customer = Object.assign(new RegisterDto(), {
      role: 'customer',
    });
    expect((await validate(customer)).some((error) => error.property === 'policyAccepted')).toBe(true);
  });
});

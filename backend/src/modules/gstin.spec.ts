import 'reflect-metadata';
import { validate } from 'class-validator';
import { RegisterDto } from './dto/register.dto';
import { isValidGstin } from './gstin';

describe('isValidGstin', () => {
  it('accepts structurally valid GSTINs with a correct checksum', () => {
    expect(isValidGstin('29AAAAA0000A1ZY')).toBe(true);
    expect(isValidGstin('27AAPFU0939F1ZV')).toBe(true);
    expect(isValidGstin('27aapfu0939f1zv')).toBe(true);
  });

  it('rejects invalid formats and checksums', () => {
    expect(isValidGstin('')).toBe(false);
    expect(isValidGstin('29ABCDE1234F1Z3X')).toBe(false);
    expect(isValidGstin('29AAAAA0000A1Z4')).toBe(false);
  });

  it('requires GSTIN format only for GST-registered sellers', async () => {
    const enrolledSeller = Object.assign(new RegisterDto(), {
      role: 'seller',
      gstStatus: 'gst_enrolment',
      gstNumber: 'not-a-gstin',
    });
    const registeredSeller = Object.assign(new RegisterDto(), {
      role: 'seller',
      gstStatus: 'gst_registered',
      gstNumber: 'not-a-gstin',
    });

    expect((await validate(enrolledSeller)).some((error) => error.property === 'gstNumber')).toBe(false);
    expect((await validate(registeredSeller)).some((error) => error.property === 'gstNumber')).toBe(true);
  });

});

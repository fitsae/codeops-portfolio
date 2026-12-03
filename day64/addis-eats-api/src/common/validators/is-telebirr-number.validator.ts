import { registerDecorator, type ValidationOptions } from 'class-validator';

// Accepts 0911234567 or +251911234567. Telebirr numbers start with 09 after the country code.
const TELEBIRR = /^(\+251|0)9\d{8}$/;

export function IsTeleBirrNumber(
  options?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isTeleBirrNumber',
      target: target.constructor,
      propertyName: String(propertyName),
      options: {
        message:
          'phone must be a Telebirr number like 0911234567 or +251911234567',
        ...options,
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && TELEBIRR.test(value);
        },
      },
    });
  };
}

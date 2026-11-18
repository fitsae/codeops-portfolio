import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

/**
 * TeleBirr is Ethiopia's mobile-money wallet. Numbers are Ethiopian
 * mobile numbers in the form 09XXXXXXXX — 10 digits, starting with 09.
 *
 * The decorator accepts any string that matches that shape. It rejects:
 *  - numbers or other non-string types
 *  - country-code prefixed numbers (+2519...)
 *  - short or long numbers
 *  - numbers with separators (spaces, dashes)
 *
 * The message is written so a customer knows exactly what to type.
 */
export function IsTeleBirrNumber(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isTeleBirrNumber',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') return false;
          return /^09\d{8}$/.test(value);
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must be a TeleBirr mobile number in the format 09XXXXXXXX (10 digits)`;
        },
      },
    });
  };
}

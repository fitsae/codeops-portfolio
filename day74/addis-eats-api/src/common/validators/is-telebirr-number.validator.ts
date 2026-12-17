import {
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

/**
 * Accepts Ethiopian mobile numbers in either +2519xxxxxxxx or 09xxxxxxxx form.
 * Rejects anything else. Message names the property so a caller can act on it.
 */
export function IsTeleBirrNumber(
  options?: ValidationOptions,
): PropertyDecorator {
  return function (object: object, propertyName: string | symbol): void {
    registerDecorator({
      name: 'isTeleBirrNumber',
      target: object.constructor,
      propertyName: propertyName as string,
      options,
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && /^(?:\+251|0)9\d{8}$/.test(value);
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must be a TeleBirr number like +251912345678 or 0912345678`;
        },
      },
    });
  };
}

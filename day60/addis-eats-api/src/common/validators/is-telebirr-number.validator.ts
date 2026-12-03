import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

// Accepts Ethiopian Telebirr numbers: 09XXXXXXXX or 2519XXXXXXXX
const TELEBIRR_REGEX = /^(09\d{8}|2519\d{8})$/;

export function IsTelebirrNumber(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isTelebirrNumber',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          return typeof value === 'string' && TELEBIRR_REGEX.test(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid Telebirr number (09XXXXXXXX or 2519XXXXXXXX)`;
        },
      },
    });
  };
}

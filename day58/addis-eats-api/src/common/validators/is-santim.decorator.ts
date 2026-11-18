import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

const MIN_SANTIM = 0;
const MAX_SANTIM = 500_000; // 5,000 Birr — generous ceiling for a food order

/**
 * Santim is the Ethiopian currency subunit: 1 Birr = 100 santim.
 * All money in this API is expressed as integer santim to avoid
 * floating-point rounding.
 *
 * The decorator rejects:
 *  - non-numbers
 *  - non-integers (1.5 santim is meaningless)
 *  - negative values
 *  - values over MAX_SANTIM
 */
export function IsSantim(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isSantim',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'number') return false;
          if (!Number.isInteger(value)) return false;
          if (value < MIN_SANTIM) return false;
          if (value > MAX_SANTIM) return false;
          return true;
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must be a whole number of santim between ${MIN_SANTIM} and ${MAX_SANTIM}`;
        },
      },
    });
  };
}

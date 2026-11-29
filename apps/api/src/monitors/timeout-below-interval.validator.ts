import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

export function TimeoutBelowInterval(intervalProperty: string, options?: ValidationOptions) {
  return (target: object, propertyName: string) => {
    registerDecorator({
      name: 'timeoutBelowInterval',
      target: target.constructor,
      propertyName,
      constraints: [intervalProperty],
      options: { message: 'The timeout must be shorter than the check interval.', ...options },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const interval = (args.object as Record<string, unknown>)[args.constraints[0] as string];
          if (typeof value !== 'number' || typeof interval !== 'number') return true;
          return value < interval * 1000;
        },
      },
    });
  };
}

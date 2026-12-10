import { ValidationOptions, registerDecorator } from 'class-validator';

/** Fecha YYYY-MM-DD existente en el calendario. */
export function IsDateOnly(options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isDateOnly',
      target: object.constructor,
      propertyName,
      options: { message: `${propertyName} debe ser una fecha válida con formato YYYY-MM-DD.`, ...options },
      validator: {
        validate: (v: unknown) =>
          typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v,
      },
    });
}

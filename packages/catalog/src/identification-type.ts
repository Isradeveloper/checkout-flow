export const IdentificationTypeCode = {
  CC: 'CC',
  CE: 'CE',
  NIT: 'NIT',
  PP: 'PP',
} as const;

export type IdentificationTypeCode =
  (typeof IdentificationTypeCode)[keyof typeof IdentificationTypeCode];

export const IDENTIFICATION_TYPES = [
  {
    code: IdentificationTypeCode.CC,
    name: 'Cédula de Ciudadanía',
  },
  {
    code: IdentificationTypeCode.CE,
    name: 'Cédula de Extranjería',
  },
  {
    code: IdentificationTypeCode.NIT,
    name: 'NIT',
  },
  {
    code: IdentificationTypeCode.PP,
    name: 'Pasaporte',
  },
] as const;

export function isIdentificationTypeCode(
  value: string,
): value is IdentificationTypeCode {
  return Object.values(IdentificationTypeCode).includes(
    value as IdentificationTypeCode,
  );
}

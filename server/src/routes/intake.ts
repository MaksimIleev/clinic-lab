import { Router } from 'express';
import type { Pool, ResultSetHeader } from 'mysql2/promise';
import { z } from 'zod';
import { isRealDate, sendValidationError } from './validation.js';

export const SEX_VALUES = ['female', 'male', 'other', 'prefer_not_to_say'] as const;
export const INSURANCE_VALUES = ['none', 'fake_health_plus', 'demo_mutual', 'sample_care'] as const;

export type IntakeInput = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: (typeof SEX_VALUES)[number];
  email?: string;
  phone?: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
  insuranceProvider?: (typeof INSURANCE_VALUES)[number];
  allergies?: string;
  consentTreatment: true;
};

const required = (what: string) => ({ error: `${what} is required` });
const name = (what: string) => z.string(required(what)).trim().min(1, `${what} is required`).max(100, 'At most 100 characters');
const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`).optional();

const IntakeSchema = z.object({
  firstName: name('First name'),
  lastName: name('Last name'),
  dateOfBirth: z
    .string(required('Date of birth'))
    .regex(/^(\d{4})-(\d{2})-(\d{2})$/, 'Use the format YYYY-MM-DD')
    .refine((s) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); // refinements still run after a regex failure
      return !!m && isRealDate(Number(m[1]), Number(m[2]), Number(m[3]));
    }, 'Not a real date')
    .refine((s) => s <= new Date().toISOString().slice(0, 10), 'Cannot be in the future'),
  sex: z.enum(SEX_VALUES, required('Sex')),
  email: z
    .string()
    .trim()
    .max(255, 'At most 255 characters')
    .refine((s) => s === '' || z.email().safeParse(s).success, 'Not a valid email address')
    .optional(),
  phone: z
    .string()
    .trim()
    .max(20, 'At most 20 characters')
    .regex(/^[0-9+\-() ]*$/, 'Use digits, spaces and + - ( ) only')
    .optional(),
  addressLine: optionalText(255),
  city: optionalText(100),
  postalCode: optionalText(20),
  insuranceProvider: z.union([z.enum(INSURANCE_VALUES), z.literal('')]).optional(),
  allergies: optionalText(5000),
  consentTreatment: z.literal(true, required('Consent')),
});

const DUPLICATE_EMAIL = 'A patient with this email already exists';

// POST /intake → 201 { patientId, intakeId } | 400 validation | 409 duplicate email.
// Creates the patients row and the intake_forms row in one transaction.
export function intakeRouter(pool: Pool): Router {
  const router = Router();
  router.post('/intake', async (req, res) => {
    const parsed = IntakeSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed.error);
    const d = parsed.data;
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- '' means "not entered": store NULL (|| on purpose)
    const orNull = (s: string | undefined) => s || null;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [patient] = await conn.execute<ResultSetHeader>(
        'INSERT INTO patients (first_name, last_name, date_of_birth, email, phone) VALUES (?, ?, ?, ?, ?)',
        [d.firstName, d.lastName, d.dateOfBirth, orNull(d.email), orNull(d.phone)],
      );
      const [intake] = await conn.execute<ResultSetHeader>(
        `INSERT INTO intake_forms (patient_id, sex, address_line, city, postal_code, insurance_provider, allergies, consent_treatment)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [patient.insertId, d.sex, orNull(d.addressLine), orNull(d.city), orNull(d.postalCode), orNull(d.insuranceProvider), orNull(d.allergies)],
      );
      await conn.commit();
      res.status(201).json({ patientId: patient.insertId, intakeId: intake.insertId });
    } catch (err) {
      await conn.rollback();
      if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
        return void res.status(409).json({ error: DUPLICATE_EMAIL, fields: { email: DUPLICATE_EMAIL } });
      }
      throw err;
    } finally {
      conn.release();
    }
  });
  return router;
}

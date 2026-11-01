import type { Locator, Page } from '@playwright/test';
import { intakeErrorId, TID, type IntakeField } from '../../../client/src/testids';

export type IntakeData = {
  firstName: string;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  sex: 'female' | 'male' | 'other' | 'prefer_not_to_say';
  email?: string;
  phone?: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
  insuranceProvider?: 'none' | 'fake_health_plus' | 'demo_mutual' | 'sample_care';
  allergies?: string;
  consent?: boolean; // defaults to true
};

const SEX_IDS = {
  female: TID.intake.sexFemale,
  male: TID.intake.sexMale,
  other: TID.intake.sexOther,
  prefer_not_to_say: TID.intake.sexUndisclosed,
} as const;

export class IntakePage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/#/intake');
  }

  // Fills every field that is provided; optional fields that are left out stay empty.
  async fill(data: IntakeData): Promise<void> {
    const by = (id: string) => this.page.getByTestId(id);
    await by(TID.intake.firstName).fill(data.firstName);
    await by(TID.intake.lastName).fill(data.lastName);
    await by(TID.intake.dateOfBirth).fill(data.dateOfBirth);
    await by(SEX_IDS[data.sex]).check();
    if (data.email) await by(TID.intake.email).fill(data.email);
    if (data.phone) await by(TID.intake.phone).fill(data.phone);
    if (data.addressLine) await by(TID.intake.addressLine).fill(data.addressLine);
    if (data.city) await by(TID.intake.city).fill(data.city);
    if (data.postalCode) await by(TID.intake.postalCode).fill(data.postalCode);
    if (data.insuranceProvider) await by(TID.intake.insuranceProvider).selectOption(data.insuranceProvider);
    if (data.allergies) await by(TID.intake.allergies).fill(data.allergies);
    if (data.consent ?? true) await by(TID.intake.consentTreatment).check();
  }

  async submit(): Promise<void> {
    await this.page.getByTestId(TID.intake.submit).click();
  }

  fieldError(field: IntakeField): Locator {
    return this.page.getByTestId(intakeErrorId(field));
  }

  success(): Locator {
    return this.page.getByTestId(TID.intake.success);
  }

  error(): Locator {
    return this.page.getByTestId(TID.intake.error);
  }
}

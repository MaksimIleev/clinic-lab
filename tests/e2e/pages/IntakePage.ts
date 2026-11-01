import type { Locator, Page } from '@playwright/test';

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

export type IntakeField =
  | 'firstName' | 'lastName' | 'dateOfBirth' | 'sex' | 'email' | 'phone' | 'addressLine'
  | 'city' | 'postalCode' | 'insuranceProvider' | 'allergies' | 'consentTreatment';

export class IntakePage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly dateOfBirth: Locator;
  readonly sex: Record<IntakeData['sex'], Locator>;
  readonly email: Locator;
  readonly phone: Locator;
  readonly addressLine: Locator;
  readonly city: Locator;
  readonly postalCode: Locator;
  readonly insuranceProvider: Locator;
  readonly allergies: Locator;
  readonly consent: Locator;
  readonly submitButton: Locator;
  readonly success: Locator;
  readonly error: Locator;
  readonly fieldErrors: Record<IntakeField, Locator>;

  constructor(private readonly page: Page) {
    this.firstName = page.getByTestId('intake-first-name');
    this.lastName = page.getByTestId('intake-last-name');
    this.dateOfBirth = page.getByTestId('intake-dob');
    this.sex = {
      female: page.getByTestId('intake-sex-female'),
      male: page.getByTestId('intake-sex-male'),
      other: page.getByTestId('intake-sex-other'),
      prefer_not_to_say: page.getByTestId('intake-sex-undisclosed'),
    };
    this.email = page.getByTestId('intake-email');
    this.phone = page.getByTestId('intake-phone');
    this.addressLine = page.getByTestId('intake-address');
    this.city = page.getByTestId('intake-city');
    this.postalCode = page.getByTestId('intake-postal-code');
    this.insuranceProvider = page.getByTestId('intake-insurance');
    this.allergies = page.getByTestId('intake-allergies');
    this.consent = page.getByTestId('intake-consent');
    this.submitButton = page.getByTestId('intake-submit');
    this.success = page.getByTestId('intake-success');
    this.error = page.getByTestId('intake-error');
    this.fieldErrors = {
      firstName: page.getByTestId('intake-error-first-name'),
      lastName: page.getByTestId('intake-error-last-name'),
      dateOfBirth: page.getByTestId('intake-error-date-of-birth'),
      sex: page.getByTestId('intake-error-sex'),
      email: page.getByTestId('intake-error-email'),
      phone: page.getByTestId('intake-error-phone'),
      addressLine: page.getByTestId('intake-error-address-line'),
      city: page.getByTestId('intake-error-city'),
      postalCode: page.getByTestId('intake-error-postal-code'),
      insuranceProvider: page.getByTestId('intake-error-insurance-provider'),
      allergies: page.getByTestId('intake-error-allergies'),
      consentTreatment: page.getByTestId('intake-error-consent-treatment'),
    };
  }

  async goto(): Promise<void> {
    await this.page.goto('/#/intake');
  }

  // Fills every field that is provided; optional fields that are left out stay empty.
  async fill(data: IntakeData): Promise<void> {
    await this.firstName.fill(data.firstName);
    await this.lastName.fill(data.lastName);
    await this.dateOfBirth.fill(data.dateOfBirth);
    await this.sex[data.sex].check();
    if (data.email) await this.email.fill(data.email);
    if (data.phone) await this.phone.fill(data.phone);
    if (data.addressLine) await this.addressLine.fill(data.addressLine);
    if (data.city) await this.city.fill(data.city);
    if (data.postalCode) await this.postalCode.fill(data.postalCode);
    if (data.insuranceProvider) await this.insuranceProvider.selectOption(data.insuranceProvider);
    if (data.allergies) await this.allergies.fill(data.allergies);
    if (data.consent ?? true) await this.consent.check();
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}

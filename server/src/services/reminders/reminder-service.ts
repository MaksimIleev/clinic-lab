export class ReminderService {
  private sent: string[] = [];
  constructor(private clinicName: string) {}

  // regular method
  send(patientName: string) {
    this.sent.push(`${this.clinicName}: reminder for ${patientName}`);
  }

  // arrow function stored as a property
  sendArrow = (patientName: string) => {
    this.sent.push(`${this.clinicName}: reminder for ${patientName}`);
  };

  count() { return this.sent.length; }
}
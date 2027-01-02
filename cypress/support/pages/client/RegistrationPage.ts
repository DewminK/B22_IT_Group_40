import { BasePage } from "../common/BasePage";

const FIELD_ID: Record<string, string> = {
  "Full Name": "fullName",
  Email: "email",
  Username: "username",
  Password: "password",
  "Confirm Password": "confirmPassword",
};

class RegistrationPage extends BasePage {
  readonly fieldLabels = Object.keys(FIELD_ID);

  logo() { return cy.get('[data-testid="register-logo"]'); }
  brandName() { return cy.get('[data-testid="brand-name"]'); }
  title() { return cy.get('[data-testid="register-title"]'); }
  labels() { return cy.get("#register-form label.form-label"); }
  submitButton() { return cy.get('[data-testid="register-submit"]'); }

  fieldId(label: string): string {
    const id = FIELD_ID[label];
    if (!id) throw new Error(`Unknown registration field "${label}"`);
    return id;
  }

  field(label: string) { return cy.get(`#${this.fieldId(label)}`); }
  fieldMessage(label: string) { return this.field(label).parent().find(".invalid-feedback"); }
  fieldHint(label: string) { return this.field(label).parent().find(".form-text"); }

  readLabel($label: JQuery<HTMLElement>): { text: string; mark: string; fieldId: string | undefined } {
    return {
      text: $label.clone().children().remove().end().text().trim(),
      mark: $label.find("span.text-danger").text(),
      fieldId: $label.attr("for"),
    };
  }

  enter(label: string, value: string, options?: Partial<Cypress.TypeOptions>): void {
    this.field(label).clear();
    if (value) this.field(label).type(value, options);
  }
}

export const registrationPage = new RegistrationPage("/client/register");

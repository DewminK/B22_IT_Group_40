import { BasePage } from "./BasePage";

const FIELDS: Record<string, { input: string; error: string }> = {
  Username: { input: '[data-testid="login-username"]', error: '[data-testid="login-username-error"]' },
  Password: { input: '[data-testid="login-password"]', error: '[data-testid="login-password-error"]' },
};

const ALERT = '[data-testid="login-alert"]';

function field(label: string): { input: string; error: string } {
  const found = FIELDS[label];
  if (!found) throw new Error(`Unknown login field "${label}" (use Username or Password)`);
  return found;
}

class LoginPage extends BasePage {
  form() { return cy.get('[data-testid="login-form"]'); }
  logo() { return cy.get('[data-testid="login-logo"]'); }
  title() { return cy.get('[data-testid="login-title"]'); }
  input(label: string) { return cy.get(field(label).input); }
  error(label: string) { return cy.get(field(label).error); }
  submitButton() { return cy.get('[data-testid="login-submit"]'); }
  alert() { return cy.get(ALERT); }
  alertText() { return cy.get(`${ALERT} .alert-text`); }

  logIn(username: string, password: string): void {
    this.input("Username").type(username);
    this.input("Password").type(password, { log: false });
    this.submitButton().click();
  }
}

export const adminLoginPage = new LoginPage("/admin/login");
export const clientLoginPage = new LoginPage("/client/login");

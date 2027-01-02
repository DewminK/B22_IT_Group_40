/**
 * Member 6 (224242V): Admin login page (TC-AUTH-UI-01..03).
 * The Admin username and password come from cypress.env.json: write {adminUsername} and {adminPassword}
 * in a feature file where the real value is needed.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { withEnvValues } from "../../users";

/** Bootstrap's red for invalid fields (#dc3545), the same colour the registration page checks. */
const RED = "rgb(220, 53, 69)";

const FIELDS: Record<string, { input: string; error: string }> = {
  Username: { input: '[data-testid="login-username"]', error: '[data-testid="login-username-error"]' },
  Password: { input: '[data-testid="login-password"]', error: '[data-testid="login-password-error"]' },
};

function field(label: string) {
  const found = FIELDS[label];
  if (!found) throw new Error(`Unknown login field "${label}" (use Username or Password)`);
  return found;
}

Given("the Admin opens the Admin login page", () => {
  cy.visit("/admin/login");
  cy.get('[data-testid="login-form"]').should("be.visible");
});

When("the Admin enters {string} in the login {string} field", (value: string, label: string) => {
  withEnvValues(value).then((text) => {
    // The password is typed without logging, so it never shows in the command log or a video.
    cy.get(field(label).input).clear().type(text, { log: label !== "Password" });
  });
});

When("the Admin leaves both login fields empty", () => {
  cy.get(field("Username").input).should("have.value", "");
  cy.get(field("Password").input).should("have.value", "");
});

When("the Admin clicks the Login button", () => {
  cy.get('[data-testid="login-submit"]').click();
});

Then("the login {string} field masks the characters", (label: string) => {
  cy.get(field(label).input).should("have.attr", "type", "password").and("not.have.value", "");
});

Then("the Dashboard is loaded", () => {
  cy.get('[data-testid="page-title"]').should("have.text", "Dashboard");
  // Every card has replaced its "…" placeholder with a number once the summary has loaded.
  cy.get('[data-testid="dashboard-total-plants"]').invoke("text").should("match", /^[\d,]+$/);
});

Then("the Admin stays on the Admin login page", () => {
  cy.location("pathname").should("eq", "/admin/login");
  cy.get('[data-testid="login-form"]').should("be.visible");
});

Then("these messages are displayed in red below the login fields:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, message]) => {
    cy.get(field(label).input).should("have.class", "is-invalid");
    cy.get(field(label).error).should("be.visible").and("have.css", "color", RED).and("have.text", message);
  });
});

Then("the login page shows the message {string}", (message: string) => {
  cy.get('[data-testid="login-alert"] .alert-text').should("be.visible").and("have.text", message);
});

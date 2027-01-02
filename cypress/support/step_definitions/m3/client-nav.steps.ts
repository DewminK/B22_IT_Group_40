/** Client App header navigation (TC-NAV-UI-01 and TC-NAV-UI-02). */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";

const HEADER = "header.client-navbar";

const LINKS: Record<string, string> = {
  "QA Training App": `${HEADER} .navbar-brand`,
  Plants: '[data-testid="header-plants"]',
  Login: '[data-testid="header-login"]',
  Register: '[data-testid="header-register"]',
  "My Purchases": '[data-testid="header-my-purchases"]',
  Logout: '[data-testid="header-logout"]',
};

function link(name: string): string {
  const selector = LINKS[name];
  if (!selector) throw new Error(`Unknown Client header link "${name}"`);
  return selector;
}

// "the Admin opens {string}" is the Admin wording; Guests and Clients use this one.
When("the user opens {string}", (path: string) => {
  cy.visit(path);
});

When("the Client logs in through the Client login page", () => {
  cy.env(["clientUsername", "clientPassword"], { log: false }).then((values) => {
    const { clientUsername, clientPassword } = values as { clientUsername?: string; clientPassword?: string };
    if (!clientUsername || !clientPassword) {
      throw new Error("Add clientUsername and clientPassword to cypress.env.json");
    }
    cy.wrap(clientUsername, { log: false }).as("clientUsername");
    cy.visit("/client/login");
    cy.get('[data-testid="login-username"]').type(clientUsername);
    cy.get('[data-testid="login-password"]').type(clientPassword, { log: false });
    cy.get('[data-testid="login-submit"]').click();
  });
});

Then("the Client header shows the Login and Register links", () => {
  cy.get(HEADER).should("be.visible");
  cy.get(link("Login")).should("be.visible").and("contain.text", "Login");
  cy.get(link("Register")).should("be.visible").and("contain.text", "Register");
  cy.get(link("Logout")).should("not.exist");
});

Then("the Client header shows the username, My Purchases and Logout", () => {
  cy.get<string>("@clientUsername").then((username) => {
    cy.get('[data-testid="header-username"]').should("have.text", username);
  });
  cy.get(link("My Purchases")).should("be.visible");
  cy.get(link("Logout")).should("be.visible");
  cy.get(link("Login")).should("not.exist");
});

Then("the user clicks {string} in the Client header", (name: string) => {
  cy.get(link(name)).should("be.visible").click();
});

Then("the {string} link is highlighted in the Client header", (name: string) => {
  cy.get(`${HEADER} .nav-link.active`).should("have.length", 1);
  cy.get(link(name)).should("have.class", "active").and("have.attr", "aria-current", "page");
});

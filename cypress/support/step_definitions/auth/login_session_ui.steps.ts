/**
 * Member 6 (224242V): TC-LOGIN-UI-04 and TC-SESS-UI-03.
 * These two are written from the reproduction steps of BUG-LOGIN-UI-001 and BUG-SESS-UI-001
 * (they are not in the v0.1 test sheet).
 */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";

const ADMIN_SESSION_KEY = "qa.admin.session";

// ---------------------------------------------------------------- TC-LOGIN-UI-04: returnTo

Given("a Guest opens the Client login page with the returnTo value {string}", (returnTo: string) => {
  cy.visit(`/client/login?returnTo=${encodeURIComponent(returnTo)}`);
  cy.get('[data-testid="login-form"]').should("be.visible");
});

When("the Client logs in with the saved Client account", () => {
  cy.env(["clientUsername", "clientPassword"], { log: false }).then(({ clientUsername, clientPassword }) => {
    cy.get('[data-testid="login-username"]').type(clientUsername);
    cy.get('[data-testid="login-password"]').type(clientPassword, { log: false });
  });
  cy.get('[data-testid="login-submit"]').click();
});

Then("the Client is taken to {string} inside the Client App", (path: string) => {
  // The page has to settle on a page of the Client App; a redirect to /admin/login fails here.
  cy.location("pathname").should("eq", path);
  cy.get('[data-testid="header-username"]').should("be.visible");
});

// ---------------------------------------------------------------- TC-SESS-UI-03: logout in another tab

Given("the Users page is open in tab A", () => {
  cy.visit("/admin/users");
  cy.get('[data-testid="list-summary"]').invoke("text").should("match", /^Showing /);
});

// Cypress cannot drive two browser tabs. Tab B's Logout does two things: it ends the token on the server and
// clears the saved session in localStorage, which both tabs share. Tab A's page stays open and is not told.
When("the Admin logs out in tab B", () => {
  cy.window().then((win) => {
    const saved = JSON.parse(win.localStorage.getItem(ADMIN_SESSION_KEY) ?? "null") as { token?: string } | null;
    expect(saved?.token, "saved Admin session").to.be.a("string");
    cy.request({
      method: "POST",
      url: "/api/admin/auth/logout",
      headers: { Authorization: `Bearer ${saved!.token}` },
      failOnStatusCode: false,
      log: false,
    })
      .its("status")
      .should("eq", 200)
      .then(() => win.localStorage.removeItem(ADMIN_SESSION_KEY));
  });
});

When("the Admin clicks Search in tab A", () => {
  cy.get('[data-testid="user-search-button"]').click();
});

Then("the Admin Login page {string} is displayed", (path: string) => {
  cy.location("pathname").should("eq", path);
  cy.get('[data-testid="login-form"]').should("be.visible");
});

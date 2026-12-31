/**
 * Custom commands. Logins are read from cypress.env.json (not committed; see cypress.env.example.json).
 * Cypress 16 reads them with cy.env([...]); Cypress.env("...") no longer exists.
 */
import type { ApiResponse, LoginData } from "./types";

declare global {
  namespace Cypress {
    interface Chainable {
      /** Logs in to the Admin App through the login page, once per spec (cy.session). */
      loginAdminUI(): Chainable<void>;
      /** A token from POST /api/admin/auth/login. */
      adminToken(): Chainable<string>;
      /** A token of the default Client account from POST /api/client/public/auth/login. */
      clientToken(): Chainable<string>;
    }
  }
}

type Logins = { adminUsername: string; adminPassword: string; clientUsername: string; clientPassword: string };

/** Reads the login details and stops with a clear message when cypress.env.json is missing them. */
function logins<K extends keyof Logins>(keys: K[]): Cypress.Chainable<Pick<Logins, K>> {
  return cy.env(keys, { log: false }).then((values) => {
    keys.forEach((key) => {
      if (!values[key]) throw new Error(`"${key}" is missing: add it to cypress.env.json (see cypress.env.example.json)`);
    });
    return values as Pick<Logins, K>;
  });
}

/** Tokens are reused for the rest of the spec file. */
const tokens: { admin?: string; client?: string } = {};

function apiLogin(url: string, username: string, password: string): Cypress.Chainable<string> {
  return cy
    .request<ApiResponse<LoginData>>({ method: "POST", url, body: { username, password }, log: false })
    .then((res) => res.body.data!.token);
}

Cypress.Commands.add("loginAdminUI", () => {
  logins(["adminUsername", "adminPassword"]).then(({ adminUsername, adminPassword }) => {
    cy.session(
      ["admin-ui", adminUsername],
      () => {
        cy.visit("/admin/login");
        cy.get('[data-testid="login-username"]').type(adminUsername);
        cy.get('[data-testid="login-password"]').type(adminPassword, { log: false });
        cy.get('[data-testid="login-submit"]').click();
        cy.location("pathname").should("eq", "/admin/dashboard");
      },
      {
        // The saved token must still be accepted (it is revoked after a logout, for example).
        validate() {
          cy.getAllLocalStorage().then((storage) => {
            const saved = storage[Cypress.config("baseUrl") as string]?.["qa.admin.session"];
            expect(saved, "saved Admin session").to.be.a("string");
            const { token } = JSON.parse(saved as string) as { token: string };
            cy.request({
              url: "/api/admin/dashboard/summary",
              headers: { Authorization: `Bearer ${token}` },
              failOnStatusCode: false,
              log: false,
            })
              .its("status")
              .should("eq", 200);
          });
        },
      },
    );
    cy.visit("/admin/dashboard");
  });
});

Cypress.Commands.add("adminToken", () => {
  if (tokens.admin) return cy.wrap(tokens.admin, { log: false });
  return logins(["adminUsername", "adminPassword"]).then(({ adminUsername, adminPassword }) =>
    apiLogin("/api/admin/auth/login", adminUsername, adminPassword).then((token) => (tokens.admin = token)),
  );
});

Cypress.Commands.add("clientToken", () => {
  if (tokens.client) return cy.wrap(tokens.client, { log: false });
  return logins(["clientUsername", "clientPassword"]).then(({ clientUsername, clientPassword }) =>
    apiLogin("/api/client/public/auth/login", clientUsername, clientPassword).then((token) => (tokens.client = token)),
  );
});

export {};

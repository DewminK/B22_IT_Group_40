import { credentials, loginRequest, submitLoginForm, type Role } from "./auth";

declare global {
  namespace Cypress {
    interface Chainable {
      loginAdminUI(): Chainable<void>;
      loginClientUI(): Chainable<void>;
      adminToken(): Chainable<string>;
      clientToken(): Chainable<string>;
    }
  }
}

interface App {
  loginPage: string;
  homePage: string;
  storageKey: string;
  checkUrl: string;
}

const APPS: Record<Role, App> = {
  admin: {
    loginPage: "/admin/login",
    homePage: "/admin/dashboard",
    storageKey: "qa.admin.session",
    checkUrl: "/api/admin/dashboard/summary",
  },
  client: {
    loginPage: "/client/login",
    homePage: "/client/plants",
    storageKey: "qa.client.session",
    checkUrl: "/api/client/me",
  },
};

function loginUI(role: Role): void {
  const app = APPS[role];
  credentials(role).then(({ username, password }) => {
    cy.session(
      [`${role}-ui`, username],
      () => {
        cy.visit(app.loginPage);
        submitLoginForm(username, password);
        cy.location("pathname").should("eq", app.homePage);
      },
      {
        validate() {
          cy.getAllLocalStorage().then((storage) => {
            const saved = storage[Cypress.config("baseUrl") as string]?.[app.storageKey];
            expect(saved, `saved ${role} session`).to.be.a("string");
            const { token } = JSON.parse(saved as string) as { token: string };
            cy.request({
              url: app.checkUrl,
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
}

const tokens: Partial<Record<Role, string>> = {};

function apiToken(role: Role): Cypress.Chainable<string> {
  const saved = tokens[role];
  if (saved) return cy.wrap(saved, { log: false });
  return loginRequest(role).then((res) => {
    expect(res.status, `${role} login (message: "${res.body?.message}")`).to.eq(200);
    const { token } = res.body.data!;
    tokens[role] = token;
    return token;
  });
}

Cypress.Commands.add("loginAdminUI", () => loginUI("admin"));
Cypress.Commands.add("loginClientUI", () => loginUI("client"));
Cypress.Commands.add("adminToken", () => apiToken("admin"));
Cypress.Commands.add("clientToken", () => apiToken("client"));

export {};

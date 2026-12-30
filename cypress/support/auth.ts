import { ENDPOINTS, type ApiResult } from "./api";
import type { ApiResponse, LoginData } from "./types";

export type Role = "admin" | "client";

export interface Credentials {
  username: string;
  password: string;
}

const LOGIN_API: Record<Role, string> = {
  admin: ENDPOINTS.adminLogin,
  client: ENDPOINTS.clientLogin,
};

export function credentials(role: Role): Cypress.Chainable<Credentials> {
  const keys = [`${role}Username`, `${role}Password`];
  return cy.env(keys, { log: false }).then((values) => {
    keys.forEach((key) => {
      if (!values[key]) throw new Error(`"${key}" is missing: add it to cypress.env.json (see cypress.env.example.json)`);
    });
    return { username: values[keys[0]], password: values[keys[1]] } as Credentials;
  });
}

export function submitLoginForm(username: string, password: string): void {
  cy.get('[data-testid="login-username"]').type(username);
  cy.get('[data-testid="login-password"]').type(password, { log: false });
  cy.get('[data-testid="login-submit"]').click();
}

export function loginRequest(role: Role, password?: string): Cypress.Chainable<ApiResult<LoginData>> {
  return credentials(role).then((saved) =>
    cy.request<ApiResponse<LoginData>>({
      method: "POST",
      url: LOGIN_API[role],
      body: { username: saved.username, password: password ?? saved.password },
      failOnStatusCode: false,
      log: false,
    }),
  );
}

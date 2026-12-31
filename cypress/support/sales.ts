/**
 * Helpers and per-scenario state for the Member 5 Sales Management & My Purchases tests (step_definitions/m5).
 * Kept separate from cypress/support/context.ts, types.ts, commands.ts and api.ts to avoid merge conflicts.
 */
import type { Sale } from "./types";

/** Sale / purchase record with timestamp and customerId fields returned by the Sales & Purchases APIs. */
export interface SaleRecord extends Sale {
  soldDate?: string;
  purchaseDate?: string;
  customerId?: number | null;
}

export interface NamedSale {
  id: number;
  plantName: string;
  quantity: number;
  customer: string;
}

export interface M5State {
  namedSales: Record<string, NamedSale>;
  notes: Record<string, any>;
}

export const m5: M5State = emptyM5();

function emptyM5(): M5State {
  return {
    namedSales: {},
    notes: {},
  };
}

/** Resets Member 5 scenario state before every scenario. */
export function resetM5(): void {
  Object.assign(m5, emptyM5());
}

/** Gets a named sale recorded in this scenario (e.g. "S1", "S2", "Sale D"). */
export function namedSale(alias: string): NamedSale {
  const sale = m5.namedSales[alias];
  if (!sale) throw new Error(`No named sale "${alias}" was created in this scenario`);
  return sale;
}

/** Returns YYYY-MM-DD in Sri Lanka time (Asia/Colombo, UTC+05:30) shifted by offsetDays. */
export function sriLankaDate(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

/** Logs in to the Client App through /client/login using the default Client credentials from cypress.env.json. */
export function loginClientUI(): void {
  cy.env(["clientUsername", "clientPassword"], { log: false }).then(({ clientUsername, clientPassword }) => {
    if (!clientUsername || !clientPassword) {
      throw new Error('"clientUsername" / "clientPassword" is missing: add it to cypress.env.json (see cypress.env.example.json)');
    }
    cy.clearAllLocalStorage();
    cy.visit("/client/login");
    cy.get("body").should("not.have.class", "d-none");
    cy.get('[data-testid="login-username"]').clear();
    cy.get('[data-testid="login-username"]').type(String(clientUsername));
    cy.get('[data-testid="login-password"]').clear();
    cy.get('[data-testid="login-password"]').type(String(clientPassword), { log: false });
    cy.get('[data-testid="login-submit"]').click();
    cy.location("pathname").should("not.eq", "/client/login");
  });
}

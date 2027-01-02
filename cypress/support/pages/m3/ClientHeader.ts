/** Page Object for the header (top menu) of the Client App. */
const HEADER = "header.client-navbar";

const LINKS: Record<string, string> = {
  "QA Training App": `${HEADER} .navbar-brand`,
  Plants: '[data-testid="header-plants"]',
  Login: '[data-testid="header-login"]',
  Register: '[data-testid="header-register"]',
  "My Purchases": '[data-testid="header-my-purchases"]',
  Logout: '[data-testid="header-logout"]',
};

class ClientHeader {
  // ---------------- elements
  root() { return cy.get(HEADER); }
  username() { return cy.get('[data-testid="header-username"]'); }
  activeLinks() { return cy.get(`${HEADER} .nav-link.active`); }

  link(name: string) {
    const selector = LINKS[name];
    if (!selector) throw new Error(`Unknown Client header link "${name}"`);
    return cy.get(selector);
  }

  // ---------------- actions
  click(name: string) {
    this.link(name).should("be.visible").click();
  }
}

export const clientHeader = new ClientHeader();

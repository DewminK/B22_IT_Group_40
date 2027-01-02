import { exactly } from "../../ui";
import { BasePage } from "../common/BasePage";

const LOADING = "…";

const CARDS: Record<string, string> = {
  Categories: "#card-categories",
  Plants: "#card-plants",
  Sales: "#card-sales",
  "Client Users": "#card-users",
};

const VALUES = {
  "main categories": '[data-testid="dashboard-main-categories"]',
  "sub-categories": '[data-testid="dashboard-sub-categories"]',
  "total plants": '[data-testid="dashboard-total-plants"]',
  "low stock": '[data-testid="dashboard-low-stock"]',
  "total sales": '[data-testid="dashboard-total-sales"]',
  "total revenue": '[data-testid="dashboard-total-revenue"]',
  "total users": '[data-testid="dashboard-total-users"]',
  "active users": '[data-testid="dashboard-active-users"]',
  "inactive users": '[data-testid="dashboard-inactive-users"]',
};

export type DashboardValue = keyof typeof VALUES;

class DashboardPage extends BasePage {
  readonly valueNames = Object.keys(VALUES) as DashboardValue[];

  cards() { return cy.get("#dashboard-cards"); }

  card(name: string) {
    const selector = CARDS[name];
    if (!selector) throw new Error(`Unknown Dashboard card "${name}"`);
    return cy.get(selector);
  }

  cardLink(cardName: string, link: string) { return this.card(cardName).contains("a", link); }
  cardValue(cardName: string, label: string) { return this.card(cardName).contains("dt", exactly(label)).next("dd"); }

  /** All nine values. Read their texts with textsOf(), which keeps the order of valueNames. */
  values() { return cy.get(Object.values(VALUES).join(", ")); }

  textsOf($values: JQuery<HTMLElement>): string[] {
    return this.valueNames.map((name) => $values.filter(VALUES[name]).text().trim());
  }

  readValues(): Cypress.Chainable<string[]> {
    return this.values()
      .should("have.length", this.valueNames.length)
      .then(($values) => this.textsOf($values));
  }

  readCardValue(cardName: string, label: string): Cypress.Chainable<string> {
    return this.cardValue(cardName, label)
      .should("be.visible")
      .invoke("text")
      .should((text) => expect(String(text).trim(), `${label} has loaded`).not.to.be.oneOf(["", LOADING]))
      .then((text) => String(text).trim());
  }

  waitUntilLoaded(): void {
    this.values().should(($values) => {
      this.textsOf($values).forEach((text, index) => {
        expect(text, `${this.valueNames[index]} has loaded`).not.to.eq(LOADING);
      });
    });
  }

  reload(): void {
    cy.reload();
    this.waitUntilReady();
  }
}

export const dashboardPage = new DashboardPage("/admin/dashboard");

/** Page Object for the Client Plant Details page (/client/plants/{id}), 224024F. */
import { BasePage } from "../common/BasePage";
import { findBadge, normalize, type Badge } from "./stockBadge";

export interface PlantDetails {
  text: string;
  badge: Badge;
  buyButtons: number;
}

class PlantDetailsPage extends BasePage {
  pathOf(plantId: number) { return `${this.path}/${plantId}`; }

  // ---------------- elements
  body() { return cy.get<HTMLElement>("body"); }
  heading(plantName: string) { return cy.contains("h1, h2, h3, h4", plantName); }
  backButton() { return cy.contains("a:visible, button:visible", /Back to Catalog/i); }
  message(text: string) { return cy.contains(text); }

  // ---------------- actions
  /** failOnStatusCode: false, because some tests open a plant that does not exist. */
  openPlant(plantId: number): void {
    cy.visit(this.pathOf(plantId), { failOnStatusCode: false });
    this.waitUntilReady();
  }

  goBackToCatalog(): void {
    this.backButton().click();
  }

  // ---------------- reading the page
  countBuyButtons($body: JQuery<HTMLElement>): number {
    return $body
      .find("a:visible, button:visible")
      .filter((_, el) => /^Buy( Now)?$/.test(normalize(el.textContent ?? ""))).length;
  }

  /** Waits for the stock badge to appear, then reads the whole page. */
  readDetails(): Cypress.Chainable<PlantDetails> {
    return this.body()
      .should(($body) => expect(findBadge($body), "stock badge").to.exist)
      .then(($body): PlantDetails => ({
        text: normalize($body[0].innerText),
        badge: findBadge($body) as Badge,
        buyButtons: this.countBuyButtons($body),
      }));
  }
}

export const plantDetailsPage = new PlantDetailsPage("/client/plants");

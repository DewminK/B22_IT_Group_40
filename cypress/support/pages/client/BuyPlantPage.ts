/** Page Object for the Client Buy Plant page (/client/plants/{id}/buy), 224024F. */
import { BasePage } from "../common/BasePage";
import { normalize } from "./stockBadge";

class BuyPlantPage extends BasePage {
  pathOf(plantId: number) { return `${this.path}/${plantId}/buy`; }

  // ---------------- elements
  body() { return cy.get<HTMLElement>("body"); }
  plantName() { return cy.get("#plant-name"); }
  quantityInput() { return cy.get('#quantity, input[name="quantity"], input[type="number"]').first(); }
  quantityError() { return cy.get(".invalid-feedback:visible"); }
  confirmButton() { return cy.contains("button", /Confirm Purchase/i); }
  cancelButton() { return cy.contains("a:visible, button:visible", /^\s*Cancel\s*$/); }
  /** Any text on the page, such as the plant name or a message. */
  content(text: string) { return cy.contains(text); }
  /** Shown on the page that opens after a purchase. */
  successMessage() { return cy.contains(/Purchase completed/); }

  // ---------------- actions
  openPlant(plantId: number): void {
    cy.visit(this.pathOf(plantId));
    this.waitUntilReady();
  }

  enterQuantity(value: string): void {
    this.quantityInput().clear();
    if (value) this.quantityInput().type(value);
  }

  confirm(): void {
    this.confirmButton().click();
  }

  cancel(): void {
    this.cancelButton().click();
  }

  // ---------------- reading the page
  totalPriceIn(text: string): string | undefined {
    return /Total Price\D*?([\d,]+\.\d{2})/i.exec(text)?.[1];
  }

  unitPriceIn(text: string): string | undefined {
    return /Unit Price\D*?([\d,]+\.\d{2})/i.exec(text)?.[1];
  }

  stockIn(text: string): string | undefined {
    return /stock\D*?(\d+)/i.exec(text)?.[1];
  }

  /** Visible text of the page on one line, so a label and its value can be checked together. */
  text(): Cypress.Chainable<string> {
    return this.body().then(($body) => normalize($body[0].innerText));
  }
}

export const buyPlantPage = new BuyPlantPage("/client/plants");

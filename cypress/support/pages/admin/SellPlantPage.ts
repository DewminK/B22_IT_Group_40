import { BasePage } from "../common/BasePage";

export interface FieldValidationError {
  text: string;
  color: string;
}

class SellPlantPage extends BasePage {
  plantDropdown() {
    return cy.get('select[name="plantId"], #plantId, select').first();
  }

  quantityInput() {
    return cy.get('input[name="quantity"], #quantity, input[type="number"]').first();
  }

  submitButton() {
    return cy.get('form button[type="submit"]').first();
  }

  cancelButton() {
    return cy.contains("a, button", /^\s*Cancel\s*$/i);
  }

  reload(): void {
    cy.reload();
    this.waitUntilReady();
  }

  readInitialDetails(): Cypress.Chainable<{
    pathname: string;
    hasSalesBreadcrumb: boolean;
    initialQuantity: string;
    plantOptions: string[];
  }> {
    let pathname = "";
    let initialQuantity = "";
    cy.location("pathname").then((p) => {
      pathname = p;
    });
    cy.get('nav[aria-label="breadcrumb"] a, .breadcrumb a').contains(/Sales/i).should("be.visible");
    this.quantityInput()
      .invoke("val")
      .then((val) => {
        initialQuantity = String(val ?? "");
      });
    return this.plantDropdown()
      .find("option")
      .then(($opts) => ({
        pathname,
        hasSalesBreadcrumb: true,
        initialQuantity,
        plantOptions: [...$opts].map((o) => o.textContent?.trim() ?? ""),
      }));
  }

  selectPlant(fullName: string): void {
    this.plantDropdown()
      .find("option")
      .contains(fullName)
      .invoke("val")
      .then((val) => {
        this.plantDropdown().select(String(val));
      });
  }

  enterQuantity(qty: string): void {
    this.quantityInput().clear();
    this.quantityInput().type(qty);
  }

  selectPlantAndQuantity(fullName: string, qty: string): void {
    this.selectPlant(fullName);
    this.enterQuantity(qty);
  }

  clickCancel(): void {
    this.cancelButton().click();
    this.waitUntilReady();
  }

  readSummaryLine(): Cypress.Chainable<string> {
    return cy
      .contains(/Unit price .+ × .+ = Total .+/i)
      .should("be.visible")
      .invoke("text")
      .then((text) => String(text).replace(/\s+/g, " ").trim());
  }

  submitAndCaptureCreatedSaleId(): Cypress.Chainable<number | null> {
    cy.intercept("POST", "**/api/admin/sales").as("createSale");
    this.submitButton().click();
    return cy.wait("@createSale").then(({ response }) => {
      const id = response?.statusCode === 201 && response.body?.data?.id ? (response.body.data.id as number) : null;
      return cy.wrap<number | null>(id, { log: false });
    });
  }

  submitExpectingValidationErrors(): Cypress.Chainable<FieldValidationError[]> {
    this.submitButton().click();
    return cy.get(".invalid-feedback:visible").then(($els) =>
      [...$els].map((el) => ({
        text: el.textContent?.trim() ?? "",
        color: getComputedStyle(el).color,
      })),
    );
  }

  submitStaleFormAndExpectRemoval(
    plantFullName: string,
    interceptAlias: string,
  ): Cypress.Chainable<{ message: string; pathname: string; options: string[] }> {
    cy.intercept("POST", "**/api/admin/sales").as(interceptAlias);
    this.submitButton().click();
    cy.wait(`@${interceptAlias}`);

    return cy
      .get('[role="alert"]:visible, .alert:visible, .invalid-feedback:visible')
      .first()
      .should("be.visible")
      .invoke("text")
      .then((msg) =>
        cy.location("pathname").then((pathname) =>
          this.plantDropdown()
            .find("option")
            .should(($opts) => {
              const texts = [...$opts].map((o) => o.textContent?.trim() ?? "");
              expect(texts.some((o) => o.includes(plantFullName)), "stale plant removed from dropdown").to.eq(false);
            })
            .then(($opts) => ({
              message: String(msg).trim(),
              pathname,
              options: [...$opts].map((o) => o.textContent?.trim() ?? ""),
            })),
        ),
      );
  }
}

export const sellPlantPage = new SellPlantPage("/admin/sales/new");

/** Page Object for the Add Plant form. Only what TC-PLANT-UI-16 uses. */
class PlantFormPage {
  // ---------------- elements
  nameField() { return cy.get('[data-testid="plant-name"]'); }
  categoryDropdown() { return cy.get('[data-testid="plant-category"]'); }
  priceField() { return cy.get('[data-testid="plant-price"]'); }
  quantityField() { return cy.get('[data-testid="plant-quantity"]'); }
  saveButton() { return cy.get('[data-testid="plant-save"]'); }

  // ---------------- actions
  openFromPlantList() {
    cy.visit("/admin/plants");
    cy.contains("a, button", "Add Plant").should("be.visible").click();
  }

  enterName(name: string) {
    this.nameField().should("be.visible").type(name);
  }

  selectFirstCategory() {
    this.categoryDropdown()
      .find("option")
      .not('[value=""]')
      .first()
      .then(($option) => {
        const categoryId = String($option.val());
        this.categoryDropdown().select(categoryId);
      });
  }

  enterPrice(price: string) {
    this.priceField().type(price);
  }

  enterQuantity(quantity: string) {
    this.quantityField().type(quantity);
  }

  save() {
    this.saveButton().click();
  }
}

export const plantFormPage = new PlantFormPage();

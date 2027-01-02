/** Page Object for the Admin Add Category and Edit Category pages. */
import { exactly } from "../../ui";
import { BasePage } from "../common/BasePage";

class CategoryFormPage extends BasePage {
  constructor() {
    super("/admin/categories/add");
  }

  // ---------------- elements on the page
  heading(text: string) { return cy.contains("h1, h2", exactly(text)); }
  pageTitle() { return cy.get('[data-testid="page-title"]'); }
  breadcrumbCurrent() { return cy.get("#breadcrumb-current"); }
  categoriesBreadcrumbLink() { return cy.get("li.breadcrumb-item a[href='/admin/categories']"); }
  nameField() { return cy.get('[data-testid="category-name"]'); }
  nameError() { return cy.get('[data-testid="category-name-error"]'); }
  mandatoryMark() { return cy.get('label[for="name"] .text-danger'); }
  requiredNameMessage() { return cy.contains(/category name is required/i); }
  parentDropdown() { return cy.get('[data-testid="category-parent"]'); }
  parentOptions() { return cy.get('[data-testid="category-parent"] option'); }
  selectedParent() { return cy.get('[data-testid="category-parent"] option:selected'); }
  parentOption(name: string) { return cy.contains('[data-testid="category-parent"] option', exactly(name)); }
  saveButton() { return cy.get('[data-testid="category-save"]'); }
  cancelButton() { return cy.get('[data-testid="category-cancel"]'); }

  // ---------------- actions
  enterName(name: string) {
    this.nameField().clear().type(name);
  }

  clearName() {
    this.nameField().clear();
  }

  save() {
    this.saveButton().click();
  }

  cancel() {
    this.cancelButton().click();
  }
}

export const categoryFormPage = new CategoryFormPage();

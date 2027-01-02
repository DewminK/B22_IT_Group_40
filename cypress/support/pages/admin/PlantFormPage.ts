/** Add Plant (/admin/plants/add) and Edit Plant (/admin/plants/edit/{id}) pages, Member 4 (224092J). */
import { BasePage } from "../common/BasePage";

export type FieldLabel = "Plant Name" | "Category" | "Price" | "Quantity";

const FIELDS: Record<FieldLabel, { input: string; error: string }> = {
  "Plant Name": { input: '[data-testid="plant-name"]', error: '[data-testid="plant-name-error"]' },
  Category: { input: '[data-testid="plant-category"]', error: '[data-testid="plant-category-error"]' },
  Price: { input: '[data-testid="plant-price"]', error: '[data-testid="plant-price-error"]' },
  Quantity: { input: '[data-testid="plant-quantity"]', error: '[data-testid="plant-quantity-error"]' },
};

const SAVE = '[data-testid="plant-save"]';

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

function field(label: string): { input: string; error: string } {
  const found = FIELDS[label as FieldLabel];
  if (!found) throw new Error(`Unknown plant form field "${label}"`);
  return found;
}

class PlantFormPage extends BasePage {
  input(label: FieldLabel) { return cy.get(field(label).input); }
  /** The message element below a field. */
  error(label: FieldLabel) { return cy.get(field(label).error); }
  categoryOptions() { return this.input("Category").find("option"); }
  notFound() { return cy.get('[data-testid="plant-not-found"]'); }
  backToPlants() { return cy.get('[data-testid="back-to-plants"]'); }

  /** Opens the Add Plant page and waits until the categories are loaded into the dropdown. */
  openAdd(): void {
    this.open();
    this.categoryOptions().should("have.length.greaterThan", 1);
  }

  openEdit(id: string): void {
    cy.visit(`/admin/plants/edit/${id}`);
    this.waitUntilReady();
  }

  /** Types a value into a field, or selects it for Category. An empty value leaves the field empty. */
  fill(label: FieldLabel, value: string): void {
    if (label === "Category") this.input(label).select(value);
    else if (value !== "") this.input(label).clear().type(value);
  }

  clickSave(): void {
    cy.get(SAVE).click();
  }

  /** Clicks Save on the Add page and waits until the plant list is shown. */
  saveNewPlant(): void {
    cy.intercept("POST", "/api/admin/plants").as("createPlant");
    this.clickSave();
    cy.wait("@createPlant");
    this.waitForPlantList();
  }

  /** Clicks Save on the Edit page and waits until the plant list is shown. */
  saveChanges(): void {
    cy.intercept("PUT", "/api/admin/plants/*").as("savePlant");
    this.clickSave();
    cy.wait("@savePlant");
    this.waitForPlantList();
  }

  /** The values shown in the form: name, selected category, price and quantity. */
  values(): Cypress.Chainable<Record<FieldLabel, string>> {
    const values = {} as Record<FieldLabel, string>;
    this.input("Plant Name").invoke("val").then((v) => (values["Plant Name"] = String(v)));
    this.input("Category").find("option:selected").invoke("text").then((t) => (values.Category = normalize(String(t))));
    this.input("Price").invoke("val").then((v) => (values.Price = String(v)));
    this.input("Quantity").invoke("val").then((v) => (values.Quantity = String(v)));
    return cy.wrap(values, { log: false });
  }

  categoryOptionTexts(): Cypress.Chainable<string[]> {
    return this.categoryOptions().then(($options) => [...$options].map((o) => normalize(o.textContent ?? "")));
  }

  /** The sub-categories listed under a main category (an optgroup) of the dropdown. */
  subCategoriesUnder(mainCategory: string): Cypress.Chainable<string[]> {
    return this.input("Category")
      .find(`optgroup[label="${mainCategory}"] option`)
      .then(($options) => [...$options].map((o) => normalize(o.textContent ?? "")));
  }

  private waitForPlantList(): void {
    cy.location("pathname").should("eq", "/admin/plants");
    this.waitUntilReady();
  }
}

export const plantFormPage = new PlantFormPage("/admin/plants/add");

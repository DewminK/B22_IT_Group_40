/** Admin Plants page (/admin/plants), Member 4 (224092J). */
import { exactly } from "../../ui";
import { adminLayout } from "../common/AdminLayout";
import { BasePage } from "../common/BasePage";
import { confirmDialog } from "../common/ConfirmDialog";

const LIST_API = { method: "GET", pathname: "/api/admin/plants" } as const;
const BODY = "#plants-body";
const ROWS = `${BODY} tr`;
const SEARCH_BOX = '[data-testid="plant-search"]';
const SEARCH_BUTTON = '[data-testid="plant-search-button"]';

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

class PlantListPage extends BasePage {
  /** Opens the page and waits until the plant list has loaded. */
  openAndWait(): void {
    cy.intercept(LIST_API).as("plantList");
    this.open();
    cy.wait("@plantList");
  }

  /** Searches for a text and waits until the new rows are drawn. */
  search(text: string): void {
    this.reload(() => {
      cy.get(SEARCH_BOX).clear().type(text);
      cy.get(SEARCH_BUTTON).click();
    });
  }

  /** The row of a plant, found by its full name. */
  row(plantName: string): Cypress.Chainable<JQuery<HTMLTableRowElement>> {
    return cy.contains(`${ROWS} .plant-name`, exactly(plantName)).closest("tr");
  }

  /** The cell of a plant's row in the column with the given header. */
  cell(plantName: string, header: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.headers().then((headers) => {
      const index = headers.indexOf(header);
      expect(index, `column "${header}"`).to.be.greaterThan(-1);
      return this.row(plantName).find("td").eq(index);
    });
  }

  quantity(plantName: string) { return this.row(plantName).find(".quantity-value"); }
  lowBadge(plantName: string) { return this.row(plantName).find(".badge-low"); }
  editButton(plantName: string) { return this.row(plantName).find(".btn-edit"); }
  deleteButton(plantName: string) { return this.row(plantName).find(".btn-delete"); }
  plantNameCells() { return cy.get(`${ROWS} .plant-name`, { log: false }); }
  listBody() { return cy.get(BODY); }

  headers(): Cypress.Chainable<string[]> {
    return cy
      .get(BODY, { log: false })
      .closest("table")
      .find("thead th")
      .then(($headers) => [...$headers].map((th) => normalize(th.textContent ?? "")));
  }

  listedNames(): Cypress.Chainable<string[]> {
    return this.plantNameCells().then(($names) => [...$names].map((el) => normalize(el.textContent ?? "")));
  }

  clickEdit(plantName: string): void {
    this.editButton(plantName).click();
  }

  /** Clicks Delete on a plant and waits until the confirmation dialog is open. */
  clickDelete(plantName: string): void {
    this.deleteButton(plantName).click();
    confirmDialog.waitUntilOpen();
  }

  dialogMessage(): Cypress.Chainable<string> {
    return confirmDialog.message().invoke("text").then((text) => normalize(String(text)));
  }

  dialogButtons(): Cypress.Chainable<string[]> {
    return confirmDialog
      .root()
      .find(".modal-footer button")
      .then(($buttons) => [...$buttons].map((button) => normalize(button.textContent ?? "")));
  }

  /** Clicks Delete in the dialog and waits for the API answer and for the message on the page. */
  confirmDelete(): void {
    cy.intercept("DELETE", "/api/admin/plants/*").as("deletePlant");
    confirmDialog.confirm();
    cy.wait("@deletePlant");
    adminLayout.pageAlert().should("be.visible");
  }

  cancelDelete(): void {
    confirmDialog.cancel();
  }

  /** The text of the message at the top of the page ("" when no message is shown). */
  pageAlertText(): Cypress.Chainable<string> {
    return cy.get("body").then(($body) => {
      const alert = $body.find('[data-testid="page-alert"]');
      return alert.length > 0 && alert.is(":visible") ? normalize(alert.text()) : "";
    });
  }

  /** Runs an action that reloads the plant list and waits until the new rows are drawn. */
  private reload(action: () => void): void {
    cy.intercept(LIST_API).as("plantList");
    cy.get(ROWS, { log: false }).invoke("attr", "data-stale", "true");
    action();
    cy.wait("@plantList");
    cy.get(`${ROWS}[data-stale]`, { log: false }).should("not.exist");
  }
}

export const plantListPage = new PlantListPage("/admin/plants");

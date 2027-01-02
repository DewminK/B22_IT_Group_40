/**
 * Page object of the Admin Plants page (/admin/plants), Member 4 (224092J).
 * The step definitions use this class instead of selectors, so a change on the page is fixed here only.
 */
import { exactly } from "../ui";

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** The delete confirmation dialog that opens over the Plants page. */
export class DeleteDialog {
  private readonly dialog = '[data-testid="confirm-dialog"]';
  private readonly message = '[data-testid="confirm-message"]';
  private readonly deleteButton = '[data-testid="confirm-ok"]';
  private readonly cancelButton = '[data-testid="confirm-cancel"]';

  /** Waits until the dialog has finished opening (Bootstrap ignores clicks while it fades in). */
  waitUntilOpen(): void {
    cy.get(this.dialog).should("be.visible").and("have.class", "show");
    cy.wait(500);
  }

  messageText(): Cypress.Chainable<string> {
    return cy.get(this.message).invoke("text").then((text) => normalize(String(text)));
  }

  buttonLabels(): Cypress.Chainable<string[]> {
    return cy
      .get(this.dialog)
      .find(".modal-footer button")
      .then(($buttons) => [...$buttons].map((button) => normalize(button.textContent ?? "")));
  }

  /** Clicks Delete and waits for the API answer and for the message on the page. */
  confirm(): void {
    cy.intercept("DELETE", "/api/admin/plants/*").as("deletePlant");
    cy.get(this.deleteButton).click();
    cy.wait("@deletePlant");
    this.root().should("not.be.visible");
    cy.get('[data-testid="page-alert"]').should("be.visible");
  }

  cancel(): void {
    cy.get(this.cancelButton).click();
    this.root().should("not.be.visible");
  }

  root(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.dialog);
  }
}

export class PlantListPage {
  readonly path = "/admin/plants";
  readonly deleteDialog = new DeleteDialog();

  private readonly listApi = { method: "GET", pathname: "/api/admin/plants" } as const;
  private readonly body = "#plants-body";
  private readonly rows = "#plants-body tr";
  private readonly searchBox = '[data-testid="plant-search"]';
  private readonly searchButton = '[data-testid="plant-search-button"]';
  private readonly alert = '[data-testid="page-alert"]';

  /** Opens the page and waits until the plant list has loaded. */
  visit(): void {
    cy.intercept(this.listApi).as("plantList");
    cy.visit(this.path);
    cy.wait("@plantList");
    this.waitUntilDrawn();
  }

  /** Waits until the page script has drawn the page (it hides the body until then). */
  waitUntilDrawn(): void {
    cy.get("body").should("not.have.class", "d-none");
  }

  /** Searches for a text and waits until the new rows are drawn. */
  search(text: string): void {
    this.reload(() => {
      cy.get(this.searchBox).clear().type(text);
      cy.get(this.searchButton).click();
    });
  }

  /** The row of a plant, found by its full name. */
  row(plantName: string): Cypress.Chainable<JQuery<HTMLTableRowElement>> {
    return cy.contains(`${this.rows} .plant-name`, exactly(plantName)).closest("tr");
  }

  /** The cell of a plant's row in the column with the given header. */
  cell(plantName: string, header: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.headers().then((headers) => {
      const index = headers.indexOf(header);
      expect(index, `column "${header}"`).to.be.greaterThan(-1);
      return this.row(plantName).find("td").eq(index);
    });
  }

  quantity(plantName: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(plantName).find(".quantity-value");
  }

  lowBadge(plantName: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(plantName).find(".badge-low");
  }

  editButton(plantName: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(plantName).find(".btn-edit");
  }

  deleteButton(plantName: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(plantName).find(".btn-delete");
  }

  /** Clicks Delete on a plant and waits until the confirmation dialog is open. */
  clickDelete(plantName: string): void {
    this.deleteButton(plantName).click();
    this.deleteDialog.waitUntilOpen();
  }

  clickEdit(plantName: string): void {
    this.editButton(plantName).click();
  }

  headers(): Cypress.Chainable<string[]> {
    return cy
      .get(this.body, { log: false })
      .closest("table")
      .find("thead th")
      .then(($headers) => [...$headers].map((th) => normalize(th.textContent ?? "")));
  }

  plantNameCells(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.rows} .plant-name`, { log: false });
  }

  listedNames(): Cypress.Chainable<string[]> {
    return this.plantNameCells().then(($names) => [...$names].map((el) => normalize(el.textContent ?? "")));
  }

  listBody(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.body);
  }

  pageAlert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alert);
  }

  /** The text of the message at the top of the page ("" when no message is shown). */
  pageAlertText(): Cypress.Chainable<string> {
    return cy.get("body").then(($body) => {
      const alert = $body.find(this.alert);
      return alert.length > 0 && alert.is(":visible") ? normalize(alert.text()) : "";
    });
  }

  /** Runs an action that reloads the plant list and waits until the new rows are drawn. */
  private reload(action: () => void): void {
    cy.intercept(this.listApi).as("plantList");
    cy.get(this.rows, { log: false }).invoke("attr", "data-stale", "true");
    action();
    cy.wait("@plantList");
    cy.get(`${this.rows}[data-stale]`, { log: false }).should("not.exist");
  }
}

export const plantListPage = new PlantListPage();

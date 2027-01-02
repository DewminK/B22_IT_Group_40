import { toNumber } from "../../context";
import { exactly, parseSummary, readSummary, SUMMARY_PATTERN, waitForListReload } from "../../ui";
import { adminLayout } from "../common/AdminLayout";
import { BasePage } from "../common/BasePage";
import { confirmDialog } from "../common/ConfirmDialog";
import { listPage } from "../common/ListPage";

export interface SalesRowSnapshot {
  plant: string;
  quantity: number;
  totalText: string;
  total: number;
  soldDate: string;
  customer: string;
  isAdminBadge: boolean;
  hasDeleteButton: boolean;
}

class SalesListPage extends BasePage {
  searchInput() {
    return cy.get('input[placeholder="Plant name or username"], [data-testid="sales-search"]').first();
  }

  searchButton() {
    return cy.contains("button", /^\s*Search\s*$/i);
  }

  resetButton() {
    return cy.contains("button", /^\s*Reset\s*$/i);
  }

  sellPlantButton() {
    return cy.contains("a, button", /Sell Plant/i);
  }

  openList(): void {
    this.open();
    this.readTotalOrZero();
  }

  openNonEmpty(): void {
    this.open();
    readSummary();
  }

  openPath(path: string): void {
    cy.visit(path);
    this.waitUntilReady();
  }

  /** Waits for the Sales table to finish loading (handles both non-empty and 0-sales fresh DB states). */
  readTotalOrZero(): Cypress.Chainable<number> {
    cy.get("tbody tr").should("have.length.greaterThan", 0).and("not.contain.text", "Loading");
    return cy
      .get('[data-testid="list-summary"]')
      .invoke("text")
      .then((text) => {
        const trimmed = String(text).trim();
        return SUMMARY_PATTERN.test(trimmed) ? parseSummary(trimmed).total : 0;
      });
  }

  readColumns(): Cypress.Chainable<string[]> {
    return cy.get("thead th").then(($ths) => [...$ths].map((th) => th.textContent?.trim() ?? ""));
  }

  readRows(): Cypress.Chainable<SalesRowSnapshot[]> {
    return cy.get("tbody").then(($tbody) => {
      const $rows = $tbody.find("tr").filter((_, tr) => Cypress.$(tr).find("td").length >= 5);
      const rows: SalesRowSnapshot[] = [];
      $rows.each((_, tr) => {
        const $cells = Cypress.$(tr).find("td");
        const $badge = Cypress.$(tr).find(".customer-admin, .badge");
        rows.push({
          plant: $cells.eq(0).text().trim(),
          quantity: toNumber($cells.eq(1).text()),
          totalText: $cells.eq(2).text().trim(),
          total: toNumber($cells.eq(2).text()),
          soldDate: $cells.eq(3).text().trim(),
          customer: $cells.eq(4).text().trim(),
          isAdminBadge: $badge.length > 0 && $badge.text().trim() === "Admin",
          hasDeleteButton: Cypress.$(tr).find("button").filter((_, b) => /delete/i.test(b.textContent ?? "")).length > 0,
        });
      });
      return rows;
    });
  }

  readSummaryText(): Cypress.Chainable<string> {
    return cy
      .get('[data-testid="list-summary"]')
      .invoke("text")
      .then((text) => String(text).trim());
  }

  readSuccessAlert(): Cypress.Chainable<string> {
    return adminLayout
      .successText()
      .first()
      .should("be.visible")
      .invoke("text")
      .then((text) => String(text).trim());
  }

  readSoldDateForPlant(plantName: string): Cypress.Chainable<string> {
    return cy
      .contains("tbody tr", plantName)
      .find("td")
      .eq(3)
      .invoke("text")
      .then((soldDate) => String(soldDate).trim());
  }

  readTotalPriceForPlant(plantName: string): Cypress.Chainable<string> {
    return cy
      .contains("tbody tr", plantName)
      .find("td")
      .eq(2)
      .invoke("text")
      .then((totalText) => String(totalText).trim());
  }

  readSearchPlaceholder(): Cypress.Chainable<string> {
    return this.searchInput()
      .invoke("attr", "placeholder")
      .then((val) => String(val ?? ""));
  }

  searchWithButton(term: string): Cypress.Chainable<SalesRowSnapshot[]> {
    this.searchInput().clear();
    this.searchInput().type(term);
    waitForListReload(() => {
      this.searchButton().click();
    });
    return this.readRows();
  }

  searchWithEnter(term: string): Cypress.Chainable<SalesRowSnapshot[]> {
    this.searchInput().clear();
    waitForListReload(() => {
      this.searchInput().type(`${term}{enter}`);
    });
    return this.readRows();
  }

  searchExpectingEmpty(term: string): Cypress.Chainable<{ messageVisible: boolean; summary: string }> {
    this.searchInput().clear();
    this.searchInput().type(term);
    this.searchButton().click();
    cy.contains("No sales found").should("be.visible");
    return this.readSummaryText().then((summary) => ({ messageVisible: true, summary }));
  }

  clickResetAndReadState(): Cypress.Chainable<{ search: string; filter: string }> {
    this.resetButton().click();
    readSummary();
    return this.searchInput()
      .invoke("val")
      .then((searchVal) =>
        listPage
          .selectedOption("Customer type")
          .invoke("text")
          .then((filterText) => ({
            search: String(searchVal ?? ""),
            filter: String(filterText).trim(),
          })),
      );
  }

  searchThenResetAndReadState(term: string): Cypress.Chainable<{ search: string; filter: string }> {
    this.searchInput().clear();
    this.searchInput().type(term);
    this.searchButton().click();
    return this.clickResetAndReadState();
  }

  selectCustomerTypeFilter(label: string, option: string): Cypress.Chainable<SalesRowSnapshot[]> {
    listPage.selectFilter(label, option);
    return this.readRows();
  }

  filterByDateRange(fromDate: string, toDate: string): Cypress.Chainable<SalesRowSnapshot[]> {
    listPage.filter("Sold from").clear();
    listPage.filter("Sold from").type(fromDate);
    listPage.filter("Sold to").clear();
    listPage.filter("Sold to").type(toDate);
    this.searchButton().click();
    readSummary();
    return this.readRows();
  }

  filterByDateRangeExpectEmpty(fromDate: string, toDate: string): Cypress.Chainable<{ messageVisible: boolean }> {
    listPage.filter("Sold from").clear();
    listPage.filter("Sold from").type(fromDate);
    listPage.filter("Sold to").clear();
    listPage.filter("Sold to").type(toDate);
    this.searchButton().click();
    return cy.contains("No sales found").should("be.visible").then(() => ({ messageVisible: true }));
  }

  filterByInvalidDateRange(
    fromDate: string,
    toDate: string,
  ): Cypress.Chainable<{ message: string; rows: SalesRowSnapshot[] }> {
    listPage.filter("Sold from").clear();
    listPage.filter("Sold from").type(fromDate);
    listPage.filter("Sold to").clear();
    listPage.filter("Sold to").type(toDate);
    this.searchButton().click();
    return listPage
      .filter("Sold to")
      .parent()
      .find(".invalid-feedback")
      .should("be.visible")
      .invoke("text")
      .then((msg) =>
        this.readRows().then((rows) => ({
          message: String(msg).trim(),
          rows,
        })),
      );
  }

  filterByLeapDay(fromDate: string, toDate: string): Cypress.Chainable<{ status: number | undefined; alertText: string }> {
    cy.intercept("GET", "**/api/admin/sales*").as("leapDaySalesReq");
    listPage.filter("Sold from").clear();
    listPage.filter("Sold from").type(fromDate);
    listPage.filter("Sold to").clear();
    listPage.filter("Sold to").type(toDate);
    this.searchButton().click();
    return cy.wait("@leapDaySalesReq").then(({ response }) =>
      adminLayout.pageAlert().then(($alert) => {
        const alertText = $alert.find(".alert-danger").text().trim();
        return { status: response?.statusCode, alertText };
      }),
    );
  }

  toggleSortAscendingAndDescending(column: string): Cypress.Chainable<{
    ascAttr: string | undefined;
    descAttr: string | undefined;
    ascRows: SalesRowSnapshot[];
    descRows: SalesRowSnapshot[];
  }> {
    listPage.sortBy(column);
    return listPage
      .columnHeader(column)
      .invoke("attr", "aria-sort")
      .then((ascAttr) =>
        this.readRows().then((ascRows) => {
          listPage.sortBy(column);
          return listPage
            .columnHeader(column)
            .invoke("attr", "aria-sort")
            .then((descAttr) =>
              this.readRows().then((descRows) => ({
                ascAttr,
                descAttr,
                ascRows,
                descRows,
              })),
            );
        }),
      );
  }

  clickNonSortableHeader(column: string): Cypress.Chainable<{ before: SalesRowSnapshot[]; after: SalesRowSnapshot[] }> {
    return this.readRows().then((before) => {
      cy.contains("thead th", exactly(column)).click();
      return this.readRows().then((after) => ({ before, after }));
    });
  }

  goToPage(pageNumber: number): void {
    waitForListReload(() => {
      cy.get('[data-testid="pagination"]').contains("button", new RegExp(`^${pageNumber}$`)).click();
    });
  }

  clickPreviousPage(): void {
    waitForListReload(() => {
      cy.get('[data-testid="pagination"] button[aria-label="Previous page"]').click();
    });
  }

  clickActionButton(label: string): void {
    cy.contains("a, button", label).click();
    this.waitUntilReady();
  }

  openDeleteDialogAndCancel(plantName: string): Cypress.Chainable<{
    text: string;
    hasCancel: boolean;
    hasDelete: boolean;
    rowsAfterCancel: SalesRowSnapshot[];
  }> {
    cy.contains("tbody tr", plantName).contains("button", /^\s*Delete\s*$/i).click();
    confirmDialog.waitUntilOpen();
    let dialogText = "";
    let hasCancel = false;
    let hasDelete = false;
    confirmDialog.openRoot().then(($modal) => {
      dialogText = $modal.find(".modal-body").text().replace(/\s+/g, " ").trim();
      hasCancel = $modal.find("button").filter((_, b) => /^Cancel$/i.test(b.textContent?.trim() ?? "")).length > 0;
      hasDelete = $modal.find("button").filter((_, b) => /^Delete$/i.test(b.textContent?.trim() ?? "")).length > 0;
    });
    confirmDialog.cancelButton().click();
    confirmDialog.root().should("not.have.class", "show").and("not.be.visible");
    cy.wait(350, { log: false });
    return this.readRows().then((rowsAfterCancel) => ({
      text: dialogText,
      hasCancel,
      hasDelete,
      rowsAfterCancel,
    }));
  }

  confirmDeleteForPlant(plantName: string): Cypress.Chainable<{
    successMessage: string;
    rowsAfterDelete: SalesRowSnapshot[];
  }> {
    cy.intercept("DELETE", "**/api/admin/sales/*").as("deleteSaleReq");
    cy.intercept("GET", "**/api/admin/sales*").as("reloadSalesAfterDelete");
    cy.contains("tbody tr", plantName).contains("button", /^\s*Delete\s*$/i).click();
    confirmDialog.confirm();
    cy.wait("@deleteSaleReq");
    cy.wait("@reloadSalesAfterDelete");
    return this.readSuccessAlert().then((successMessage) => {
      cy.contains("tbody tr", plantName).should("not.exist");
      return this.readRows().then((rowsAfterDelete) => ({ successMessage, rowsAfterDelete }));
    });
  }

  readPlantStockFromPlantsPage(fullName: string): Cypress.Chainable<number> {
    cy.visit("/admin/plants");
    this.waitUntilReady();
    cy.get('input[type="search"], input[placeholder*="Search"], input[placeholder*="plant"], [data-testid="plants-search"]')
      .first()
      .clear();
    cy.get('input[type="search"], input[placeholder*="Search"], input[placeholder*="plant"], [data-testid="plants-search"]')
      .first()
      .type(fullName);
    this.searchButton().click();
    return cy
      .contains("tbody tr", fullName)
      .find(".quantity-value, td")
      .then(($els) => {
        const qtyEl = $els.filter(".quantity-value");
        if (qtyEl.length > 0) return toNumber(qtyEl.text());
        return toNumber($els.eq(3).text());
      });
  }
}

export const salesListPage = new SalesListPage("/admin/sales");

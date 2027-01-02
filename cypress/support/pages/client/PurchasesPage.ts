import { toNumber } from "../../context";
import { exactly, readSummary, waitForListReload } from "../../ui";
import { BasePage } from "../common/BasePage";
import { clientHeader } from "../common/ClientHeader";
import { listPage } from "../common/ListPage";

export interface PurchaseRowSnapshot {
  plant: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  purchaseDate: string;
  hasActionButtons: boolean;
}

class PurchasesPage extends BasePage {
  openList(): void {
    this.open();
    readSummary();
  }

  reload(): void {
    cy.reload();
    this.waitUntilReady();
    readSummary();
  }

  readColumns(): Cypress.Chainable<string[]> {
    return cy.get("thead th").then(($ths) => [...$ths].map((th) => th.textContent?.trim() ?? ""));
  }

  isNavLinkHighlighted(): Cypress.Chainable<boolean> {
    return clientHeader
      .link("My Purchases")
      .then(($link) => $link.hasClass("active") || $link.attr("aria-current") === "page");
  }

  readRows(): Cypress.Chainable<PurchaseRowSnapshot[]> {
    return cy.get("tbody").then(($tbody) => {
      const $rows = $tbody.find("tr").filter((_, tr) => Cypress.$(tr).find("td").length >= 5);
      const rows: PurchaseRowSnapshot[] = [];
      $rows.each((_, tr) => {
        const $cells = Cypress.$(tr).find("td");
        rows.push({
          plant: $cells.eq(0).text().trim(),
          quantity: toNumber($cells.eq(1).text()),
          unitPrice: $cells.eq(2).text().trim(),
          totalPrice: $cells.eq(3).text().trim(),
          purchaseDate: $cells.eq(4).text().trim(),
          hasActionButtons:
            Cypress.$(tr)
              .find("button")
              .filter((_, b) => /edit|cancel|delete/i.test(b.textContent ?? "")).length > 0,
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

  readTotalCount(): Cypress.Chainable<number> {
    return readSummary().then((summary) => summary.total);
  }

  clickFirstPlantLink(): Cypress.Chainable<string> {
    cy.get("tbody tr").first().find("td").first().find("a").click();
    this.waitUntilReady();
    return cy.location("pathname");
  }

  containsPlantText(plantName: string): Cypress.Chainable<boolean> {
    return cy.get("body").then(($body) => $body.text().includes(plantName));
  }

  toggleSortColumn(column: string): Cypress.Chainable<{ firstAttr: string | undefined; secondAttr: string | undefined }> {
    listPage.sortBy(column);
    return listPage
      .columnHeader(column)
      .invoke("attr", "aria-sort")
      .then((firstAttr) => {
        listPage.sortBy(column);
        return listPage
          .columnHeader(column)
          .invoke("attr", "aria-sort")
          .then((secondAttr) => ({ firstAttr, secondAttr }));
      });
  }

  clickNonSortableHeader(column: string): Cypress.Chainable<{
    beforeUnitClick: PurchaseRowSnapshot[];
    afterUnitClick: PurchaseRowSnapshot[];
  }> {
    return this.readRows().then((beforeUnitClick) => {
      cy.contains("thead th", exactly(column)).click();
      return this.readRows().then((afterUnitClick) => ({ beforeUnitClick, afterUnitClick }));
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
}

export const purchasesPage = new PurchasesPage("/client/purchases");

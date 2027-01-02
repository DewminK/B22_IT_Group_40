/** Page Object for the Admin category list page (/admin/categories). */
import { exactly, openDeleteDialog, searchCategory, waitForListReload } from "../../ui";

class CategoryListPage {
  readonly path = "/admin/categories";

  // ---------------- elements on the page
  rows() { return cy.get("tbody tr"); }
  columnHeaders() { return cy.get("thead th"); }
  nameCell(text: RegExp) { return cy.contains("tbody tr td:nth-child(2)", text); }
  categoryName(text: string | RegExp) { return cy.contains("tbody td.category-name", text); }
  categoryNames() { return cy.get("tbody td.category-name"); }
  emptyMessage() { return cy.get('[data-testid="categories-empty"]'); }
  summary() { return cy.get('[data-testid="list-summary"]'); }
  searchBox() { return cy.get('[data-testid="category-search"]'); }
  parentFilter() { return cy.get('[data-testid="category-parent-filter"]'); }
  resetButton() { return cy.get('[data-testid="category-reset-button"]'); }
  addButton() { return cy.contains("a, button", exactly("Add Category")); }
  columnLabel(column: string) { return cy.contains("th[data-sort] .sort-label", exactly(column)); }
  nameColumnHeader() { return cy.get('th[data-sort="name"]'); }
  editLink(name: string) { return cy.get(`a[aria-label="Edit ${name}"]`); }
  pagination() { return cy.get('[data-testid="pagination"]'); }
  currentPageButton() { return cy.get('[data-testid="pagination"] button[aria-current="page"]'); }
  nextPageButton() { return cy.get('[data-testid="pagination"] button[aria-label="Next page"]'); }
  previousPageButton() { return cy.get('[data-testid="pagination"] button[aria-label="Previous page"]'); }
  successAlert() { return cy.get('[data-testid="page-alert"] .alert-success'); }
  errorAlertText() { return cy.get('[data-testid="page-alert"] .alert-danger .alert-text'); }

  // use these three inside pagination().within()
  pagerPreviousButton() { return cy.get('button[aria-label="Previous page"]'); }
  pagerNextButton() { return cy.get('button[aria-label="Next page"]'); }
  pagerNumberButtons() { return cy.get('button[aria-label^="Page "]'); }

  // ---------------- delete confirmation dialog
  confirmDialog() { return cy.get("#confirm-dialog"); }
  confirmTitle() { return cy.get("#confirm-title"); }
  confirmMessage() { return cy.get('#confirm-dialog [data-testid="confirm-message"]'); }
  confirmDeleteButton() { return cy.get('#confirm-dialog [data-testid="confirm-ok"]'); }
  confirmCancelButton() { return cy.get('#confirm-dialog [data-testid="confirm-cancel"]'); }

  // ---------------- actions
  open(query = "") {
    cy.visit(`${this.path}${query}`);
  }

  /** Types a search term, presses Enter and waits for the new rows. */
  search(term: string) {
    cy.get("tbody tr", { log: false }).invoke("attr", "data-stale", "true");
    this.searchBox().clear().type(`${term}{enter}`);
    cy.get("tbody tr[data-stale]", { log: false }).should("not.exist");
  }

  /** Searches for one category by its exact name and waits until it is shown. */
  find(name: string) {
    searchCategory(name);
  }

  reset() {
    waitForListReload(() => {
      this.resetButton().click();
    });
  }

  goToNextPage() {
    waitForListReload(() => {
      this.nextPageButton().click();
    });
  }

  goToPreviousPage() {
    waitForListReload(() => {
      this.previousPageButton().click();
    });
  }

  clickAdd() {
    this.addButton().click();
  }

  openDeleteDialog(name: string) {
    openDeleteDialog(name);
  }
}

export const categoryListPage = new CategoryListPage();

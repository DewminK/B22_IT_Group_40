import { toNumber } from "../../context";
import { collectAllPages } from "../../ui";
import { BasePage } from "../common/BasePage";

class AdminList<Row> extends BasePage {
  constructor(path: string, private readonly readRow: ($row: JQuery<HTMLElement>) => Row) {
    super(path);
  }

  /** The cells of the first row, which is the newest record on the Sales page. */
  firstRowCells() { return cy.get("tbody tr").first().find("td"); }

  readAllRows(): Cypress.Chainable<{ rows: Row[]; total: number }> {
    this.waitUntilOpen();
    return collectAllPages(this.readRow);
  }
}

export const categoryList = new AdminList("/admin/categories", ($row) => $row.find(".category-parent").text().trim());

export const plantList = new AdminList("/admin/plants", ($row) => ({
  name: $row.find(".plant-name").text().trim(),
  quantity: toNumber($row.find(".quantity-value").text()),
}));

export const salesList = new AdminList("/admin/sales", ($row) => ({
  total: toNumber($row.find(".sale-total").text()),
  admin: $row.find(".customer-admin").length > 0,
}));

export const userList = new AdminList("/admin/users", ($row) => $row.find(".user-username").text().trim());

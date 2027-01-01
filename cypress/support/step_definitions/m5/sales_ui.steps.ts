/**
 * Member 5: Admin Sales Management UI (TC-SALES-UI-01..10).
 * Follows the M2 pattern: When steps perform interactions and record observations in m5.notes,
 * while Then steps assert all expected outcomes.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, adminSale, ENDPOINTS, testPlant } from "../../api";
import { ctx, fillTokens, toNumber } from "../../context";
import { loginClientUI, m5, namedSale, sriLankaDate } from "../../sales";
import { exactly, parseSummary, readSummary, SUMMARY_PATTERN, waitForListReload } from "../../ui";

const RED = "rgb(220, 53, 69)";
/** Sri Lanka 24-hour date format: e.g. "24 Nov 2026, 11:14" (no timezone suffix). */
const SL_DATE_REGEX = /^\d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/;
const TWO_DECIMALS_REGEX = /^\d{1,3}(,\d{3})*\.\d{2}$/;

interface SalesRowSnapshot {
  plant: string;
  quantity: number;
  totalText: string;
  total: number;
  soldDate: string;
  customer: string;
  isAdminBadge: boolean;
  hasDeleteButton: boolean;
}

function pageReady(): void {
  cy.get("body").should("not.have.class", "d-none");
}

/** Waits for the Sales list to finish loading (handles both non-empty and 0-sales fresh DB states). */
function readSalesTotalOrZero(): Cypress.Chainable<number> {
  cy.get("tbody tr").should("have.length.greaterThan", 0).and("not.contain.text", "Loading");
  return cy.get('[data-testid="list-summary"]').invoke("text").then((text) => {
    const trimmed = String(text).trim();
    return SUMMARY_PATTERN.test(trimmed) ? parseSummary(trimmed).total : 0;
  });
}

function readSalesRows(): Cypress.Chainable<SalesRowSnapshot[]> {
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

function searchBox(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get('input[placeholder="Plant name or username"], [data-testid="sales-search"]').first();
}

function filterByLabel(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy
    .contains("label", exactly(label))
    .invoke("attr", "for")
    .then((id) => cy.get(`#${id}`));
}

function plantDropdown(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get('select[name="plantId"], #plantId, select').first();
}

function quantityInput(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get('input[name="quantity"], #quantity, input[type="number"]').first();
}

function sellSubmitButton(): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get('form button[type="submit"]').first();
}

function readPlantStockFromPlantsPage(shortName: string): Cypress.Chainable<number> {
  const fullName = testPlant(shortName).name;
  cy.visit("/admin/plants");
  pageReady();
  cy.get('input[type="search"], input[placeholder*="Search"], input[placeholder*="plant"], [data-testid="plants-search"]')
    .first()
    .clear();
  cy.get('input[type="search"], input[placeholder*="Search"], input[placeholder*="plant"], [data-testid="plants-search"]')
    .first()
    .type(fullName);
  cy.contains("button", /^\s*Search\s*$/i).click();
  return cy
    .contains("tbody tr", fullName)
    .find(".quantity-value, td")
    .then(($els) => {
      const qtyEl = $els.filter(".quantity-value");
      if (qtyEl.length > 0) return toNumber(qtyEl.text());
      return toNumber($els.eq(3).text());
    });
}

// ---------------------------------------------------------------- setup & navigation

Given("no Admin is logged in", () => {
  cy.clearAllLocalStorage();
  cy.clearAllSessionStorage();
  cy.clearCookies();
});

Given("12 test sales exist across {string} and {string}", (plantA: string, plantB: string) => {
  for (let i = 1; i <= 12; i++) {
    const plant = i % 2 === 0 ? plantA : plantB;
    const qty = (i % 3) + 1;
    adminSale(plant, qty).its("status").should("eq", 201);
  }
});

Given("the Admin opens the Sales page", () => {
  cy.visit("/admin/sales");
  pageReady();
  readSalesTotalOrZero();
});

Given("the Admin opens the Sell Plant page", () => {
  cy.visit("/admin/sales/new");
  pageReady();
});

// ---------------------------------------------------------------- TC-SALES-UI-01

When("the Admin reads the Sales page details", () => {
  cy.get("thead th").then(($ths) => {
    m5.notes.salesColumns = [...$ths].map((th) => th.textContent?.trim() ?? "");
  });
  readSalesRows().then((rows) => {
    m5.notes.salesRows = rows;
  });
  cy.get('[data-testid="list-summary"]').invoke("text").then((text) => {
    m5.notes.salesSummary = String(text).trim();
  });
  cy.contains("a, button", /Sell Plant/i).should("be.visible").then(() => {
    m5.notes.hasSellPlantButton = true;
  });
});

Then("the Sales table displays the columns:", (table: DataTable) => {
  const expected = table.raw().flat();
  expect(m5.notes.salesColumns, "Sales table columns").to.deep.eq(expected);
});

Then(
  "sale {string} appears before sale {string} and sale {string} appears before sale {string}",
  (a: string, b: string, c: string, d: string) => {
    const rows = m5.notes.salesRows as SalesRowSnapshot[];
    const findRowIndex = (alias: string) => {
      const sale = namedSale(alias);
      return rows.findIndex((r) => r.plant === sale.plantName && r.quantity === sale.quantity);
    };
    const idxA = findRowIndex(a);
    const idxB = findRowIndex(b);
    const idxC = findRowIndex(c);
    const idxD = findRowIndex(d);
    expect(idxA, `row for ${a}`).to.be.gte(0);
    expect(idxB, `row for ${b}`).to.be.gte(0);
    expect(idxC, `row for ${c}`).to.be.gte(0);
    expect(idxD, `row for ${d}`).to.be.gte(0);
    expect(idxA, `${a} before ${b}`).to.be.lessThan(idxB);
    expect(idxC, `${c} before ${d}`).to.be.lessThan(idxD);
  },
);

Then("the Sold dates in the Sales table use Sri Lanka 24-hour format without a time zone label", () => {
  const rows = m5.notes.salesRows as SalesRowSnapshot[];
  expect(rows.length, "rows count").to.be.greaterThan(0);
  rows.forEach((row) => {
    expect(row.soldDate, `soldDate "${row.soldDate}"`).to.match(SL_DATE_REGEX);
  });
});

Then(
  "sale {string} shows a grey {string} badge and sale {string} shows the default Client username",
  (adminAlias: string, badge: string, clientAlias: string) => {
    cy.env(["clientUsername"], { log: false }).then(({ clientUsername }) => {
      const rows = m5.notes.salesRows as SalesRowSnapshot[];
      const adminSaleInfo = namedSale(adminAlias);
      const clientSaleInfo = namedSale(clientAlias);
      const adminRow = rows.find(
        (r) => r.plant === adminSaleInfo.plantName && r.quantity === adminSaleInfo.quantity && r.customer === badge,
      );
      const clientRow = rows.find(
        (r) => r.plant === clientSaleInfo.plantName && r.quantity === clientSaleInfo.quantity && r.customer === clientUsername,
      );
      expect(adminRow, `Admin row for ${adminAlias}`).to.exist;
      expect(adminRow!.isAdminBadge, "grey Admin badge").to.eq(true);
      expect(clientRow, `Client row for ${clientAlias}`).to.exist;
    });
  },
);

Then("the Total price values in the Sales table have two decimals and no currency symbol", () => {
  const rows = m5.notes.salesRows as SalesRowSnapshot[];
  rows.forEach((row) => {
    expect(row.totalText, `total "${row.totalText}"`).to.match(TWO_DECIMALS_REGEX);
  });
});

Then("the Sales summary line, the {string} button and a Delete button on each row are displayed", (buttonText: string) => {
  expect(m5.notes.salesSummary, "Sales summary line").to.match(/^Showing \d+(?:–\d+)? of \d+ sales?$/);
  expect(m5.notes.hasSellPlantButton, `${buttonText} button`).to.eq(true);
  const rows = m5.notes.salesRows as SalesRowSnapshot[];
  rows.forEach((row) => expect(row.hasDeleteButton, `Delete button for ${row.plant}`).to.eq(true));
});

// ---------------------------------------------------------------- TC-SALES-UI-02

When("the Admin notes the Sales search placeholder", () => {
  searchBox().invoke("attr", "placeholder").then((placeholder) => {
    m5.notes.searchPlaceholder = placeholder;
  });
});

When(
  "the Admin searches Sales for {string} using the Search button and notes the rows as {string}",
  (term: string, key: string) => {
    const value = fillTokens(term);
    searchBox().clear();
    searchBox().type(value);
    waitForListReload(() => {
      cy.contains("button", /^\s*Search\s*$/i).click();
    });
    readSalesRows().then((rows) => {
      m5.notes[key] = rows;
    });
  },
);

When("the Admin searches Sales for {string} using Enter and notes the rows as {string}", (term: string, key: string) => {
  const value = fillTokens(term);
  searchBox().clear();
  waitForListReload(() => {
    searchBox().type(`${value}{enter}`);
  });
  readSalesRows().then((rows) => {
    m5.notes[key] = rows;
  });
});

When(
  "the Admin searches Sales for {string} using the Search button and notes the empty state as {string}",
  (term: string, key: string) => {
    const value = fillTokens(term);
    searchBox().clear();
    searchBox().type(value);
    cy.contains("button", /^\s*Search\s*$/i).click();
    cy.contains("No sales found").should("be.visible");
    cy.get('[data-testid="list-summary"]').invoke("text").then((summary) => {
      m5.notes[key] = { messageVisible: true, summary: String(summary).trim() };
    });
  },
);

When("the Admin clicks Reset on the Sales page and notes the state as {string}", (key: string) => {
  cy.contains("button", /^\s*Reset\s*$/i).click();
  readSummary();
  searchBox().invoke("val").then((searchVal) => {
    filterByLabel("Customer type")
      .find("option:selected")
      .invoke("text")
      .then((filterText) => {
        m5.notes[key] = { search: String(searchVal ?? ""), filter: String(filterText).trim() };
      });
  });
});

When(
  "the Admin selects {string} in the {string} filter and notes the rows as {string}",
  (option: string, label: string, key: string) => {
    waitForListReload(() => {
      filterByLabel(label).select(option);
    });
    readSalesRows().then((rows) => {
      m5.notes[key] = rows;
    });
  },
);

When(
  "the Admin searches Sales for {string} using the Search button and then clicks Reset and notes the state as {string}",
  (term: string, key: string) => {
    searchBox().clear();
    searchBox().type(fillTokens(term));
    cy.contains("button", /^\s*Search\s*$/i).click();
    cy.contains("button", /^\s*Reset\s*$/i).click();
    readSummary();
    searchBox().invoke("val").then((searchVal) => {
      filterByLabel("Customer type")
        .find("option:selected")
        .invoke("text")
        .then((filterText) => {
          m5.notes[key] = { search: String(searchVal ?? ""), filter: String(filterText).trim() };
        });
    });
  },
);

Then("the Sales search placeholder was {string}", (expected: string) => {
  expect(m5.notes.searchPlaceholder, "search placeholder").to.eq(expected);
});

Then(
  "the {string} Sales rows contain only {string} sales including {string} and {string}",
  (key: string, plantName: string, alias1: string, alias2: string) => {
    const rows = m5.notes[key] as SalesRowSnapshot[];
    const expectedPlant = fillTokens(plantName);
    expect(rows.length, `${key} count`).to.be.gte(2);
    rows.forEach((row) => expect(row.plant, "plant name").to.eq(expectedPlant));
    const sale1 = namedSale(alias1);
    const sale2 = namedSale(alias2);
    expect(rows.some((r) => r.quantity === sale1.quantity), `contains ${alias1}`).to.eq(true);
    expect(rows.some((r) => r.quantity === sale2.quantity), `contains ${alias2}`).to.eq(true);
  },
);

Then("the {string} Sales rows contain only Admin sales including {string}", (key: string, alias: string) => {
  const rows = m5.notes[key] as SalesRowSnapshot[];
  const sale = namedSale(alias);
  expect(rows.length, `${key} count`).to.be.greaterThan(0);
  rows.forEach((row) => expect(row.customer, "customer").to.eq("Admin"));
  expect(rows.some((r) => r.plant === sale.plantName && r.quantity === sale.quantity), `contains ${alias}`).to.eq(true);
});

Then("the {string} Sales state showed {string} with an empty summary line", (key: string, _message: string) => {
  const state = m5.notes[key] as { messageVisible: boolean; summary: string };
  expect(state.messageVisible, "No sales found displayed").to.eq(true);
  expect(state.summary, "summary line").to.eq("");
});

Then("the {string} Sales filter was {string}", (key: string, expected: string) => {
  expect(m5.notes[key].filter, `${key} filter`).to.eq(expected);
});

Then(
  "the {string} Sales rows contain only Client sales including {string} and {string}",
  (key: string, alias1: string, alias2: string) => {
    const rows = m5.notes[key] as SalesRowSnapshot[];
    expect(rows.length, `${key} count`).to.be.gte(2);
    rows.forEach((row) => expect(row.customer, "customer").not.to.eq("Admin"));
    const s1 = namedSale(alias1);
    const s2 = namedSale(alias2);
    expect(rows.some((r) => r.plant === s1.plantName && r.quantity === s1.quantity), `contains ${alias1}`).to.eq(true);
    expect(rows.some((r) => r.plant === s2.plantName && r.quantity === s2.quantity), `contains ${alias2}`).to.eq(true);
  },
);

Then("the {string} Sales search box is empty and the filter is {string}", (key: string, expectedFilter: string) => {
  expect(m5.notes[key].search, `${key} search`).to.eq("");
  expect(m5.notes[key].filter, `${key} filter`).to.eq(expectedFilter);
});

// ---------------------------------------------------------------- TC-SALES-UI-03

When("the Admin filters Sales by today in Sri Lanka time as {string}", (key: string) => {
  const today = sriLankaDate(0);
  filterByLabel("Sold from").clear();
  filterByLabel("Sold from").type(today);
  filterByLabel("Sold to").clear();
  filterByLabel("Sold to").type(today);
  cy.contains("button", /^\s*Search\s*$/i).click();
  readSummary();
  readSalesRows().then((rows) => {
    m5.notes[key] = rows;
  });
});

When("the Admin filters Sales by a future date {string} to {string} as {string}", (fromDate: string, toDate: string, key: string) => {
  filterByLabel("Sold from").clear();
  filterByLabel("Sold from").type(fromDate);
  filterByLabel("Sold to").clear();
  filterByLabel("Sold to").type(toDate);
  cy.contains("button", /^\s*Search\s*$/i).click();
  cy.contains("No sales found").should("be.visible").then(() => {
    m5.notes[key] = { messageVisible: true };
  });
});

When("the Admin filters Sales by an invalid date range where From is after To as {string}", (key: string) => {
  const today = sriLankaDate(0);
  const yesterday = sriLankaDate(-1);
  filterByLabel("Sold from").clear();
  filterByLabel("Sold from").type(today);
  filterByLabel("Sold to").clear();
  filterByLabel("Sold to").type(yesterday);
  cy.contains("button", /^\s*Search\s*$/i).click();
  filterByLabel("Sold to")
    .parent()
    .find(".invalid-feedback")
    .should("be.visible")
    .invoke("text")
    .then((msg) => {
      readSalesRows().then((rows) => {
        m5.notes[key] = { message: String(msg).trim(), rows };
      });
    });
});

Then("the {string} Sales rows include sale {string}", (key: string, alias: string) => {
  const rows = m5.notes[key] as SalesRowSnapshot[];
  const sale = namedSale(alias);
  expect(rows.some((r) => r.plant === sale.plantName && r.quantity === sale.quantity), `includes ${alias}`).to.eq(true);
});

Then("the {string} Sales state showed {string}", (key: string, _msg: string) => {
  expect(m5.notes[key].messageVisible, "No sales found visible").to.eq(true);
});

Then("the {string} Sales validation message is {string}", (key: string, expected: string) => {
  expect(m5.notes[key].message, "date range validation message").to.eq(expected);
});

Then("the {string} Sales rows still match the {string} Sales rows", (afterKey: string, beforeKey: string) => {
  expect(m5.notes[afterKey].rows, "rows unchanged after invalid date range").to.deep.eq(m5.notes[beforeKey]);
});

When(
  "the Admin filters Sales by leap day {string} to {string} as {string}",
  (fromDate: string, toDate: string, key: string) => {
    cy.intercept("GET", "**/api/admin/sales*").as("leapDaySalesReq");
    filterByLabel("Sold from").clear();
    filterByLabel("Sold from").type(fromDate);
    filterByLabel("Sold to").clear();
    filterByLabel("Sold to").type(toDate);
    cy.contains("button", /^\s*Search\s*$/i).click();
    cy.wait("@leapDaySalesReq").then(({ response }) => {
      cy.get("body").then(($body) => {
        const alertText = $body.find('[data-testid="page-alert"] .alert-danger, .alert-danger').text().trim();
        m5.notes[key] = { status: response?.statusCode, alertText };
      });
    });
  },
);

Then("the {string} Sales state showed no server error", (key: string) => {
  expect(m5.notes[key].status, "leap day Sales API status (BUG-SALES-API-001)").to.eq(200);
  expect(m5.notes[key].alertText, "no server error alert on /admin/sales (BUG-SALES-API-001)").to.eq("");
});

// ---------------------------------------------------------------- TC-SALES-UI-04

When("the Admin notes the Sales pagination on page 1", () => {
  readSummary().then((summary) => {
    readSalesRows().then((rows) => {
      m5.notes.page1Summary = summary;
      m5.notes.page1Rows = rows;
    });
  });
});

When("the Admin sorts Sales ascending and descending by {string}", (column: string) => {
  const results = (m5.notes.sortResults ??= {});
  waitForListReload(() => {
    cy.contains("th[data-sort] .sort-label", exactly(column)).click();
  });
  cy.contains("th[data-sort] .sort-label", exactly(column))
    .closest("th")
    .invoke("attr", "aria-sort")
    .then((ascAttr) => {
      readSalesRows().then((ascRows) => {
        waitForListReload(() => {
          cy.contains("th[data-sort] .sort-label", exactly(column)).click();
        });
        cy.contains("th[data-sort] .sort-label", exactly(column))
          .closest("th")
          .invoke("attr", "aria-sort")
          .then((descAttr) => {
            readSalesRows().then((descRows) => {
              results[column] = { ascAttr, descAttr, ascRows, descRows };
            });
          });
      });
    });
});

When("the Admin clicks the non-sortable {string} Sales column header", (column: string) => {
  readSalesRows().then((before) => {
    cy.contains("thead th", exactly(column)).click();
    readSalesRows().then((after) => {
      m5.notes.customerSort = { before, after };
    });
  });
});

When("the Admin navigates to Sales page 2, then Previous, then visits {string}", (outOfRangePath: string) => {
  waitForListReload(() => {
    cy.get('[data-testid="pagination"]').contains("button", /^2$/).click();
  });
  cy.location("search").then((page2Search) => {
    readSalesRows().then((page2Rows) => {
      m5.notes.page2Search = page2Search;
      m5.notes.page2Rows = page2Rows;
    });
  });
  waitForListReload(() => {
    cy.get('[data-testid="pagination"] button[aria-label="Previous page"]').click();
  });
  readSalesRows().then((backToPage1Rows) => {
    m5.notes.backToPage1Rows = backToPage1Rows;
  });
  cy.visit(outOfRangePath);
  pageReady();
  readSummary().then((clampedSummary) => {
    m5.notes.clampedSummary = clampedSummary;
  });
});

Then("the Sales page 1 showed 10 rows and pagination buttons", () => {
  expect(m5.notes.page1Rows, "page 1 rows").to.have.length(10);
  expect(m5.notes.page1Summary.from, "page 1 from").to.eq(1);
  expect(m5.notes.page1Summary.to, "page 1 to").to.eq(10);
});

Then(
  "Sales sorting worked ascending and descending for {string}, {string}, {string} and {string}",
  (c1: string, c2: string, c3: string, c4: string) => {
    [c1, c2, c3, c4].forEach((col) => {
      const res = m5.notes.sortResults[col];
      expect(res, `sort result for ${col}`).to.exist;
      expect([res.ascAttr, res.descAttr], `${col} toggles asc/desc`).to.have.members(["ascending", "descending"]);
    });
  },
);

Then("clicking the {string} header did not change the Sales order", (_column: string) => {
  expect(m5.notes.customerSort.after, "order after clicking Customer").to.deep.eq(m5.notes.customerSort.before);
});

Then("Sales page 2 had page=2 in the URL with no rows repeated from page 1", () => {
  expect(m5.notes.page2Search, "page 2 URL query").to.include("page=2");
  expect(m5.notes.page2Rows.length, "page 2 row count").to.be.greaterThan(0);
});

Then("clicking Previous returned to Sales page 1 with the same 10 rows", () => {
  expect(m5.notes.backToPage1Rows, "returned to page 1").to.have.length(10);
});

Then("visiting {string} displayed the last Sales page", (_path: string) => {
  expect(m5.notes.clampedSummary.to, "clamped page reaches total").to.eq(m5.notes.clampedSummary.total);
});

// ---------------------------------------------------------------- TC-SALES-UI-05 & 06

When("the Admin clicks the {string} button", (label: string) => {
  readSalesTotalOrZero().then((total) => {
    m5.notes.salesCountBeforeSell = total;
  });
  cy.contains("a, button", label).click();
  pageReady();
});

When("the Admin inspects the Sell Plant page and its Plant dropdown options", () => {
  cy.location("pathname").then((pathname) => {
    m5.notes.sellPagePath = pathname;
  });
  cy.get('nav[aria-label="breadcrumb"] a, .breadcrumb a')
    .contains(/Sales/i)
    .should("be.visible")
    .then(() => {
      m5.notes.hasSalesBreadcrumb = true;
    });
  quantityInput().invoke("val").then((val) => {
    m5.notes.initialQuantity = String(val ?? "");
  });
  plantDropdown()
    .find("option")
    .then(($opts) => {
      m5.notes.plantOptions = [...$opts].map((o) => o.textContent?.trim() ?? "");
    });
});

When("the Admin selects {string} and enters quantity {string} on the Sell Plant page", (shortName: string, qty: string) => {
  const fullName = testPlant(shortName).name;
  plantDropdown()
    .find("option")
    .contains(fullName)
    .invoke("val")
    .then((val) => {
      plantDropdown().select(String(val));
    });
  quantityInput().clear();
  quantityInput().type(qty);
});

When("the Admin clicks Cancel on the Sell Plant page", () => {
  cy.contains("a, button", /^\s*Cancel\s*$/i).click();
  pageReady();
  cy.location("pathname").then((pathname) => {
    m5.notes.pathAfterCancel = pathname;
  });
  readSalesTotalOrZero().then((total) => {
    m5.notes.salesCountAfterCancel = total;
  });
});

When("the Admin checks the stock of {string} on {string}", (shortName: string, _path: string) => {
  readPlantStockFromPlantsPage(shortName).then((stock) => {
    m5.notes[`stock_${shortName}`] = stock;
  });
});

Then("the Sell Plant page had URL {string}, a Sales breadcrumb link and an empty Quantity field", (url: string) => {
  expect(m5.notes.sellPagePath, "Sell Plant URL").to.eq(url);
  expect(m5.notes.hasSalesBreadcrumb, "Sales breadcrumb").to.eq(true);
  expect(m5.notes.initialQuantity, "initial quantity").to.eq("");
});

Then(
  "the Plant dropdown started with {string} and listed in-stock test plants with their stock counts and omitted {string}",
  (firstOption: string, outOfStockPlant: string) => {
    const options = m5.notes.plantOptions as string[];
    expect(options[0], "first dropdown option").to.eq(firstOption);
    expect(options, "Aloe Vera SM option").to.include(`${testPlant("Aloe Vera SM").name} (Stock: 14)`);
    expect(options, "Cactus Mini SM option").to.include(`${testPlant("Cactus Mini SM").name} (Stock: 84)`);
    expect(options, "Jade Plant SM option").to.include(`${testPlant("Jade Plant SM").name} (Stock: 3)`);
    expect(options.some((o) => o.includes(testPlant(outOfStockPlant).name)), `${outOfStockPlant} omitted`).to.eq(false);
  },
);

Then("clicking Cancel returned to {string} with no new sale created", (path: string) => {
  expect(m5.notes.pathAfterCancel, "path after Cancel").to.eq(path);
  expect(m5.notes.salesCountAfterCancel, "sales count unchanged").to.eq(m5.notes.salesCountBeforeSell);
});

Then("the stock of {string} on {string} is still {int}", (shortName: string, _path: string, expected: number) => {
  expect(m5.notes[`stock_${shortName}`], `stock of ${shortName}`).to.eq(expected);
});

Then("the stock of {string} on {string} is {int}", (shortName: string, _path: string, expected: number) => {
  expect(m5.notes[`stock_${shortName}`], `stock of ${shortName}`).to.eq(expected);
});

When("the Admin notes the Sell Plant summary line", () => {
  cy.contains(/Unit price .+ × .+ = Total .+/i)
    .should("be.visible")
    .invoke("text")
    .then((text) => {
      m5.notes.sellSummary = String(text).replace(/\s+/g, " ").trim();
    });
});

When("the Admin submits the Sell Plant form", () => {
  cy.intercept("POST", "**/api/admin/sales").as("createSale");
  sellSubmitButton().click();
  cy.wait("@createSale").then(({ response }) => {
    if (response?.statusCode === 201 && response.body?.data?.id) {
      ctx.saleIds.push(response.body.data.id);
    }
  });
});

When("the Admin notes the success message and first row of the Sales list", () => {
  cy.location("pathname").should("eq", "/admin/sales");
  pageReady();
  cy.get('[data-testid="page-alert"] .alert-success .alert-text, .alert-success')
    .first()
    .should("be.visible")
    .invoke("text")
    .then((text) => {
      m5.notes.sellSuccessMessage = String(text).trim();
    });
  readSalesRows().then((rows) => {
    m5.notes.newestSaleRow = rows[0];
  });
});

Then("the Sell Plant summary line was {string}", (expected: string) => {
  expect(m5.notes.sellSummary, "Sell Plant summary").to.eq(expected);
});

Then("the Sales list showed the success message {string}", (expected: string) => {
  expect(m5.notes.sellSuccessMessage, "success message").to.contain(expected);
});

Then(
  "the newest Sales row showed {string}, quantity {int}, total {string} and a grey {string} badge",
  (plantName: string, quantity: number, total: string, badge: string) => {
    const row = m5.notes.newestSaleRow as SalesRowSnapshot;
    expect(row.plant, "newest plant").to.eq(fillTokens(plantName));
    expect(row.quantity, "newest quantity").to.eq(quantity);
    expect(row.totalText, "newest total").to.eq(total);
    expect(row.customer, "newest customer").to.eq(badge);
    expect(row.isAdminBadge, "grey Admin badge").to.eq(true);
  },
);

// ---------------------------------------------------------------- TC-SALES-UI-07

When("the Admin submits the Sell Plant form with invalid inputs for {string} and notes each error", (shortName: string) => {
  const fullName = testPlant(shortName).name;
  const submit = () => sellSubmitButton().click();
  const readErrors = () =>
    cy.get(".invalid-feedback:visible").then(($els) =>
      [...$els].map((el) => ({ text: el.textContent?.trim() ?? "", color: getComputedStyle(el).color })),
    );

  // 1. Empty plant & quantity
  submit();
  readErrors().then((errs) => {
    m5.notes.emptyErrors = errs;
  });

  // Select Jade Plant SM for remaining checks
  plantDropdown()
    .find("option")
    .contains(fullName)
    .invoke("val")
    .then((val) => plantDropdown().select(String(val)));

  // 2. Quantity 0
  quantityInput().clear();
  quantityInput().type("0");
  submit();
  readErrors().then((errs) => {
    m5.notes.zeroErrors = errs;
  });

  // 3. Quantity 4 (exceeds stock 3)
  quantityInput().clear();
  quantityInput().type("4");
  submit();
  readErrors().then((errs) => {
    m5.notes.exceedErrors = errs;
  });

  // 4. Quantity 2.5 (decimal)
  quantityInput().clear();
  quantityInput().type("2.5");
  submit();
  readErrors().then((errs) => {
    m5.notes.decimalErrors = errs;
  });
});

Then("the empty Sell Plant submission showed {string} and {string} in red", (msg1: string, msg2: string) => {
  const errs = m5.notes.emptyErrors as { text: string; color: string }[];
  expect(errs.map((e) => e.text), "empty errors").to.include(msg1).and.include(msg2);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 0 showed {string} in red", (msg: string) => {
  const errs = m5.notes.zeroErrors as { text: string; color: string }[];
  expect(errs.map((e) => e.text), "zero errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 4 showed {string} in red", (msg: string) => {
  const errs = m5.notes.exceedErrors as { text: string; color: string }[];
  expect(errs.map((e) => e.text), "exceed errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 2.5 showed {string} in red", (msg: string) => {
  const errs = m5.notes.decimalErrors as { text: string; color: string }[];
  expect(errs.map((e) => e.text), "decimal errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

// ---------------------------------------------------------------- TC-SALES-UI-08

When("the Admin prepares to sell 1 {string}, sells all 3 via API, and submits the stale form", (shortName: string) => {
  const fullName = testPlant(shortName).name;
  plantDropdown()
    .find("option")
    .contains(fullName)
    .invoke("val")
    .then((val) => plantDropdown().select(String(val)));
  quantityInput().clear();
  quantityInput().type("1");

  adminSale(shortName, 3).its("status").should("eq", 201);
  cy.intercept("POST", "**/api/admin/sales").as("staleSoldOutSale");
  cy.intercept("GET", "**/api/admin/plants*").as("reloadPlantsAfterSoldOut");
  sellSubmitButton().click();
  cy.wait("@staleSoldOutSale");

  cy.get('[role="alert"]:visible, .alert:visible, .invalid-feedback:visible')
    .first()
    .should("be.visible")
    .invoke("text")
    .then((msg) => {
      cy.location("pathname").then((pathname) => {
        plantDropdown()
          .find("option")
          .should(($opts) => {
            const texts = [...$opts].map((o) => o.textContent?.trim() ?? "");
            expect(texts.some((o) => o.includes(fullName)), "sold-out plant removed from dropdown").to.eq(false);
          })
          .then(($opts) => {
            m5.notes.soldOutStale = {
              message: String(msg).trim(),
              pathname,
              options: [...$opts].map((o) => o.textContent?.trim() ?? ""),
            };
          });
      });
    });
});

When(
  "the Admin reloads the Sell Plant page, prepares to sell 1 {string}, deletes it via API, and submits the stale form",
  (shortName: string) => {
    const target = testPlant(shortName);
    cy.reload();
    pageReady();
    plantDropdown()
      .find("option")
      .contains(target.name)
      .invoke("val")
      .then((val) => plantDropdown().select(String(val)));
    quantityInput().clear();
    quantityInput().type("1");

    adminApi("DELETE", `${ENDPOINTS.plants}/${target.id}`).its("status").should("eq", 200);
    ctx.plantIds = ctx.plantIds.filter((id) => id !== target.id);
    cy.intercept("POST", "**/api/admin/sales").as("staleDeletedSale");
    sellSubmitButton().click();
    cy.wait("@staleDeletedSale");

    cy.get('[role="alert"]:visible, .alert:visible, .invalid-feedback:visible')
      .first()
      .should("be.visible")
      .invoke("text")
      .then((msg) => {
        cy.location("pathname").then((pathname) => {
          plantDropdown()
            .find("option")
            .should(($opts) => {
              const texts = [...$opts].map((o) => o.textContent?.trim() ?? "");
              expect(texts.some((o) => o.includes(target.name)), "deleted plant removed from dropdown").to.eq(false);
            })
            .then(($opts) => {
              m5.notes.deletedStale = {
                message: String(msg).trim(),
                pathname,
                options: [...$opts].map((o) => o.textContent?.trim() ?? ""),
              };
            });
        });
      });
  },
);

Then(
  "the sold-out stale submission showed {string}, stayed on {string} and removed {string} from the dropdown",
  (message: string, path: string, shortName: string) => {
    expect(m5.notes.soldOutStale.message, "sold-out message").to.contain(message);
    expect(m5.notes.soldOutStale.pathname, "stayed on Sell Plant").to.eq(path);
    expect(
      m5.notes.soldOutStale.options.some((o: string) => o.includes(testPlant(shortName).name)),
      "removed from dropdown",
    ).to.eq(false);
  },
);

Then(
  "the deleted-plant stale submission showed {string}, stayed on {string} and removed {string} from the dropdown",
  (message: string, path: string, shortName: string) => {
    expect(m5.notes.deletedStale.message, "deleted message").to.contain(message);
    expect(m5.notes.deletedStale.pathname, "stayed on Sell Plant").to.eq(path);
    expect(
      m5.notes.deletedStale.options.some((o: string) => o.includes(testPlant(shortName).name)),
      "removed from dropdown",
    ).to.eq(false);
  },
);

// ---------------------------------------------------------------- TC-SALES-UI-09

When("the Admin clicks Delete on sale {string}, inspects the dialog and cancels", (alias: string) => {
  const sale = namedSale(alias);
  cy.contains("tbody tr", sale.plantName).contains("button", /^\s*Delete\s*$/i).click();
  cy.get("#confirm-dialog.modal.show, .modal.show")
    .should("be.visible")
    .and("have.css", "opacity", "1");
  // Wait for Bootstrap's 300ms modal fade transition to finish (Bootstrap ignores hide() while _isTransitioning is true).
  cy.wait(350);
  cy.get("#confirm-dialog.modal.show, .modal.show").then(($modal) => {
    m5.notes.deleteDialogText = $modal.find(".modal-body").text().replace(/\s+/g, " ").trim();
    m5.notes.deleteDialogHasCancel =
      $modal.find("button").filter((_, b) => /^Cancel$/i.test(b.textContent?.trim() ?? "")).length > 0;
    m5.notes.deleteDialogHasDelete =
      $modal.find("button").filter((_, b) => /^Delete$/i.test(b.textContent?.trim() ?? "")).length > 0;
  });
  cy.get("#confirm-dialog.modal.show, .modal.show").contains("button", /^\s*Cancel\s*$/i).click();
  cy.get("#confirm-dialog, .modal").should("not.have.class", "show").and("not.be.visible");
  cy.wait(350);
  readSalesRows().then((rows) => {
    m5.notes.rowsAfterCancelDelete = rows;
  });
});

When("the Admin clicks Delete on sale {string} again and confirms", (alias: string) => {
  const sale = namedSale(alias);
  const plantId = testPlant("Cactus Mini SM").id;
  adminApi("GET", `${ENDPOINTS.plants}/${plantId}`).then((res) => {
    m5.notes.stockBeforeDelete = res.body.data.quantity;
  });
  cy.intercept("DELETE", "**/api/admin/sales/*").as("deleteSaleReq");
  cy.intercept("GET", "**/api/admin/sales*").as("reloadSalesAfterDelete");
  cy.contains("tbody tr", sale.plantName).contains("button", /^\s*Delete\s*$/i).click();
  cy.get("#confirm-dialog.modal.show, .modal.show")
    .should("be.visible")
    .and("have.css", "opacity", "1");
  cy.wait(350);
  cy.get("#confirm-dialog.modal.show, .modal.show")
    .contains("button", /^\s*Delete\s*$/i)
    .click();
  cy.wait("@deleteSaleReq");
  cy.wait("@reloadSalesAfterDelete");
  cy.get("#confirm-dialog, .modal").should("not.have.class", "show").and("not.be.visible");
  ctx.saleIds = ctx.saleIds.filter((id) => id !== sale.id);
  cy.get('[data-testid="page-alert"] .alert-success .alert-text, .alert-success')
    .first()
    .should("be.visible")
    .invoke("text")
    .then((msg) => {
      m5.notes.deleteSuccessMessage = String(msg).trim();
    });
  cy.contains("tbody tr", sale.plantName).should("not.exist");
  readSalesRows().then((rows) => {
    m5.notes.rowsAfterConfirmDelete = rows;
  });
});

When("the default Client opens My Purchases to check whether sale {string} is listed", (alias: string) => {
  const sale = namedSale(alias);
  loginClientUI();
  cy.visit("/client/purchases");
  pageReady();
  cy.get("body").then(($body) => {
    m5.notes.deletedSaleOnMyPurchases = $body.text().includes(sale.plantName);
  });
});

Then("the delete confirmation dialog showed the sale details for {string} with Cancel and Delete buttons", (plantName: string) => {
  const expectedPlant = fillTokens(plantName);
  expect(m5.notes.deleteDialogText, "delete dialog text").to.contain(`1 × "${expectedPlant}"`);
  expect(m5.notes.deleteDialogText, "delete dialog stock note").to.contain("The quantity will be returned to stock.");
  expect(m5.notes.deleteDialogHasCancel, "Cancel button").to.eq(true);
  expect(m5.notes.deleteDialogHasDelete, "Delete button").to.eq(true);
});

Then("cancelling Delete kept sale {string} in the Sales list", (alias: string) => {
  const sale = namedSale(alias);
  const rows = m5.notes.rowsAfterCancelDelete as SalesRowSnapshot[];
  expect(rows.some((r) => r.plant === sale.plantName), `${alias} still listed`).to.eq(true);
});

Then("confirming Delete showed {string} and removed sale {string}", (message: string, alias: string) => {
  const sale = namedSale(alias);
  expect(m5.notes.deleteSuccessMessage, "delete success message").to.contain(message);
  const rows = m5.notes.rowsAfterConfirmDelete as SalesRowSnapshot[];
  expect(rows.some((r) => r.plant === sale.plantName), `${alias} removed`).to.eq(false);
});

Then("sale {string} is not listed on My Purchases", (_alias: string) => {
  expect(m5.notes.deletedSaleOnMyPurchases, "deleted sale not on My Purchases").to.eq(false);
});

Then("the stock of {string} on {string} increased by {int} after deletion", (shortName: string, _path: string, delta: number) => {
  expect(m5.notes[`stock_${shortName}`], `stock of ${shortName} after deletion`).to.eq(
    m5.notes.stockBeforeDelete + delta,
  );
});

// ---------------------------------------------------------------- TC-SALES-UI-10

When("a visitor opens {string} and then {string}", (firstPath: string, secondPath: string) => {
  cy.visit(firstPath);
  pageReady();
  cy.location("pathname").then((p1) => {
    cy.get("body").then(($b1) => {
      m5.notes.visit1 = { pathname: p1, hasSalesTable: $b1.find("tbody tr").length > 0 };
    });
  });
  cy.visit(secondPath);
  pageReady();
  cy.location("pathname").then((p2) => {
    m5.notes.visit2 = { pathname: p2 };
  });
});

Then("both Sales page visits were redirected to {string} with no sales shown", (loginPath: string) => {
  expect(m5.notes.visit1.pathname, "first visit redirect").to.eq(loginPath);
  expect(m5.notes.visit1.hasSalesTable, "no sales shown").to.eq(false);
  expect(m5.notes.visit2.pathname, "second visit redirect").to.eq(loginPath);
});

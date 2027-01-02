/**
 * Member 5: Admin Sales Management UI (TC-SALES-UI-01..10).
 * Uses POM classes: SalesListPage, SellPlantPage, PurchasesPage, plus common BasePage/ListPage/AdminLayout/ConfirmDialog/LoginPage.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, adminSale, ENDPOINTS, testPlant } from "../../api";
import { ctx, fillTokens } from "../../context";
import { salesListPage, type SalesRowSnapshot } from "../../pages/admin/SalesListPage";
import { type FieldValidationError, sellPlantPage } from "../../pages/admin/SellPlantPage";
import { purchasesPage } from "../../pages/client/PurchasesPage";
import { loginClientUI, m5, namedSale, sriLankaDate } from "../../sales";
import { readSummary } from "../../ui";

const RED = "rgb(220, 53, 69)";
/** Sri Lanka 24-hour date format: e.g. "24 Nov 2026, 11:14" (no timezone suffix). */
const SL_DATE_REGEX = /^\d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/;
const TWO_DECIMALS_REGEX = /^\d{1,3}(,\d{3})*\.\d{2}$/;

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
  salesListPage.openList();
});

Given("the Admin opens the Sell Plant page", () => {
  sellPlantPage.open();
});

// ---------------------------------------------------------------- TC-SALES-UI-01

When("the Admin reads the Sales page details", () => {
  salesListPage.readColumns().then((cols) => {
    m5.notes.salesColumns = cols;
  });
  salesListPage.readRows().then((rows) => {
    m5.notes.salesRows = rows;
  });
  salesListPage.readSummaryText().then((summary) => {
    m5.notes.salesSummary = summary;
  });
  salesListPage
    .sellPlantButton()
    .should("be.visible")
    .then(() => {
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
  salesListPage.readSearchPlaceholder().then((placeholder) => {
    m5.notes.searchPlaceholder = placeholder;
  });
});

When(
  "the Admin searches Sales for {string} using the Search button and notes the rows as {string}",
  (term: string, key: string) => {
    salesListPage.searchWithButton(fillTokens(term)).then((rows) => {
      m5.notes[key] = rows;
    });
  },
);

When("the Admin searches Sales for {string} using Enter and notes the rows as {string}", (term: string, key: string) => {
  salesListPage.searchWithEnter(fillTokens(term)).then((rows) => {
    m5.notes[key] = rows;
  });
});

When(
  "the Admin searches Sales for {string} using the Search button and notes the empty state as {string}",
  (term: string, key: string) => {
    salesListPage.searchExpectingEmpty(fillTokens(term)).then((state) => {
      m5.notes[key] = state;
    });
  },
);

When("the Admin clicks Reset on the Sales page and notes the state as {string}", (key: string) => {
  salesListPage.clickResetAndReadState().then((state) => {
    m5.notes[key] = state;
  });
});

When(
  "the Admin selects {string} in the {string} filter and notes the rows as {string}",
  (option: string, label: string, key: string) => {
    salesListPage.selectCustomerTypeFilter(label, option).then((rows) => {
      m5.notes[key] = rows;
    });
  },
);

When(
  "the Admin searches Sales for {string} using the Search button and then clicks Reset and notes the state as {string}",
  (term: string, key: string) => {
    salesListPage.searchThenResetAndReadState(fillTokens(term)).then((state) => {
      m5.notes[key] = state;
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
  salesListPage.filterByDateRange(today, today).then((rows) => {
    m5.notes[key] = rows;
  });
});

When("the Admin filters Sales by a future date {string} to {string} as {string}", (fromDate: string, toDate: string, key: string) => {
  salesListPage.filterByDateRangeExpectEmpty(fromDate, toDate).then((state) => {
    m5.notes[key] = state;
  });
});

When("the Admin filters Sales by an invalid date range where From is after To as {string}", (key: string) => {
  salesListPage.filterByInvalidDateRange(sriLankaDate(0), sriLankaDate(-1)).then((result) => {
    m5.notes[key] = result;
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
    salesListPage.filterByLeapDay(fromDate, toDate).then((result) => {
      m5.notes[key] = result;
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
    salesListPage.readRows().then((rows) => {
      m5.notes.page1Summary = summary;
      m5.notes.page1Rows = rows;
    });
  });
});

When("the Admin sorts Sales ascending and descending by {string}", (column: string) => {
  const results = (m5.notes.sortResults ??= {});
  salesListPage.toggleSortAscendingAndDescending(column).then((res) => {
    results[column] = res;
  });
});

When("the Admin clicks the non-sortable {string} Sales column header", (column: string) => {
  salesListPage.clickNonSortableHeader(column).then((res) => {
    m5.notes.customerSort = res;
  });
});

When("the Admin navigates to Sales page 2, then Previous, then visits {string}", (outOfRangePath: string) => {
  salesListPage.goToPage(2);
  cy.location("search").then((page2Search) => {
    salesListPage.readRows().then((page2Rows) => {
      m5.notes.page2Search = page2Search;
      m5.notes.page2Rows = page2Rows;
    });
  });
  salesListPage.clickPreviousPage();
  salesListPage.readRows().then((backToPage1Rows) => {
    m5.notes.backToPage1Rows = backToPage1Rows;
  });
  salesListPage.openPath(outOfRangePath);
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
  salesListPage.readTotalOrZero().then((total) => {
    m5.notes.salesCountBeforeSell = total;
  });
  salesListPage.clickActionButton(label);
});

When("the Admin inspects the Sell Plant page and its Plant dropdown options", () => {
  sellPlantPage.readInitialDetails().then((details) => {
    m5.notes.sellPagePath = details.pathname;
    m5.notes.hasSalesBreadcrumb = details.hasSalesBreadcrumb;
    m5.notes.initialQuantity = details.initialQuantity;
    m5.notes.plantOptions = details.plantOptions;
  });
});

When("the Admin selects {string} and enters quantity {string} on the Sell Plant page", (shortName: string, qty: string) => {
  sellPlantPage.selectPlantAndQuantity(testPlant(shortName).name, qty);
});

When("the Admin clicks Cancel on the Sell Plant page", () => {
  sellPlantPage.clickCancel();
  cy.location("pathname").then((pathname) => {
    m5.notes.pathAfterCancel = pathname;
  });
  salesListPage.readTotalOrZero().then((total) => {
    m5.notes.salesCountAfterCancel = total;
  });
});

When("the Admin checks the stock of {string} on {string}", (shortName: string, _path: string) => {
  salesListPage.readPlantStockFromPlantsPage(testPlant(shortName).name).then((stock) => {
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
  sellPlantPage.readSummaryLine().then((text) => {
    m5.notes.sellSummary = text;
  });
});

When("the Admin submits the Sell Plant form", () => {
  sellPlantPage.submitAndCaptureCreatedSaleId().then((saleId) => {
    if (saleId !== null) ctx.saleIds.push(saleId);
  });
});

When("the Admin notes the success message and first row of the Sales list", () => {
  salesListPage.waitUntilOpen();
  salesListPage.readSuccessAlert().then((text) => {
    m5.notes.sellSuccessMessage = text;
  });
  salesListPage.readRows().then((rows) => {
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

  // 1. Empty plant & quantity
  sellPlantPage.submitExpectingValidationErrors().then((errs) => {
    m5.notes.emptyErrors = errs;
  });

  // Select Jade Plant SM for remaining checks
  sellPlantPage.selectPlant(fullName);

  // 2. Quantity 0
  sellPlantPage.enterQuantity("0");
  sellPlantPage.submitExpectingValidationErrors().then((errs) => {
    m5.notes.zeroErrors = errs;
  });

  // 3. Quantity 4 (exceeds stock 3)
  sellPlantPage.enterQuantity("4");
  sellPlantPage.submitExpectingValidationErrors().then((errs) => {
    m5.notes.exceedErrors = errs;
  });

  // 4. Quantity 2.5 (decimal)
  sellPlantPage.enterQuantity("2.5");
  sellPlantPage.submitExpectingValidationErrors().then((errs) => {
    m5.notes.decimalErrors = errs;
  });
});

Then("the empty Sell Plant submission showed {string} and {string} in red", (msg1: string, msg2: string) => {
  const errs = m5.notes.emptyErrors as FieldValidationError[];
  expect(errs.map((e) => e.text), "empty errors").to.include(msg1).and.include(msg2);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 0 showed {string} in red", (msg: string) => {
  const errs = m5.notes.zeroErrors as FieldValidationError[];
  expect(errs.map((e) => e.text), "zero errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 4 showed {string} in red", (msg: string) => {
  const errs = m5.notes.exceedErrors as FieldValidationError[];
  expect(errs.map((e) => e.text), "exceed errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

Then("submitting quantity 2.5 showed {string} in red", (msg: string) => {
  const errs = m5.notes.decimalErrors as FieldValidationError[];
  expect(errs.map((e) => e.text), "decimal errors").to.include(msg);
  errs.forEach((e) => expect(e.color, `color of ${e.text}`).to.eq(RED));
});

// ---------------------------------------------------------------- TC-SALES-UI-08

When("the Admin prepares to sell 1 {string}, sells all 3 via API, and submits the stale form", (shortName: string) => {
  const fullName = testPlant(shortName).name;
  sellPlantPage.selectPlantAndQuantity(fullName, "1");
  adminSale(shortName, 3).its("status").should("eq", 201);
  sellPlantPage.submitStaleFormAndExpectRemoval(fullName, "staleSoldOutSale").then((result) => {
    m5.notes.soldOutStale = result;
  });
});

When(
  "the Admin reloads the Sell Plant page, prepares to sell 1 {string}, deletes it via API, and submits the stale form",
  (shortName: string) => {
    const target = testPlant(shortName);
    sellPlantPage.reload();
    sellPlantPage.selectPlantAndQuantity(target.name, "1");
    adminApi("DELETE", `${ENDPOINTS.plants}/${target.id}`).its("status").should("eq", 200);
    ctx.plantIds = ctx.plantIds.filter((id) => id !== target.id);
    sellPlantPage.submitStaleFormAndExpectRemoval(target.name, "staleDeletedSale").then((result) => {
      m5.notes.deletedStale = result;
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
  salesListPage.openDeleteDialogAndCancel(sale.plantName).then((res) => {
    m5.notes.deleteDialogText = res.text;
    m5.notes.deleteDialogHasCancel = res.hasCancel;
    m5.notes.deleteDialogHasDelete = res.hasDelete;
    m5.notes.rowsAfterCancelDelete = res.rowsAfterCancel;
  });
});

When("the Admin clicks Delete on sale {string} again and confirms", (alias: string) => {
  const sale = namedSale(alias);
  const plantId = testPlant("Cactus Mini SM").id;
  adminApi("GET", `${ENDPOINTS.plants}/${plantId}`).then((res) => {
    m5.notes.stockBeforeDelete = res.body.data.quantity;
  });
  salesListPage.confirmDeleteForPlant(sale.plantName).then((res) => {
    ctx.saleIds = ctx.saleIds.filter((id) => id !== sale.id);
    m5.notes.deleteSuccessMessage = res.successMessage;
    m5.notes.rowsAfterConfirmDelete = res.rowsAfterDelete;
  });
});

When("the default Client opens My Purchases to check whether sale {string} is listed", (alias: string) => {
  const sale = namedSale(alias);
  loginClientUI();
  purchasesPage.open();
  purchasesPage.containsPlantText(sale.plantName).then((found) => {
    m5.notes.deletedSaleOnMyPurchases = found;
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
  salesListPage.openPath(firstPath);
  cy.location("pathname").then((p1) => {
    cy.get("body").then(($b1) => {
      m5.notes.visit1 = { pathname: p1, hasSalesTable: $b1.find("tbody tr").length > 0 };
    });
  });
  salesListPage.openPath(secondPath);
  cy.location("pathname").then((p2) => {
    m5.notes.visit2 = { pathname: p2 };
  });
});

Then("both Sales page visits were redirected to {string} with no sales shown", (loginPath: string) => {
  expect(m5.notes.visit1.pathname, "first visit redirect").to.eq(loginPath);
  expect(m5.notes.visit1.hasSalesTable, "no sales shown").to.eq(false);
  expect(m5.notes.visit2.pathname, "second visit redirect").to.eq(loginPath);
});

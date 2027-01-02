/**
 * Member 5: Client My Purchases UI (TC-PUR-UI-01..05).
 * Uses POM classes: PurchasesPage, SalesListPage, plus common BasePage/ListPage/ClientHeader/LoginPage.
 */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, adminListAll, clientPurchase, ENDPOINTS, testPlant } from "../../api";
import { fillTokens } from "../../context";
import { salesListPage } from "../../pages/admin/SalesListPage";
import { type PurchaseRowSnapshot, purchasesPage } from "../../pages/client/PurchasesPage";
import { clientLoginPage } from "../../pages/common/LoginPage";
import { loginClientUI, m5, namedSale, type SaleRecord } from "../../sales";

const TWO_DECIMALS_REGEX = /^\d{1,3}(,\d{3})*\.\d{2}$/;

// ---------------------------------------------------------------- setup

Given("no Client is logged in", () => {
  cy.clearAllLocalStorage();
  cy.clearAllSessionStorage();
  cy.clearCookies();
});

Given("the default Client has made {int} purchases of {int} {string}", (count: number, qty: number, plant: string) => {
  for (let i = 0; i < count; i++) {
    clientPurchase(plant, qty).its("status").should("eq", 201);
  }
});

Given("the default Client logs in via UI and opens My Purchases", () => {
  loginClientUI();
  purchasesPage.openList();
});

// ---------------------------------------------------------------- TC-PUR-UI-01

When("a Guest opens {string}", (path: string) => {
  cy.visit(path);
  purchasesPage.waitUntilReady();
  cy.location().then((loc) => {
    m5.notes.guestRedirectPathname = loc.pathname;
    m5.notes.guestRedirectReturnTo = new URLSearchParams(loc.search).get("returnTo");
  });
});

When("the default Client logs in on the Client login page", () => {
  cy.env(["clientUsername", "clientPassword"], { log: false }).then(({ clientUsername, clientPassword }) => {
    clientLoginPage.logIn(String(clientUsername), String(clientPassword));
    cy.location("pathname").should("not.eq", clientLoginPage.path);
    purchasesPage.waitUntilReady();
  });
});

Then("the Guest was redirected to {string} with returnTo {string}", (loginPath: string, returnTo: string) => {
  expect(m5.notes.guestRedirectPathname, "redirect pathname").to.eq(loginPath);
  expect(m5.notes.guestRedirectReturnTo, "returnTo query param").to.eq(returnTo);
});

// ---------------------------------------------------------------- TC-PUR-UI-02

When(
  "the default Client opens My Purchases, inspects the columns, Sri Lanka times and clicks the first plant name",
  () => {
    loginClientUI();
    purchasesPage.openList();
    purchasesPage.readColumns().then((cols) => {
      m5.notes.purchaseColumns = cols;
    });
    purchasesPage.isNavLinkHighlighted().then((highlighted) => {
      m5.notes.myPurchasesHighlighted = highlighted;
    });
    purchasesPage.readRows().then((rows) => {
      m5.notes.defaultClientPurchases = rows;
    });
    purchasesPage.clickFirstPlantLink().then((pathname) => {
      m5.notes.clickedPlantDetailsPath = pathname;
    });
    // Return to /client/purchases so any failure screenshot (e.g. BUG-PUR-UI-001) shows the My Purchases page.
    purchasesPage.openList();
    purchasesPage.readTotalCount().then((total) => {
      m5.notes.defaultClientPurchaseTotal = total;
    });
  },
);

When("the Admin checks the Sold date of sale {string} on the Admin Sales page", (alias: string) => {
  const sale = namedSale(alias);
  cy.loginAdminUI();
  salesListPage.openNonEmpty();
  salesListPage.readSoldDateForPlant(sale.plantName).then((soldDate) => {
    m5.notes[`adminSoldDate_${alias}`] = soldDate;
  });
});

Then(
  "My Purchases displayed the columns Plant, Quantity, Unit Price, Total Price and Purchase Date with {string} highlighted",
  (_nav: string) => {
    expect(m5.notes.purchaseColumns, "My Purchases columns").to.deep.eq([
      "Plant",
      "Quantity",
      "Unit Price",
      "Total Price",
      "Purchase Date",
    ]);
    expect(m5.notes.myPurchasesHighlighted, "My Purchases highlighted in header").to.eq(true);
  },
);

Then(
  "the default Client saw purchases {string} and {string} with two-decimal prices, no edit or cancel option and no Admin sale {string}",
  (firstSale: string, secondSale: string, adminSaleAlias: string) => {
    const rows = m5.notes.defaultClientPurchases as PurchaseRowSnapshot[];
    const p1 = namedSale(firstSale);
    const p2 = namedSale(secondSale);
    const adminS = namedSale(adminSaleAlias);
    expect(rows.some((r) => r.plant === p1.plantName && r.quantity === p1.quantity), `has ${firstSale}`).to.eq(true);
    expect(rows.some((r) => r.plant === p2.plantName && r.quantity === p2.quantity), `has ${secondSale}`).to.eq(true);
    expect(
      rows.some((r) => r.plant === adminS.plantName && r.quantity === adminS.quantity),
      `excludes Admin sale ${adminSaleAlias}`,
    ).to.eq(false);
    rows.forEach((row) => {
      expect(row.unitPrice, "unitPrice format").to.match(TWO_DECIMALS_REGEX);
      expect(row.totalPrice, "totalPrice format").to.match(TWO_DECIMALS_REGEX);
      expect(row.hasActionButtons, "no edit or cancel button").to.eq(false);
    });
  },
);

Then("My Purchases showed only the default Client's own purchases and no other Client's purchases", () => {
  cy.env(["clientUsername"], { log: false }).then(({ clientUsername }) => {
    adminListAll<SaleRecord>(ENDPOINTS.sales).then((allSales) => {
      const ownCount = allSales.filter((s) => s.customerType === "CLIENT" && s.customer === clientUsername).length;
      expect(
        m5.notes.defaultClientPurchaseTotal,
        `My Purchases total for "${clientUsername}" should not include other Clients' purchases (BUG-PUR-API-001)`,
      ).to.eq(ownCount);
    });
  });
});

Then("the Purchase Date of sale {string} on My Purchases matches the Sri Lanka Sold date on Admin Sales", (alias: string) => {
  const sale = namedSale(alias);
  const rows = m5.notes.defaultClientPurchases as PurchaseRowSnapshot[];
  const row = rows.find((r) => r.plant === sale.plantName && r.quantity === sale.quantity);
  expect(row, `purchase row for ${alias}`).to.exist;
  expect(row!.purchaseDate, "Purchase Date should match Sri Lanka time on Admin Sales (BUG-PUR-UI-001)").to.eq(
    m5.notes[`adminSoldDate_${alias}`],
  );
});

Then("clicking the first plant name opened the Plant Details page of {string}", (shortName: string) => {
  expect(m5.notes.clickedPlantDetailsPath, "Plant Details URL").to.eq(`/client/plants/${testPlant(shortName).id}`);
});

// ---------------------------------------------------------------- TC-PUR-UI-03

When(
  "the Client checks the default purchase order and sorts by Plant, Quantity, Total Price, Purchase Date and Unit Price",
  () => {
    purchasesPage.readRows().then((defaultRows) => {
      m5.notes.defaultPurchaseRows = defaultRows;
    });

    const sortResults: Record<string, { firstAttr?: string; secondAttr?: string }> = {};
    ["Plant", "Quantity", "Total Price", "Purchase Date"].forEach((col) => {
      purchasesPage.toggleSortColumn(col).then((res) => {
        sortResults[col] = res;
      });
    });
    m5.notes.purchaseSortResults = sortResults;

    purchasesPage.clickNonSortableHeader("Unit Price").then((res) => {
      m5.notes.unitPriceSort = res;
    });
  },
);

Then("the default My Purchases order listed {string} above {string}", (firstPlant: string, secondPlant: string) => {
  const rows = m5.notes.defaultPurchaseRows as PurchaseRowSnapshot[];
  const idx1 = rows.findIndex((r) => r.plant === fillTokens(firstPlant));
  const idx2 = rows.findIndex((r) => r.plant === fillTokens(secondPlant));
  expect(idx1, `row for ${firstPlant}`).to.be.gte(0);
  expect(idx2, `row for ${secondPlant}`).to.be.gte(0);
  expect(idx1, `${firstPlant} above ${secondPlant}`).to.be.lessThan(idx2);
});

Then(
  "My Purchases sorting worked ascending and descending for {string}, {string}, {string} and {string}",
  (c1: string, c2: string, c3: string, c4: string) => {
    [c1, c2, c3, c4].forEach((col) => {
      const res = m5.notes.purchaseSortResults[col];
      expect(res, `sort result for ${col}`).to.exist;
      expect([res.firstAttr, res.secondAttr], `${col} toggles asc/desc`).to.have.members(["ascending", "descending"]);
    });
  },
);

Then("clicking the {string} header did not change the My Purchases order", (_col: string) => {
  expect(m5.notes.unitPriceSort.afterUnitClick, "order unchanged").to.deep.eq(m5.notes.unitPriceSort.beforeUnitClick);
});

// ---------------------------------------------------------------- TC-PUR-UI-04

When("the Client navigates My Purchases page 1, page 2 and back via Previous", () => {
  purchasesPage.readSummaryText().then((text) => {
    m5.notes.purPage1Summary = text;
  });
  purchasesPage.readRows().then((rows) => {
    m5.notes.purPage1Rows = rows;
  });

  purchasesPage.goToPage(2);
  purchasesPage.readSummaryText().then((text) => {
    m5.notes.purPage2Summary = text;
  });
  purchasesPage.readRows().then((rows) => {
    m5.notes.purPage2Rows = rows;
  });

  purchasesPage.clickPreviousPage();
  purchasesPage.readRows().then((rows) => {
    m5.notes.purBackToPage1Rows = rows;
  });
});

Then("My Purchases page 1 showed 10 rows and a valid page 1 summary line", () => {
  expect(m5.notes.purPage1Rows, "page 1 rows").to.have.length(10);
  expect(m5.notes.purPage1Summary, "page 1 summary").to.match(/^Showing 1–10 of \d+ purchases$/);
});

Then("My Purchases page 2 showed the remaining rows and a valid page 2 summary line", () => {
  expect(m5.notes.purPage2Rows.length, "page 2 rows").to.be.greaterThan(0);
  expect(m5.notes.purPage2Summary, "page 2 summary").to.match(/^Showing 11(?:–\d+)? of \d+ purchases$/);
});

Then("clicking Previous returned to My Purchases page 1 with the same 10 rows", () => {
  expect(m5.notes.purBackToPage1Rows, "returned to page 1").to.deep.eq(m5.notes.purPage1Rows);
});

// ---------------------------------------------------------------- TC-PUR-UI-05

When(
  "the Client notes the prices of {string} before and after the Admin changes the price to {float} and checks Admin Sales",
  (shortName: string, newPrice: number) => {
    const plant = testPlant(shortName);
    purchasesPage.readRows().then((rows) => {
      m5.notes.priceBeforeChange = rows.find((r) => r.plant === plant.name);
    });

    adminApi("GET", `${ENDPOINTS.plants}/${plant.id}`).then((getRes) => {
      const current = getRes.body.data;
      adminApi("PUT", `${ENDPOINTS.plants}/${plant.id}`, {
        name: current.name,
        categoryId: current.categoryId,
        price: newPrice,
        quantity: current.quantity,
      })
        .its("status")
        .should("eq", 200);
    });

    purchasesPage.reload();
    purchasesPage.readRows().then((rows) => {
      m5.notes.priceAfterChange = rows.find((r) => r.plant === plant.name);
    });

    cy.loginAdminUI();
    salesListPage.openNonEmpty();
    salesListPage.readTotalPriceForPlant(plant.name).then((totalText) => {
      m5.notes.adminSalesTotalAfterChange = totalText;
    });

    adminApi("GET", `${ENDPOINTS.plants}/${plant.id}`).then((getRes) => {
      const current = getRes.body.data;
      adminApi("PUT", `${ENDPOINTS.plants}/${plant.id}`, {
        name: current.name,
        categoryId: current.categoryId,
        price: 12.5,
        quantity: current.quantity,
      })
        .its("status")
        .should("eq", 200);
    });
  },
);

Then("before the price change My Purchases showed unit price {string} and total price {string}", (unit: string, total: string) => {
  expect(m5.notes.priceBeforeChange.unitPrice, "unit price before").to.eq(unit);
  expect(m5.notes.priceBeforeChange.totalPrice, "total price before").to.eq(total);
});

Then("after the price change My Purchases still showed unit price {string} and total price {string}", (unit: string, total: string) => {
  expect(m5.notes.priceAfterChange.unitPrice, "unit price after").to.eq(unit);
  expect(m5.notes.priceAfterChange.totalPrice, "total price after").to.eq(total);
});

Then("the Admin Sales list still showed total price {string} for sale {string}", (total: string, _alias: string) => {
  expect(m5.notes.adminSalesTotalAfterChange, "Admin Sales total price").to.eq(total);
});

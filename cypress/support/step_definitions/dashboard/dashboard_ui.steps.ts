import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminSale, clientPurchase, createPlant, testPlant } from "../../api";
import { cents, ctx, type Layout, toNumber } from "../../context";
import { adminLayout } from "../../pages/common/AdminLayout";
import { BasePage } from "../../pages/common/BasePage";
import { listPage } from "../../pages/common/ListPage";
import { categoryList, plantList, salesList, userList } from "../../pages/admin/AdminLists";
import { dashboardPage, type DashboardValue } from "../../pages/admin/DashboardPage";
import { readSummary } from "../../ui";
import type { Summary } from "../../types";

const SUMMARY_API = "**/api/admin/dashboard/summary";
const NUMBER = /^\d{1,3}(,\d{3})*(\.\d{2})?$/; //To match numbers with thousands separators and two decimal places
const GREEN = "rgb(25, 135, 84)";

const SUMMARY_VALUES: Record<DashboardValue, (summary: Summary) => number> = {
  "main categories": (s) => s.categories.mainCategories,
  "sub-categories": (s) => s.categories.subCategories,
  "total plants": (s) => s.plants.total,
  "low stock": (s) => s.plants.lowStock,
  "total sales": (s) => s.sales.total,
  "total revenue": (s) => s.sales.revenue,
  "total users": (s) => s.users.total,
  "active users": (s) => s.users.active,
  "inactive users": (s) => s.users.inactive,
};

function expectAllValues(texts: string[] | undefined, expected: string, when: string): void {
  expect(texts, `Dashboard values ${when}`).to.have.length(dashboardPage.valueNames.length);
  texts!.forEach((text, index) => expect(text, `${dashboardPage.valueNames[index]} ${when}`).to.eq(expected));
}

// ---------------------------------------------------------------- Dashboard

Given("the Admin opens the Dashboard", () => {
  dashboardPage.open();
});

When("the Admin reloads the Dashboard", () => {
  dashboardPage.reload();
});

When("the Admin reads the {string} card values:", (cardName: string, table: DataTable) => {
  table
    .raw()
    .flat()
    .forEach((label) => {
      dashboardPage.readCardValue(cardName, label).then((text) => {
        ctx.dashText[label] = text;
        ctx.dash[label] = toNumber(text);
      });
    });
});

Then("the {string} card showed a number for:", (cardName: string, table: DataTable) => {
  table
    .raw()
    .flat()
    .forEach((label) => {
      expect(ctx.dashText[label], `"${label}" in the ${cardName} card`).to.match(NUMBER);
    });
});

Then("the {string} value had two decimal places and thousands separators", (label: string) => {
  const text = ctx.dashText[label];
  expect(text, label).to.match(/^\d{1,3}(,\d{3})*\.\d{2}$/);
  if (toNumber(text) >= 1000) expect(text, `${label} of 1,000 or more`).to.contain(",");
});

When("the Admin clicks the {string} link in the {string} card", (link: string, cardName: string) => {
  dashboardPage.cardLink(cardName, link).click();
  // Wait until the browser has left the Dashboard; the Then steps check which page opened.
  cy.location("pathname").should("not.eq", dashboardPage.path);
  dashboardPage.waitUntilReady();
});

Then("the Dashboard {string} value equals the list count of {string}", (label: string, key: string) => {
  expect(ctx.dash[label], `Dashboard "${label}"`).to.be.a("number");
  expect(ctx.list[key], `list count of "${key}"`).to.be.a("number");
  expect(cents(ctx.dash[label]), `Dashboard "${label}" = list count of "${key}"`).to.eq(cents(ctx.list[key]));
});

Then("the list counts of {string} and {string} add up to the list count of {string}", (a: string, b: string, total: string) => {
  expect(ctx.list[a] + ctx.list[b], `${a} + ${b} = ${total}`).to.eq(ctx.list[total]);
});

// ---------------------------------------------------------------- Category list (TC-DASH-UI-01)

When('the Admin counts the main categories \\(Parent "—"\\) and the sub-categories on all pages', () => {
  categoryList.readAllRows().then(({ rows, total }) => {
    ctx.rows = rows;
    ctx.list["categories"] = total;
    ctx.list["main categories"] = rows.filter((parent) => parent === "—").length;
    ctx.list["sub-categories"] = rows.filter((parent) => parent !== "—").length;
  });
});

Then("the main categories are listed first", () => {
  const parents = ctx.rows as string[];
  const firstSub = parents.findIndex((parent) => parent !== "—");
  const mainsAfterSubs = firstSub === -1 ? [] : parents.slice(firstSub).filter((parent) => parent === "—");
  expect(mainsAfterSubs, "main categories listed after a sub-category").to.be.empty;
});

// ---------------------------------------------------------------- Plant list (TC-DASH-UI-02)

When("the Admin counts the plants with a quantity below 5 on all pages", () => {
  plantList.readAllRows().then(({ rows, total }) => {
    ctx.rows = rows;
    ctx.list["plants"] = total;
    ctx.list["plants read on the pages"] = rows.length;
    ctx.list["plants below 5"] = rows.filter((plant) => plant.quantity < 5).length;
  });
});

Then("the plants were listed with the lowest quantity first", () => {
  const quantities = (ctx.rows as { quantity: number }[]).map((plant) => plant.quantity);
  expect(quantities, "quantities in list order").to.deep.eq([...quantities].sort((a, b) => a - b));
});

Then("every plant in the summary line was read on the list pages", () => {
  expect(ctx.list["plants read on the pages"], "plants read on all pages = total in the summary line").to.eq(
    ctx.list["plants"],
  );
});

Then("the test plants are counted like this:", (table: DataTable) => {
  const rows = ctx.rows as { name: string; quantity: number }[];
  table.hashes().forEach((expected) => {
    const plant = testPlant(expected.Plant);
    const row = rows.find((listed) => listed.name === plant.name);
    expect(row, `${expected.Plant} in the list`).to.exist;
    expect(row!.quantity, `${expected.Plant} quantity`).to.eq(Number(expected.Quantity));
    expect(row!.quantity < 5, `${expected.Plant} counted as below 5`).to.eq(expected.Counted === "yes");
  });
});

// ---------------------------------------------------------------- Sales list (TC-DASH-UI-03)

Given("these sales exist:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    createPlant(row.Plant, row.Price, 10);
    const sale = row["Sold by"] === "Client" ? clientPurchase(row.Plant, 1) : adminSale(row.Plant, 1);
    sale.its("status").should("eq", 201);
  });
});

When("the Admin counts the sales and adds up their Total price values on all pages", () => {
  salesList.readAllRows().then(({ rows, total }) => {
    ctx.rows = rows;
    ctx.list["sales in the summary line"] = total;
    ctx.list["sales"] = rows.length;
    ctx.list["revenue"] = cents(rows.reduce((sum, sale) => sum + sale.total, 0)) / 100;
  });
});

Then("the list includes both Admin sales and Client purchases", () => {
  const rows = ctx.rows as { admin: boolean }[];
  expect(rows.some((sale) => sale.admin), "an Admin sale").to.eq(true);
  expect(rows.some((sale) => !sale.admin), "a Client purchase").to.eq(true);
});

// ---------------------------------------------------------------- User list (TC-DASH-UI-04)

When("the Admin reads the usernames on all pages", () => {
  userList.readAllRows().then(({ rows }) => {
    ctx.rows = rows;
  });
});

When("the Admin notes the {string} filter", (label: string) => {
  listPage
    .selectedOption(label)
    .invoke("text")
    .then((text) => {
      ctx.filters[label] = String(text).trim();
    });
});

Then("the {string} filter showed {string} when the page opened", (label: string, option: string) => {
  expect(ctx.filters[label], `"${label}" filter when the page opened`).to.eq(option);
});

When("the Admin reads the total from the summary line as {string}", (key: string) => {
  readSummary().then((summary) => {
    ctx.list[key] = summary.total;
  });
});

Then("the account {string} is not listed", (username: string) => {
  expect((ctx.rows as string[]).map((name) => name.toLowerCase()), "usernames").not.to.include(username.toLowerCase());
});

// ---------------------------------------------------------------- layout (TC-DASH-UI-05)

const openedPages: Record<string, { path: string; title: string; highlighted: string[]; current: string[] }> = {};

When("the Admin opens these pages from the left navigation panel:", (table: DataTable) => {
  table
    .raw()
    .flat()
    .forEach((item) => {
      adminLayout.menuLink(item).then(($link) => {
        const path = String($link.prop("pathname"));
        cy.wrap($link).click();
        new BasePage(path).waitUntilOpen();
      });
      adminLayout.menuLinks().then(($links) => {
        const doc = $links[0].ownerDocument;
        const textsOf = (state: string) => [...$links.filter(state)].map((link) => link.textContent?.trim() ?? "");
        openedPages[item] = {
          path: doc.location.pathname,
          title: doc.title,
          highlighted: textsOf(".active"),
          current: textsOf('[aria-current="page"]'),
        };
      });
    });
});

Then("each page opened with its own path, tab title and highlighted menu item:", (table: DataTable) => {
  table.hashes().forEach((expected) => {
    const item = expected["Menu item"];
    const page = openedPages[item];
    expect(page.path, `path of ${item}`).to.eq(expected.Path);
    expect(page.title, `tab title of ${item}`).to.eq(expected["Tab title"]);
    expect(page.highlighted, `highlighted items on ${item}`).to.deep.eq([item]);
    expect(page.current, `aria-current items on ${item}`).to.deep.eq([item]);
  });
});

Then(
  "the top bar is green and shows the logo, {string}, the username {string} and a Logout button",
  (brand: string, username: string) => {
    adminLayout.topBar().should("be.visible").and("have.css", "background-color", GREEN);
    adminLayout.logo().should("be.visible");
    adminLayout.username().should("be.visible").and("have.text", username);
    adminLayout.logoutButton().should("be.visible").and("contain.text", "Logout");
    adminLayout.brand().should("have.text", brand);
  },
);

// ---------------------------------------------------------------- (TC-DASH-UI-08)

function noteLayout(name: string, width: number): void {
  adminLayout.readLayout(width).then((layout) => {
    ctx.layouts[name] = layout;
  });
}

function setWidth(width: number): void {
  cy.viewport(width, 800);
  cy.window().its("innerWidth").should("eq", width);
}

function layout(name: string): Layout {
  const noted = ctx.layouts[name];
  if (!noted) throw new Error(`No layout was noted for "${name}" in this scenario`);
  return noted;
}

When("the Admin views the Dashboard at a width of {int} px", (width: number) => {
  setWidth(width);
  noteLayout(`${width} px`, width);
});

When("the Admin opens the ☰ menu at a width of {int} px", (width: number) => {
  setWidth(width);
  adminLayout.menuButton().click();
  // Synchronisation: wait until the menu has opened.
  adminLayout.sidebar().should("have.class", "show");
  noteLayout(`${width} px with the ☰ menu open`, width);
});

Then("at {int} px the left navigation panel is visible and no ☰ button is displayed", (width: number) => {
  const noted = layout(`${width} px`);
  expect(noted.sidebarVisible, `left navigation panel at ${width} px`).to.eq(true);
  expect(noted.menuButtonVisible, `☰ button at ${width} px`).to.eq(false);
});

Then(
  "at {int} px the left navigation panel is hidden and a ☰ button is displayed on the left of the top bar",
  (width: number) => {
    const noted = layout(`${width} px`);
    expect(noted.sidebarVisible, `left navigation panel at ${width} px`).to.eq(false);
    expect(noted.menuButtonVisible, `☰ button at ${width} px`).to.eq(true);
    expect(noted.menuButtonLeftOfBrand, "☰ button is left of the app name").to.eq(true);
  },
);

Then("the ☰ menu opened at {int} px lists these items, each with an icon:", (width: number, table: DataTable) => {
  const noted = layout(`${width} px with the ☰ menu open`);
  expect(noted.menuItems.map((item) => item.text), "menu items").to.deep.eq(table.raw().flat());
  noted.menuItems.forEach((item) => expect(item.icons, `icon of ${item.text}`).to.eq(1));
});

Then("the ☰ menu opened at {int} px highlights only {string}", (width: number, item: string) => {
  expect(layout(`${width} px with the ☰ menu open`).highlighted, "highlighted items").to.deep.eq([item]);
});

Then("at {int} px the username and the word {string} are shown as icons only", (width: number, word: string) => {
  const noted = layout(`${width} px`);
  expect(noted.usernameTextVisible, `username text at ${width} px`).to.eq(false);
  expect(noted.userIconVisible, `user icon at ${width} px`).to.eq(true);
  expect(noted.logoutButtonVisible, `Logout button at ${width} px`).to.eq(true);
  expect(noted.logoutIconVisible, `Logout icon at ${width} px`).to.eq(true);
  expect(noted.logoutWordVisible, `the word "${word}" at ${width} px`).to.eq(false);
});

// ---------------------------------------------------------------- loading and errors (TC-DASH-UI-07)

Given("the Dashboard summary responds slowly", () => {
  cy.intercept("GET", SUMMARY_API, (req) => {
    req.on("response", (res) => {
      res.setDelay(2000);
    });
  }).as("summary");
});

When("the Admin notes the Dashboard values while the summary is loading", () => {
  dashboardPage.cards().should("be.visible");
  dashboardPage.readValues().then((texts) => {
    ctx.loading.whileLoading = texts;
  });
});

When("the Admin notes the Dashboard values once the summary has loaded", () => {
  cy.wait("@summary").then(({ response }) => {
    ctx.loading.summary = response!.body.data as Summary;
  });
  // Synchronisation: wait until the page has replaced every "…" before noting the values.
  dashboardPage.waitUntilLoaded();
  dashboardPage.readValues().then((texts) => {
    ctx.loading.loaded = texts;
  });
});

When("the Dashboard summary request is blocked", () => {
  cy.intercept("GET", SUMMARY_API, { forceNetworkError: true }).as("blockedSummary");
});

Then("all the Dashboard values showed {string} while the summary was loading", (text: string) => {
  expectAllValues(ctx.loading.whileLoading, text, "while loading");
});

Then("all the Dashboard values showed the counts from the summary once it had loaded", () => {
  const summary = ctx.loading.summary as Summary;
  const texts = ctx.loading.loaded;
  expect(summary, "summary response").to.be.an("object");
  expect(texts, "values after loading").to.have.length(dashboardPage.valueNames.length);
  dashboardPage.valueNames.forEach((name, index) => {
    expect(texts![index], name).to.match(NUMBER);
    expect(cents(toNumber(texts![index])), name).to.eq(cents(SUMMARY_VALUES[name](summary)));
  });
});

Then("all the Dashboard values show {string}", (text: string) => {
  dashboardPage.values().should(($values) => {
    expect($values, "Dashboard values").to.have.length(dashboardPage.valueNames.length);
    dashboardPage.textsOf($values).forEach((value, index) => {
      expect(value, dashboardPage.valueNames[index]).to.eq(text);
    });
  });
});

Then("the error message {string} is displayed", (message: string) => {
  adminLayout.errorText().should("be.visible").and("have.text", message);
});

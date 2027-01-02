import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminSale, clientPurchase, createPlant, testPlant } from "../../api";
import { cents, ctx, type Layout, toNumber } from "../../context";
import { collectAllPages, exactly, readSummary } from "../../ui";
import type { Summary } from "../../types";

const SUMMARY_API = "**/api/admin/dashboard/summary";
const MENU_BUTTON = 'button[aria-controls="admin-sidebar"]';
const NUMBER = /^\d{1,3}(,\d{3})*(\.\d{2})?$/; //To match numbers with thousands separators and two decimal places
const LOADING = "…";
const GREEN = "rgb(25, 135, 84)";

const CARDS: Record<string, string> = {
  Categories: "#card-categories",
  Plants: "#card-plants",
  Sales: "#card-sales",
  "Client Users": "#card-users",
};

const VALUES: { testId: string; value: (summary: Summary) => number }[] = [
  { testId: "dashboard-main-categories", value: (s) => s.categories.mainCategories },
  { testId: "dashboard-sub-categories", value: (s) => s.categories.subCategories },
  { testId: "dashboard-total-plants", value: (s) => s.plants.total },
  { testId: "dashboard-low-stock", value: (s) => s.plants.lowStock },
  { testId: "dashboard-total-sales", value: (s) => s.sales.total },
  { testId: "dashboard-total-revenue", value: (s) => s.sales.revenue },
  { testId: "dashboard-total-users", value: (s) => s.users.total },
  { testId: "dashboard-active-users", value: (s) => s.users.active },
  { testId: "dashboard-inactive-users", value: (s) => s.users.inactive },
];

function card(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
  const selector = CARDS[name];
  if (!selector) throw new Error(`Unknown Dashboard card "${name}"`);
  return cy.get(selector);
}

/** The value next to a label in a card, e.g. "Low stock" in the Plants card. */
function cardValue(cardName: string, label: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return card(cardName).contains("dt", exactly(label)).next("dd");
}

/** Waits until the page script has drawn the page (it hides the body until then). */
function pageDrawn(): void {
  cy.get("body").should("not.have.class", "d-none");
}

/** Waits until the given list page is open */
function waitForPage(path: string): void {
  cy.location("pathname").should("eq", path);
  pageDrawn();
}

/** Selects all nine Dashboard values by their data-testid, in the order of VALUES. */
const ALL_VALUES = VALUES.map(({ testId }) => `[data-testid="${testId}"]`).join(", ");

/** The text of each Dashboard value, in the order of VALUES. */
function textsOf($values: JQuery<HTMLElement>): string[] {
  return VALUES.map(({ testId }) => ($values.filter(`[data-testid="${testId}"]`).text() ?? "").trim());
}

function dashboardTexts(): Cypress.Chainable<string[]> {
  return cy.get(ALL_VALUES).should("have.length", VALUES.length).then(($values) => textsOf($values));
}

function expectAllValues(texts: string[] | undefined, expected: string, when: string): void {
  expect(texts, `Dashboard values ${when}`).to.have.length(VALUES.length);
  texts!.forEach((text, index) => expect(text, `${VALUES[index].testId} ${when}`).to.eq(expected));
}

// ---------------------------------------------------------------- Dashboard

Given("the Admin opens the Dashboard", () => {
  cy.visit("/admin/dashboard");
  pageDrawn();
});

When("the Admin reloads the Dashboard", () => {
  cy.reload();
  pageDrawn();
});

When("the Admin reads the {string} card values:", (cardName: string, table: DataTable) => {
  table
    .raw()
    .flat()
    .forEach((label) => {
      cardValue(cardName, label)
        .should("be.visible")
        .invoke("text")
        .should((text) => expect(String(text).trim(), `${label} has loaded`).not.to.be.oneOf(["", LOADING]))
        .then((text) => {
          ctx.dashText[label] = String(text).trim();
          ctx.dash[label] = toNumber(String(text));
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
  card(cardName).contains("a", link).click();
  // Wait until the browser has left the Dashboard; the Then steps check which page opened.
  cy.location("pathname").should("not.eq", "/admin/dashboard");
  pageDrawn();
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
  waitForPage("/admin/categories");
  collectAllPages(($row) => $row.find(".category-parent").text().trim()).then(({ rows, total }) => {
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
  waitForPage("/admin/plants");
  collectAllPages(($row) => ({
    name: $row.find(".plant-name").text().trim(),
    quantity: toNumber($row.find(".quantity-value").text()),
  })).then(({ rows, total }) => {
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
  waitForPage("/admin/sales");
  collectAllPages(($row) => ({
    total: toNumber($row.find(".sale-total").text()),
    admin: $row.find(".customer-admin").length > 0,
  })).then(({ rows, total }) => {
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
  waitForPage("/admin/users");
  collectAllPages(($row) => $row.find(".user-username").text().trim()).then(({ rows }) => {
    ctx.rows = rows;
  });
});

When("the Admin notes the {string} filter", (label: string) => {
  cy.contains("label", exactly(label))
    .invoke("attr", "for")
    .then((id) => cy.get(`#${id}`).find("option:selected").invoke("text"))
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
      cy.contains("#admin-menu .nav-link", exactly(item)).then(($link) => {
        const path = String($link.prop("pathname"));
        cy.wrap($link).click();
        waitForPage(path);
      });
      cy.document().then((doc) => {
        const textsOfLinks = (selector: string) =>
          [...doc.querySelectorAll(selector)].map((link) => link.textContent?.trim() ?? "");
        openedPages[item] = {
          path: doc.location.pathname,
          title: doc.title,
          highlighted: textsOfLinks("#admin-menu .nav-link.active"),
          current: textsOfLinks('#admin-menu .nav-link[aria-current="page"]'),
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
    cy.get("header.admin-topbar").should("be.visible").and("have.css", "background-color", GREEN);
    cy.get('header.admin-topbar [data-testid="brand-logo"]').should("be.visible");
    cy.get('[data-testid="nav-username"]').should("be.visible").and("have.text", username);
    cy.get('[data-testid="nav-logout"]').should("be.visible").and("contain.text", "Logout");
    cy.get("header.admin-topbar .navbar-brand").should("have.text", brand);
  },
);

// ---------------------------------------------------------------- (TC-DASH-UI-08)

function noteLayout(name: string, width: number): void {
  cy.get("body").then(($body) => {
    const visible = (selector: string) => {
      const element = $body.find(selector)[0];
      return element ? Cypress.dom.isVisible(element) : false;
    };
    const button = $body.find(MENU_BUTTON)[0];
    const brand = $body.find("header.admin-topbar .navbar-brand")[0];
    const logoutWord = $body.find('[data-testid="nav-logout"] span').filter((_, span) => span.textContent?.trim() === "Logout")[0];
    const links = [...$body.find("#admin-menu .nav-link")];
    const layout: Layout = {
      width,
      sidebarVisible: visible("#admin-sidebar"),
      menuButtonVisible: visible(MENU_BUTTON),
      menuButtonLeftOfBrand:
        !!button && !!brand && button.getBoundingClientRect().right <= brand.getBoundingClientRect().left,
      usernameTextVisible: visible('[data-testid="nav-username"]'),
      userIconVisible: visible("header.admin-topbar .bi-person-circle"),
      logoutButtonVisible: visible('[data-testid="nav-logout"]'),
      logoutIconVisible: visible('[data-testid="nav-logout"] .bi-box-arrow-right'),
      logoutWordVisible: logoutWord ? Cypress.dom.isVisible(logoutWord) : false,
      menuItems: links
        .filter((link) => Cypress.dom.isVisible(link))
        .map((link) => ({ text: link.textContent?.trim() ?? "", icons: link.querySelectorAll("i.bi").length })),
      highlighted: links.filter((link) => link.classList.contains("active")).map((link) => link.textContent?.trim() ?? ""),
    };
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
  cy.get(MENU_BUTTON).click();
  // Synchronisation: wait until the menu has opened.
  cy.get("#admin-sidebar").should("have.class", "show");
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
  cy.get("#dashboard-cards").should("be.visible");
  dashboardTexts().then((texts) => {
    ctx.loading.whileLoading = texts;
  });
});

When("the Admin notes the Dashboard values once the summary has loaded", () => {
  cy.wait("@summary").then(({ response }) => {
    ctx.loading.summary = response!.body.data as Summary;
  });
  // Synchronisation: wait until the page has replaced every "…" before noting the values.
  cy.get(ALL_VALUES).should(($values) => {
    textsOf($values).forEach((text, index) => {
      expect(text, `${VALUES[index].testId} has loaded`).not.to.eq(LOADING);
    });
  });
  dashboardTexts().then((texts) => {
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
  expect(texts, "values after loading").to.have.length(VALUES.length);
  VALUES.forEach(({ testId, value }, index) => {
    expect(texts![index], testId).to.match(NUMBER);
    expect(cents(toNumber(texts![index])), testId).to.eq(cents(value(summary)));
  });
});

Then("all the Dashboard values show {string}", (text: string) => {
  cy.get(ALL_VALUES).should(($values) => {
    expect($values, "Dashboard values").to.have.length(VALUES.length);
    textsOf($values).forEach((value, index) => {
      expect(value, VALUES[index].testId).to.eq(text);
    });
  });
});

Then("the error message {string} is displayed", (message: string) => {
  cy.get('[data-testid="page-alert"] .alert-danger .alert-text').should("be.visible").and("have.text", message);
});

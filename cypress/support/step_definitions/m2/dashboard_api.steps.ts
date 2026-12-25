/**
 * Member 2: Admin Dashboard summary API (TC-DASH-API-01..06).
 * The test data steps ("these plants exist ...", "at least one ... exist") are also used by dashboard_ui.feature.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import {
  adminApi,
  adminListAll,
  adminSale,
  clientPurchase,
  createPlant,
  deleteSale,
  ENDPOINTS,
  ensureCategoriesExist,
  ensureClientWithStatus,
  flattenNumbers,
  keepResponse,
  testPlant,
} from "../../api";
import { cents, ctx } from "../../context";
import type { Category, Page, Plant, Sale, Summary, User } from "../../types";

/** Name under which the Dashboard summary response is kept. */
const SUMMARY_RESPONSE = "Dashboard summary";

/** The summary from the "Dashboard summary" response of this scenario. */
function summary(): Summary {
  const res = ctx.responses[SUMMARY_RESPONSE];
  expect(res?.body?.data, `summary data in the "${SUMMARY_RESPONSE}" response`).to.be.an("object");
  return res!.body.data as Summary;
}

// ---------------------------------------------------------------- test data

Given("at least one main category and one sub-category exist", () => {
  ensureCategoriesExist();
});

Given("at least one Active and one Inactive Client account exist", () => {
  ensureClientWithStatus("ACTIVE");
  ensureClientWithStatus("INACTIVE");
});

Given("these plants exist in a test sub-category:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    createPlant(row.Name, row.Price, Number(row.Quantity));
  });
});

// ---------------------------------------------------------------- noting and comparing the summary

When("the Admin requests the Dashboard summary", () => {
  adminApi<Summary>("GET", ENDPOINTS.summary).then((res) => keepResponse(SUMMARY_RESPONSE, res));
});

Given("the Dashboard summary values are noted", () => {
  adminApi<Summary>("GET", ENDPOINTS.summary).then((res) => {
    expect(res.status, "GET summary").to.eq(200);
    ctx.noted = flattenNumbers(res.body.data!);
  });
});

function expectChange(path: string, change: number): void {
  const before = ctx.noted[path];
  expect(before, `noted value of ${path}`).to.be.a("number");
  const actual = flattenNumbers(summary())[path];
  expect(cents(actual), `${path} (in cents): noted ${before}, change ${change}`).to.eq(cents(before + change));
}

Then("the summary value {string} equals the noted value plus {float}", (path: string, amount: number) => {
  expectChange(path, amount);
});

Then("the summary value {string} equals the noted value minus {float}", (path: string, amount: number) => {
  expectChange(path, -amount);
});

Then("the summary categories match the list from GET \\/api\\/admin\\/categories", () => {
  const { categories } = summary();
  adminListAll<Category>(ENDPOINTS.categories).then((list) => {
    const mains = list.filter((category) => category.parentId === null).length;
    expect(categories.mainCategories, "mainCategories = categories without a parent").to.eq(mains);
    expect(categories.subCategories, "subCategories = categories with a parent").to.eq(list.length - mains);
  });
});

Then(
  "the summary users match the lists from GET \\/api\\/admin\\/users with the status All, Active and Inactive",
  () => {
    const { users } = summary();
    const totalWithStatus = (status: string) =>
      adminApi<Page<User>>("GET", `${ENDPOINTS.users}?status=${status}&size=1`).then((res) => {
        expect(res.status, `GET users with status ${status}`).to.eq(200);
        return res.body.data!.totalElements;
      });
    totalWithStatus("ALL").then((total) => expect(users.total, "users.total = users with status All").to.eq(total));
    totalWithStatus("ACTIVE").then((active) => expect(users.active, "users.active").to.eq(active));
    totalWithStatus("INACTIVE").then((inactive) => expect(users.inactive, "users.inactive").to.eq(inactive));
    cy.then(() => expect(users.total, "users.total = active + inactive").to.eq(users.active + users.inactive));
  },
);

Then("the admin account is not counted in the summary users", () => {
  const { users } = summary();
  adminListAll<User>(ENDPOINTS.users).then((list) => {
    expect(list.map((user) => user.username.toLowerCase()), "usernames in the user list").not.to.include("admin");
    expect(list.filter((user) => user.role !== "CLIENT"), "accounts that are not Clients").to.be.empty;
    expect(users.total, "users.total = number of Client accounts").to.eq(list.length);
  });
});

Then("the summary plant counts match the list from GET \\/api\\/admin\\/plants", () => {
  const { plants } = summary();
  adminListAll<Plant>(ENDPOINTS.plants).then((list) => {
    expect(plants.total, "plants.total = plants in the list").to.eq(list.length);
    expect(plants.lowStock, "plants.lowStock = plants with quantity below 5").to.eq(
      list.filter((plant) => plant.quantity < 5).length,
    );
  });
});

Then("the summary sales match the list from GET \\/api\\/admin\\/sales on all pages", () => {
  const { sales } = summary();
  adminListAll<Sale>(ENDPOINTS.sales).then((list) => {
    const revenue = list.reduce((sum, sale) => sum + sale.totalPrice, 0);
    expect(sales.total, "sales.total = sales in the list").to.eq(list.length);
    expect(cents(sales.revenue), "sales.revenue = sum of totalPrice (in cents)").to.eq(cents(revenue));
  });
});

// ---------------------------------------------------------------- sales

// Each response is kept by name ("sale of Plant A") so the Then steps can check it afterwards.

When("the Admin sells {int} of {string}", (quantity: number, plant: string) => {
  adminSale(plant, quantity).then((res) => keepResponse(`sale of ${plant}`, res));
});

When("the Client buys {int} of {string}", (quantity: number, plant: string) => {
  clientPurchase(plant, quantity).then((res) => keepResponse(`purchase of ${plant}`, res));
});

When("the Admin deletes the sale of {string}", (plant: string) => {
  deleteSale(plant).then((res) => keepResponse(`deletion of the sale of ${plant}`, res));
});

When("the Admin gets the plant {string}", (plant: string) => {
  cy.then(() => adminApi<Plant>("GET", `${ENDPOINTS.plants}/${testPlant(plant).id}`)).then((res) =>
    keepResponse(`plant ${plant}`, res),
  );
});

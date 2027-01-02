/**
 * Member 5: Admin Sales Management API (TC-SALES-API-01..12).
 * Self-contained: uses cypress/support/sales.ts instead of modifying shared support files.
 */
import { Before, DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, adminSale, clientPurchase, createPlant, ENDPOINTS, keepResponse, testPlant } from "../../api";
import { cents, ctx, fillTokens, valueAt } from "../../context";
import { m5, namedSale, resetM5, sriLankaDate, type SaleRecord } from "../../sales";
import type { Page, Plant } from "../../types";

const UTC_Z_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

Before(() => {
  resetM5();
});

function salesContent(responseName?: string): SaleRecord[] {
  const res = responseName ? ctx.responses[responseName] : ctx.res;
  expect(res?.body?.data?.content, `${responseName ?? "last response"} data.content`).to.be.an("array");
  return res!.body.data.content as SaleRecord[];
}

// ---------------------------------------------------------------- test data setup

Given("these test plants exist in a sub-category:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    createPlant(row.Name, row.Price, Number(row.Quantity));
  });
});

Given("the Admin has created sale {string} of {int} {string}", (alias: string, quantity: number, plant: string) => {
  adminSale(plant, quantity).then((res) => {
    expect(res.status, `create Admin sale ${alias}: ${res.body.message}`).to.eq(201);
    const data = res.body.data!;
    m5.namedSales[alias] = {
      id: data.id,
      plantName: data.plantName,
      quantity: data.quantity,
      customer: data.customer ?? "Admin",
    };
  });
});

Given("the default Client has purchased sale {string} of {int} {string}", (alias: string, quantity: number, plant: string) => {
  clientPurchase(plant, quantity).then((res) => {
    expect(res.status, `create Client purchase ${alias}: ${res.body.message}`).to.eq(201);
    const data = res.body.data!;
    cy.env(["clientUsername"], { log: false }).then(({ clientUsername }) => {
      m5.namedSales[alias] = {
        id: data.id,
        plantName: data.plantName,
        quantity: data.quantity,
        customer: data.customer ?? String(clientUsername),
      };
    });
  });
});

// ---------------------------------------------------------------- API actions

When("the Admin records a sale of {int} {string}", (quantity: number, plant: string) => {
  adminSale(plant, quantity).then((res) => keepResponse(`sale of ${plant}`, res));
});

When("the Admin retrieves the plant {string}", (plant: string) => {
  cy.then(() => adminApi<Plant>("GET", `${ENDPOINTS.plants}/${testPlant(plant).id}`)).then((res) =>
    keepResponse(`plant ${plant}`, res),
  );
});

When("the Admin searches the sales API as {string} with query {string}", (name: string, query: string) => {
  adminApi<Page<SaleRecord>>("GET", `${ENDPOINTS.sales}?${fillTokens(query)}`).then((res) => keepResponse(name, res));
});

When("the Admin deletes named sale {string} as {string}", (alias: string, name: string) => {
  cy.then(() => {
    const { id } = namedSale(alias);
    return adminApi("DELETE", `${ENDPOINTS.sales}/${id}`).then((res) => {
      if (res.status === 200) ctx.saleIds = ctx.saleIds.filter((saleId) => saleId !== id);
      keepResponse(name, res);
    });
  });
});

When("the Admin filters the sales API for today in Sri Lanka time as {string}", (name: string) => {
  const today = sriLankaDate(0);
  adminApi<Page<SaleRecord>>("GET", `${ENDPOINTS.sales}?soldFrom=${today}&soldTo=${today}&page=1&size=100`).then((res) =>
    keepResponse(name, res),
  );
});

When("the Admin filters the sales API for yesterday in Sri Lanka time as {string}", (name: string) => {
  const yesterday = sriLankaDate(-1);
  adminApi<Page<SaleRecord>>("GET", `${ENDPOINTS.sales}?soldFrom=${yesterday}&soldTo=${yesterday}&page=1&size=100`).then((res) =>
    keepResponse(name, res),
  );
});

When("the Admin updates plant {string} price to {float} as {string}", (plant: string, newPrice: number, name: string) => {
  cy.then(() => {
    const target = testPlant(plant);
    return adminApi("GET", `${ENDPOINTS.plants}/${target.id}`).then((getRes) => {
      expect(getRes.status, `GET plant ${plant}`).to.eq(200);
      const current = getRes.body.data;
      return adminApi("PUT", `${ENDPOINTS.plants}/${target.id}`, {
        name: current.name,
        categoryId: current.categoryId,
        price: newPrice,
        quantity: current.quantity,
      }).then((putRes) => keepResponse(name, putRes));
    });
  });
});

// ---------------------------------------------------------------- assertions

Then("the response has no data", () => {
  expect(ctx.res?.body?.data, "response data").to.be.oneOf([undefined, null]);
});

Then("the {string} response has no data", (name: string) => {
  expect(ctx.responses[name]?.body?.data, `"${name}" data`).to.be.oneOf([undefined, null]);
});

Then("the {string} response field {string} is a UTC timestamp ending in Z", (name: string, path: string) => {
  const value = String(valueAt(ctx.responses[name]?.body, path));
  expect(value, `"${name}" ${path}`).to.match(UTC_Z_REGEX);
  expect(Number.isNaN(Date.parse(value)), `"${name}" ${path} is a valid date`).to.eq(false);
});

Then("the sales list response has page {int} and size {int}", (page: number, size: number) => {
  const data = ctx.res!.body.data as Page<SaleRecord>;
  expect(data.page, "page").to.eq(page);
  expect(data.size, "size").to.eq(size);
});

Then("the sales list response contains sale {string} before sale {string}", (newerAlias: string, olderAlias: string) => {
  const rows = salesContent();
  const newerIdx = rows.findIndex((row) => row.id === namedSale(newerAlias).id);
  const olderIdx = rows.findIndex((row) => row.id === namedSale(olderAlias).id);
  expect(newerIdx, `index of ${newerAlias}`).to.be.gte(0);
  expect(olderIdx, `index of ${olderAlias}`).to.be.gte(0);
  expect(newerIdx, `${newerAlias} should appear before ${olderAlias}`).to.be.lessThan(olderIdx);
});

Then("the sales list response records have all required sales fields and valid totals", () => {
  const rows = salesContent();
  expect(rows.length, "sales count").to.be.greaterThan(0);
  rows.forEach((row) => {
    expect(row.id, "id").to.be.a("number");
    expect(row.plantId, "plantId").to.be.a("number");
    expect(row.plantName, "plantName").to.be.a("string").and.not.be.empty;
    expect(row.quantity, "quantity").to.be.a("number");
    expect(row.unitPrice, "unitPrice").to.be.a("number");
    expect(row.totalPrice, "totalPrice").to.be.a("number");
    expect(cents(row.totalPrice), `totalPrice for sale ${row.id}`).to.eq(cents(row.unitPrice * row.quantity));
    expect(row.soldDate, `soldDate for sale ${row.id}`).to.match(UTC_Z_REGEX);
    expect(row.customer, "customer").to.be.a("string").and.not.be.empty;
    expect(row.customerType, "customerType").to.be.oneOf(["ADMIN", "CLIENT"]);
    expect("customerId" in row, "customerId key present").to.eq(true);
  });
});

Then(
  "sale {string} in the sales list has customer {string}, customerType {string} and null customerId",
  (alias: string, customer: string, customerType: string) => {
    const record = salesContent().find((row) => row.id === namedSale(alias).id);
    expect(record, `sale ${alias}`).to.exist;
    expect(record!.customer, "customer").to.eq(customer);
    expect(record!.customerType, "customerType").to.eq(customerType);
    expect(record!.customerId, "customerId").to.eq(null);
  },
);

Then(
  "sale {string} in the sales list has the default Client username, customerType {string} and a numeric customerId",
  (alias: string, customerType: string) => {
    cy.env(["clientUsername"], { log: false }).then(({ clientUsername }) => {
      const record = salesContent().find((row) => row.id === namedSale(alias).id);
      expect(record, `sale ${alias}`).to.exist;
      expect(record!.customer, "customer").to.eq(clientUsername);
      expect(record!.customerType, "customerType").to.eq(customerType);
      expect(record!.customerId, "customerId").to.be.a("number");
    });
  },
);

Then(
  "the {string} sales list contains sale {string} and does not contain sale {string}",
  (name: string, expectedAlias: string, excludedAlias: string) => {
    const ids = salesContent(name).map((row) => row.id);
    expect(ids, `${name} ids`).to.include(namedSale(expectedAlias).id);
    expect(ids, `${name} ids`).not.to.include(namedSale(excludedAlias).id);
  },
);

Then("the {string} sales list matches the {string} sales list", (firstName: string, secondName: string) => {
  const firstIds = salesContent(firstName).map((row) => row.id);
  const secondIds = salesContent(secondName).map((row) => row.id);
  expect(firstIds, `${firstName} vs ${secondName}`).to.deep.eq(secondIds);
});

Then(
  "the {string} sales list contains sale {string} and sale {string}",
  (name: string, firstAlias: string, secondAlias: string) => {
    const ids = salesContent(name).map((row) => row.id);
    expect(ids, `${name} ids`).to.include(namedSale(firstAlias).id);
    expect(ids, `${name} ids`).to.include(namedSale(secondAlias).id);
  },
);

Then(
  "every record in the {string} sales list has customerType {string} and contains sale {string}",
  (name: string, customerType: string, alias: string) => {
    const rows = salesContent(name);
    expect(rows.length, `${name} count`).to.be.greaterThan(0);
    rows.forEach((row) => expect(row.customerType, `sale ${row.id} customerType`).to.eq(customerType));
    expect(rows.map((r) => r.id), `${name} ids`).to.include(namedSale(alias).id);
  },
);

Then("the {string} sales list does not contain sale {string}", (name: string, alias: string) => {
  const ids = salesContent(name).map((row) => row.id);
  expect(ids, `${name} ids`).not.to.include(namedSale(alias).id);
});

Then(
  "the {string} sales list contains sale {string} and sale {string} with UTC soldDate timestamps",
  (name: string, firstAlias: string, secondAlias: string) => {
    const rows = salesContent(name);
    const first = rows.find((row) => row.id === namedSale(firstAlias).id);
    const second = rows.find((row) => row.id === namedSale(secondAlias).id);
    expect(first, `sale ${firstAlias}`).to.exist;
    expect(second, `sale ${secondAlias}`).to.exist;
    expect(first!.soldDate, `${firstAlias} soldDate`).to.match(UTC_Z_REGEX);
    expect(second!.soldDate, `${secondAlias} soldDate`).to.match(UTC_Z_REGEX);
  },
);

Then(
  "the {string} sales list does not contain sale {string} or sale {string}",
  (name: string, firstAlias: string, secondAlias: string) => {
    const ids = salesContent(name).map((row) => row.id);
    expect(ids, `${name} ids`).not.to.include(namedSale(firstAlias).id);
    expect(ids, `${name} ids`).not.to.include(namedSale(secondAlias).id);
  },
);

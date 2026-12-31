/**
 * Member 5: Client My Purchases API (TC-PUR-API-01..04).
 */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminListAll, clientApi, ENDPOINTS, keepResponse } from "../../api";
import { cents, ctx } from "../../context";
import { namedSale, type SaleRecord } from "../../sales";
import type { Page } from "../../types";

const UTC_Z_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function purchaseContent(name: string): SaleRecord[] {
  const res = ctx.responses[name];
  expect(res?.body?.data?.content, `"${name}" data.content`).to.be.an("array");
  return res!.body.data.content as SaleRecord[];
}

// ---------------------------------------------------------------- API actions

When("the default Client requests their default purchases as {string}", (name: string) => {
  clientApi<Page<SaleRecord>>("GET", ENDPOINTS.purchases).then((res) => keepResponse(name, res));
});

When("the default Client requests their purchases as {string}", (name: string) => {
  clientApi<Page<SaleRecord>>("GET", `${ENDPOINTS.purchases}?page=1&size=100`).then((res) => keepResponse(name, res));
});

// ---------------------------------------------------------------- assertions

Then(
  "the {string} list contains sale {string} before sale {string} and excludes Admin sale {string}",
  (name: string, newerAlias: string, olderAlias: string, adminAlias: string) => {
    const ids = purchaseContent(name).map((row) => row.id);
    const newerIdx = ids.indexOf(namedSale(newerAlias).id);
    const olderIdx = ids.indexOf(namedSale(olderAlias).id);
    expect(newerIdx, `${newerAlias} present in ${name}`).to.be.gte(0);
    expect(olderIdx, `${olderAlias} present in ${name}`).to.be.gte(0);
    expect(newerIdx, `${newerAlias} should appear before ${olderAlias}`).to.be.lessThan(olderIdx);
    expect(ids, `${name} should not contain Admin sale ${adminAlias}`).not.to.include(namedSale(adminAlias).id);
  },
);

Then("the {string} records have all required purchase fields and UTC timestamps", (name: string) => {
  const rows = purchaseContent(name);
  expect(rows.length, `${name} count`).to.be.greaterThan(0);
  rows.forEach((row) => {
    expect(row.id, "id").to.be.a("number");
    expect(row.plantId, "plantId").to.be.a("number");
    expect(row.plantName, "plantName").to.be.a("string").and.not.be.empty;
    expect(row.quantity, "quantity").to.be.a("number");
    expect(row.unitPrice, "unitPrice").to.be.a("number");
    expect(row.totalPrice, "totalPrice").to.be.a("number");
    expect(cents(row.totalPrice), `totalPrice for purchase ${row.id}`).to.eq(cents(row.unitPrice * row.quantity));
    expect(row.purchaseDate, `purchaseDate for purchase ${row.id}`).to.match(UTC_Z_REGEX);
  });
});

Then("every purchase in the {string} list belongs only to the default Client", (name: string) => {
  const returnedIds = purchaseContent(name).map((row) => row.id);
  cy.env(["clientUsername"], { log: false }).then(({ clientUsername }) => {
    adminListAll<SaleRecord>(ENDPOINTS.sales).then((allSales) => {
      const salesById = new Map(allSales.map((s) => [s.id, s]));
      const foreign = returnedIds
        .map((id) => salesById.get(id))
        .filter((s) => s && (s.customerType !== "CLIENT" || s.customer !== clientUsername));
      expect(
        foreign.map((s) => ({ id: s!.id, customer: s!.customer, customerType: s!.customerType })),
        `purchases in "${name}" belonging to another user (BUG-PUR-API-001)`,
      ).to.deep.eq([]);
    });
  });
});

Then(
  "sale {string} in the {string} list has unitPrice {float} and totalPrice {float}",
  (alias: string, name: string, unitPrice: number, totalPrice: number) => {
    const record = purchaseContent(name).find((row) => row.id === namedSale(alias).id);
    expect(record, `sale ${alias} in ${name}`).to.exist;
    expect(cents(record!.unitPrice), `${alias} unitPrice`).to.eq(cents(unitPrice));
    expect(cents(record!.totalPrice), `${alias} totalPrice`).to.eq(cents(totalPrice));
  },
);

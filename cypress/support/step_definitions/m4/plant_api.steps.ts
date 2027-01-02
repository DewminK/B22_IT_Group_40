/**
 * Member 4 (224092J): Plant Management API (TC-PLANT-API-01..15).
 * The status, message, field and error checks are the shared steps of common/api.steps.ts.
 *
 * Requests with a JSON body are sent with fetch() and the body text exactly as written in the
 * feature file, so values such as 10.500 or 2.5 reach the API unchanged. The raw response text is
 * kept too: TC-PLANT-API-05 has to see whether the API writes a price as 10.50 or 10.5, and the
 * parsed body cannot show that (both become the number 10.5).
 */
import { DataTable, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, ENDPOINTS, keepResponse, testPlant, type Method } from "../../api";
import { ctx } from "../../context";
import type { Page, Plant } from "../../types";
import { deleteAfterScenario, fillPlantTokens, testMainCategoryId } from "../../plants";

/** Raw response text of the last request sent by sendJson(), reset before every scenario. */
let rawText = "";

function sendJson(token: string, method: Method, url: string, body: string): Cypress.Chainable<Cypress.Response<any>> {
  const fullUrl = `${Cypress.config("baseUrl")}${url}`;
  const request = fetch(fullUrl, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` },
    body,
  }).then(async (res) => {
    const text = await res.text();
    let parsed: any = text;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      // Not JSON: keep the text so the checks can show it.
    }
    return { status: res.status, body: parsed, headers: {}, duration: 0, isOkStatusCode: res.ok, raw: text };
  });
  // No cy commands inside this callback: it only keeps the result (Cypress does not allow both).
  return cy.wrap(request, { log: false }).then((res: any) => {
    rawText = res.raw;
    // A plant made by the request is deleted again after the scenario.
    if (res.status === 201 && res.body?.data?.id && url.startsWith(ENDPOINTS.plants)) deleteAfterScenario(res.body.data.id);
    return keepResponse(`${method} ${url}`, res as Cypress.Response<any>);
  });
}

// ---------------------------------------------------------------- requests

When("the Admin sends {word} {string} with the plant body:", (method: Method, url: string, body: string) => {
  rawText = "";
  cy.adminToken().then((token) => sendJson(token, method, fillPlantTokens(url), fillPlantTokens(body)));
});

When("the Client sends {word} {string} with the plant body:", (method: Method, url: string, body: string) => {
  rawText = "";
  cy.wrap(null, { log: false }).then(() => {
    // The plant tokens must be filled before the Client token request is queued.
    const filledUrl = fillPlantTokens(url);
    const filledBody = fillPlantTokens(body);
    cy.clientToken().then((token) => sendJson(token, method, filledUrl, filledBody));
  });
});

When("the Admin sends a {word} request for the plant {string}", (method: Method, shortName: string) => {
  cy.wrap(null, { log: false }).then(() => {
    const url = `${ENDPOINTS.plants}/${testPlant(shortName).id}`;
    adminApi(method, url).then((res) => keepResponse(`${method} ${url}`, res));
  });
});

When("the Admin lists the plants of the test main category", () => {
  testMainCategoryId().then((mainId) => {
    const url = `${ENDPOINTS.plants}?categoryId=${mainId}&size=100`;
    adminApi<Page<Plant>>("GET", url).then((res) => keepResponse(`GET ${url}`, res));
  });
});

// ---------------------------------------------------------------- checks

Then("the response JSON writes {string} as {word}", (field: string, value: string) => {
  // Looks at the text the API sent, e.g. "price":10.50, before JSON parsing removes the zero.
  const written = new RegExp(`"${field}"\\s*:\\s*(-?[0-9.]+)`).exec(rawText);
  expect(written, `"${field}" in the response text ${rawText}`).to.not.eq(null);
  expect(written![1], `"${field}" as written in the response`).to.eq(value);
});

Then("the response has no data field", () => {
  expect(ctx.res, "response").to.exist;
  expect(ctx.res!.body, "response body").not.to.have.property("data");
});

Then("the returned plants are exactly these test plants, sorted by name:", (table: DataTable) => {
  const expected = table.raw().flat().map((shortName) => testPlant(shortName).name);
  const names = (ctx.res!.body.data as Page<Plant>).content.map((plant) => plant.name);
  expect(names, "plants of the main category, in the returned order").to.deep.eq(expected);
});

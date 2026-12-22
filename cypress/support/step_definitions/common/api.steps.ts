import { DataTable, defineParameterType, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, clientApi, ENDPOINTS, keepResponse, publicApi, type Method } from "../../api";
import { cents, ctx, fillTokens, valueAt } from "../../context";

defineParameterType({
  name: "boolean",
  regexp: /true|false/,
  transformer: (text) => text === "true",
});

function response(): Cypress.Response<any> {
  if (!ctx.res) throw new Error("No API request has been sent in this scenario yet");
  return ctx.res;
}

function namedResponse(name: string): Cypress.Response<any> {
  const res = ctx.responses[name];
  if (!res) throw new Error(`No response named "${name}" in this scenario (kept: ${Object.keys(ctx.responses).join(", ") || "none"})`);
  return res;
}

// ---------------------------------------------------------------- preconditions

Given("the application is running", () => {
  publicApi("GET", ENDPOINTS.health).its("status").should("eq", 200);
});

Given("an Admin token is obtained from the Admin login API", () => {
  cy.adminToken().should("be.a", "string").and("not.be.empty");
});

Given("a Client token is obtained from the Client login API", () => {
  cy.clientToken().should("be.a", "string").and("not.be.empty");
});

// ---------------------------------------------------------------- requests

When("the Admin sends a {word} request to {string}", (method: Method, url: string) => {
  adminApi(method, fillTokens(url)).then((res) => keepResponse(`${method} ${url}`, res));
});

When("the Client sends a {word} request to {string}", (method: Method, url: string) => {
  clientApi(method, fillTokens(url)).then((res) => keepResponse(`${method} ${url}`, res));
});

When("a {word} request is sent to {string} without an Authorization header", (method: Method, url: string) => {
  publicApi(method, fillTokens(url)).then((res) => keepResponse(`${method} ${url}`, res));
});

function checkStatus(res: Cypress.Response<any>, status: number, label: string): void {
  expect(res.status, `${label} HTTP status (message: "${res.body?.message}")`).to.eq(status);
}
function checkMessage(res: Cypress.Response<any>, message: string, label: string): void {
  expect(res.body.message, `${label} message`).to.eq(fillTokens(message));
}
function checkText(res: Cypress.Response<any>, path: string, expected: string, label: string): void {
  expect(valueAt(res.body, path), `${label} ${path}`).to.eq(fillTokens(expected));
}
function checkNumber(res: Cypress.Response<any>, path: string, expected: number, label: string): void {
  const actual = valueAt(res.body, path);
  expect(actual, `${label} ${path}`).to.be.a("number");
  expect(cents(actual as number), `${label} ${path} (in cents)`).to.eq(cents(expected));
}
function checkBoolean(res: Cypress.Response<any>, path: string, expected: boolean, label: string): void {
  expect(valueAt(res.body, path), `${label} ${path}`).to.eq(expected);
}
function checkPresent(res: Cypress.Response<any>, path: string, label: string): void {
  const value = valueAt(res.body, path);
  expect(value, `${label} ${path}`).to.exist;
  expect(String(value), `${label} ${path}`).not.to.be.empty;
}
function checkError(res: Cypress.Response<any>, field: string, message: string, label: string): void {
  expect(res.body.errors, `${label} errors`).to.be.an("object");
  expect(res.body.errors[field], `${label} errors.${field}`).to.eq(message);
}

Then("the response status is {int}", (status: number) => checkStatus(response(), status, "response"));
Then("the {string} response status is {int}", (name: string, status: number) =>
  checkStatus(namedResponse(name), status, `"${name}"`),
);

Then("the response message is {string}", (message: string) => checkMessage(response(), message, "response"));
Then("the {string} response message is {string}", (name: string, message: string) =>
  checkMessage(namedResponse(name), message, `"${name}"`),
);

Then("the response field {string} is {string}", (path: string, expected: string) =>
  checkText(response(), path, expected, "response"),
);
Then("the {string} response field {string} is {string}", (name: string, path: string, expected: string) =>
  checkText(namedResponse(name), path, expected, `"${name}"`),
);

Then("the response field {string} is {float}", (path: string, expected: number) =>
  checkNumber(response(), path, expected, "response"),
);
Then("the {string} response field {string} is {float}", (name: string, path: string, expected: number) =>
  checkNumber(namedResponse(name), path, expected, `"${name}"`),
);

Then("the response field {string} is {boolean}", (path: string, expected: boolean) =>
  checkBoolean(response(), path, expected, "response"),
);
Then("the {string} response field {string} is {boolean}", (name: string, path: string, expected: boolean) =>
  checkBoolean(namedResponse(name), path, expected, `"${name}"`),
);

Then("the response field {string} is present", (path: string) => checkPresent(response(), path, "response"));
Then("the {string} response field {string} is present", (name: string, path: string) =>
  checkPresent(namedResponse(name), path, `"${name}"`),
);

Then("the response field {string} is a UTC timestamp ending in Z", (path: string) => {
  const value = String(valueAt(response().body, path));
  expect(value, path).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  expect(Number.isNaN(Date.parse(value)), `${path} is a valid date`).to.eq(false);
});

Then("the response error for {string} is {string}", (field: string, message: string) =>
  checkError(response(), field, message, "response"),
);
Then("the {string} response error for {string} is {string}", (name: string, field: string, message: string) =>
  checkError(namedResponse(name), field, message, `"${name}"`),
);

Then("the response errors are:", (table: DataTable) => {
  expect(response().body.errors, "errors").to.deep.eq(table.rowsHash());
});

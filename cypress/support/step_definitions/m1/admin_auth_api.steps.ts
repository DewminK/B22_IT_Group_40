/**
 * Member 6 (224242V): Admin login API (TC-AUTH-API-01..03).
 * The login steps are also used by user_management_api.feature (TC-USR-API-10).
 * The Admin username and password come from cypress.env.json, not from the feature files.
 */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ENDPOINTS, keepResponse, publicApi } from "../../api";
import { ctx, fillTokens, valueAt } from "../../context";
import { adminLoginRequest } from "../../users";

/** Name under which the first login response is kept when no name is given. */
const ADMIN_LOGIN = "Admin login";

When("an Admin login request is sent with:", (body: string) => {
  publicApi("POST", ENDPOINTS.adminLogin, JSON.parse(fillTokens(body))).then((res) => keepResponse(ADMIN_LOGIN, res));
});

When("the saved Admin account logs in through the Admin login API", () => {
  adminLoginRequest().then((res) => keepResponse(ADMIN_LOGIN, res));
});

When("the saved Admin account logs in through the Admin login API as {string}", (name: string) => {
  adminLoginRequest().then((res) => keepResponse(name, res));
});

When("an Admin login request is sent with the saved Admin username and the password {string}", (password: string) => {
  adminLoginRequest(password).then((res) => keepResponse(ADMIN_LOGIN, res));
});

Then("the response contains no token", () => {
  expect(ctx.res, "the last response").to.exist;
  expect(valueAt(ctx.res!.body, "data.token"), "response data.token").to.be.undefined;
});

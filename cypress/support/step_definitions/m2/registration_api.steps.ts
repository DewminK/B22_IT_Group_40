/**
 * Member 2: Client registration API (TC-REG-API-01..11).
 * The "account is registered" step is also used by registration_ui.feature.
 */
import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { adminListAll, ENDPOINTS, keepResponse, publicApi } from "../../api";
import { ctx, fillTokens } from "../../context";
import type { LoginData, User } from "../../types";

When("a registration request is sent with:", (body: string) => {
  publicApi("POST", ENDPOINTS.register, JSON.parse(fillTokens(body))).then((res) => (ctx.res = res));
});

// The "as {string}" forms keep the response under a name, so a scenario can send several
// requests in its When steps and check each of them in its Then steps.
When("a registration request is sent as {string} with:", (name: string, body: string) => {
  publicApi("POST", ENDPOINTS.register, JSON.parse(fillTokens(body))).then((res) => keepResponse(name, res));
});

When("a login request is sent as {string} with:", (name: string, body: string) => {
  publicApi("POST", ENDPOINTS.clientLogin, JSON.parse(fillTokens(body))).then((res) => keepResponse(name, res));
});

Given("an account is registered with the username {string} and the email {string}", (username: string, email: string) => {
  publicApi<User>("POST", ENDPOINTS.register, {
    fullName: "Nimal Perera",
    email: fillTokens(email),
    username: fillTokens(username),
    password: "Plant1234",
    confirmPassword: "Plant1234",
  }).then((res) => {
    expect(res.status, `register ${fillTokens(username)}: ${res.body.message}`).to.eq(201);
  });
});

Given("a Client account with the username {string} exists", (username: string) => {
  adminListAll<User>(ENDPOINTS.users, { search: username }).then((users) => {
    const match = users.find((user) => user.username.toLowerCase() === username.toLowerCase());
    expect(match, `Client account "${username}"`).to.exist;
  });
});

Given("the Admin account {string} exists", (username: string) => {
  cy.env(["adminUsername", "adminPassword"], { log: false }).then(({ adminUsername, adminPassword }) => {
    expect(adminUsername, "adminUsername in cypress.env.json").to.eq(username);
    publicApi<LoginData>("POST", ENDPOINTS.adminLogin, { username: adminUsername, password: adminPassword }).then((res) => {
      expect(res.status, "Admin login").to.eq(200);
      expect(res.body.data!.user.role, "role").to.eq("ADMIN");
    });
  });
});

/** The saved account with this username, read back through GET /api/admin/users (not the register response). */
function savedAccount(username: string): Cypress.Chainable<{ user: User | undefined }> {
  const expected = fillTokens(username).toLowerCase();
  // Wrapped in an object: a .then() callback that returns undefined would pass the user list on instead.
  return adminListAll<User>(ENDPOINTS.users, { search: expected }).then((users) => ({
    user: users.find((user) => user.username.toLowerCase() === expected),
  }));
}

// Checks the state after the request, not only the response: the account really was saved.
Then("the User list shows the account {string} as an Active Client", (username: string) => {
  savedAccount(username).then(({ user }) => {
    expect(user, `account "${fillTokens(username)}" in the User list`).to.exist;
    expect(user!.role, "role").to.eq("CLIENT");
    expect(user!.status, "status").to.eq("ACTIVE");
  });
});

Then(
  "the User list shows the account {string} with the full name {string} and the email {string}",
  (username: string, fullName: string, email: string) => {
    savedAccount(username).then(({ user }) => {
      expect(user, `account "${fillTokens(username)}" in the User list`).to.exist;
      expect(user!.fullName, "saved full name").to.eq(fillTokens(fullName));
      expect(user!.email, "saved email").to.eq(fillTokens(email));
    });
  },
);

Then("no account with the username {string} exists", (username: string) => {
  savedAccount(username).then(({ user }) => {
    expect(user, `account "${fillTokens(username)}"`).to.be.undefined;
  });
});

Then("no account with the email {string} exists", (email: string) => {
  const expected = fillTokens(email).toLowerCase();
  adminListAll<User>(ENDPOINTS.users, { search: expected }).then((users) => {
    expect(users.map((user) => user.email.toLowerCase()), "accounts with this email").not.to.include(expected);
  });
});

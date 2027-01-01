/**
 * Member 6 (224242V): Admin User Management API (TC-USR-API-01..12; the sheet has no TC-USR-API-05).
 * The "these Client accounts exist:" step and the "User list shows" step are also used by user_management_ui.feature.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, clientApi, ENDPOINTS, keepResponse } from "../../api";
import { ctx, fillTokens, valueAt } from "../../context";
import type { Page, User } from "../../types";
import {
  adminLoginRequest,
  allClientAccounts,
  createAccount,
  findAccount,
  loginAccount,
  type Status,
} from "../../users";

// ---------------------------------------------------------------- helpers

function lastResponse(): Cypress.Response<any> {
  if (!ctx.res) throw new Error("No API request has been sent in this scenario yet");
  return ctx.res;
}

function namedResponse(name: string): Cypress.Response<any> {
  const res = ctx.responses[name];
  if (!res) throw new Error(`No response named "${name}" in this scenario (kept: ${Object.keys(ctx.responses).join(", ") || "none"})`);
  return res;
}

/** The users in data.content of a list response. */
function listed(res: Cypress.Response<any>): User[] {
  const content = valueAt(res.body, "data.content");
  expect(content, "data.content of the response").to.be.an("array");
  return content as User[];
}

function toStatus(text: string): Status {
  const status = text.trim().toUpperCase();
  if (status !== "ACTIVE" && status !== "INACTIVE") throw new Error(`Unknown status "${text}" (use Active or Inactive)`);
  return status;
}

const containsText = (user: User, text: string) =>
  user.username.toLowerCase().includes(text.toLowerCase()) || user.email.toLowerCase().includes(text.toLowerCase());

// ---------------------------------------------------------------- test data

Given("these Client accounts exist:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    createAccount(row.Username, toStatus(row.Status));
  });
});

Given("more than {int} Client accounts exist", (count: number) => {
  adminApi<Page<User>>("GET", `${ENDPOINTS.users}?size=1`).then((res) => {
    expect(res.status, "GET users").to.eq(200);
    const missing = count + 1 - res.body.data!.totalElements;
    for (let index = 1; index <= missing; index++) createAccount(`pg${index}_{uid}`, "ACTIVE");
  });
});

Given("the Client account {string} logs in and its token is accepted by the Client profile API", (username: string) => {
  findAccount(username).then((account) => {
    loginAccount(account).then((token) => {
      cy.request({ url: "/api/client/me", headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((me) => {
        expect(me.status, `GET /api/client/me with the token of ${account.username}`).to.eq(200);
      });
    });
  });
});

// ---------------------------------------------------------------- requests

function changeStatus(action: "activate" | "deactivate", username: string, name: string): void {
  findAccount(username).then((account) => {
    adminApi("PATCH", `${ENDPOINTS.users}/${account.id}/${action}`).then((res) => keepResponse(name, res));
  });
}

When("the Admin deactivates the Client account {string}", (username: string) => {
  changeStatus("deactivate", username, `deactivate ${username}`);
});

When("the Admin activates the Client account {string}", (username: string) => {
  changeStatus("activate", username, `activate ${username}`);
});

When("the Admin deactivates the Admin account as {string}", (name: string) => {
  // The id of the Admin account comes from the login response (the User list never shows it).
  adminLoginRequest().then((login) => {
    expect(login.status, "Admin login").to.eq(200);
    adminApi("PATCH", `${ENDPOINTS.users}/${login.body.data!.user.id}/deactivate`).then((res) => keepResponse(name, res));
  });
});

When("the Client sends a deactivate request for the Client account {string}", (username: string) => {
  findAccount(username).then((account) => {
    clientApi("PATCH", `${ENDPOINTS.users}/${account.id}/deactivate`).then((res) =>
      keepResponse(`Client deactivate ${username}`, res),
    );
  });
});

When("the Client account {string} sends a GET request to {string} with its token", (username: string, url: string) => {
  findAccount(username).then((account) => {
    expect(account.token, `token of ${account.username} (log it in first)`).to.be.a("string");
    cy.request({
      method: "GET",
      url: fillTokens(url),
      headers: { Authorization: `Bearer ${account.token}` },
      failOnStatusCode: false,
    }).then((res) => keepResponse(`GET ${url} with the token of ${username}`, res));
  });
});

// ---------------------------------------------------------------- the list response

Then(
  "every listed user has an id, a username, a full name, an email, the role CLIENT, a status, a registeredAt in UTC and no password field",
  () => {
    const users = listed(lastResponse());
    expect(users, "listed users").to.have.length.greaterThan(0);
    users.forEach((user) => {
      const label = `user ${user.username}`;
      expect(user.id, `${label} id`).to.be.a("number");
      expect(user.username, `${label} username`).to.be.a("string").and.not.be.empty;
      expect(user.fullName, `${label} fullName`).to.be.a("string").and.not.be.empty;
      expect(user.email, `${label} email`).to.be.a("string").and.not.be.empty;
      expect(user.role, `${label} role`).to.eq("CLIENT");
      expect(user.status, `${label} status`).to.be.oneOf(["ACTIVE", "INACTIVE"]);
      expect(user.registeredAt, `${label} registeredAt`).to.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
      expect(Object.keys(user).filter((key) => /password/i.test(key)), `${label} password fields`).to.deep.eq([]);
    });
  },
);

Then("at most {int} users are listed", (count: number) => {
  expect(listed(lastResponse()).length, "number of listed users").to.be.at.most(count);
});

Then("the {string} response lists at most {int} users", (name: string, count: number) => {
  expect(listed(namedResponse(name)).length, `number of users in "${name}"`).to.be.at.most(count);
});

Then("the users are listed with the newest registeredAt first", () => {
  const times = listed(lastResponse()).map((user) => Date.parse(user.registeredAt));
  times.forEach((time, index) => {
    if (index > 0) expect(times[index - 1], `registeredAt of item ${index} is not older than item ${index + 1}`).to.be.at.least(time);
  });
});

Then("no user in the {string} response has the username {string} or the role {string}", (name: string, username: string, role: string) => {
  const users = listed(namedResponse(name));
  expect(users.filter((user) => user.username.toLowerCase() === username.toLowerCase()), `"${username}" in "${name}"`).to.deep.eq([]);
  expect(users.filter((user) => user.role === role), `role ${role} in "${name}"`).to.deep.eq([]);
});

// The count is compared with the unfiltered list, so the check does not depend on the search it is checking.
Then(
  "the total count in the {string} response equals the number of Client accounts whose username or email contains {string}",
  (name: string, text: string) => {
    const total = valueAt(namedResponse(name).body, "data.totalElements");
    allClientAccounts().then((users) => {
      expect(total, `totalElements of "${name}"`).to.eq(users.filter((user) => containsText(user, text)).length);
    });
  },
);

Then("only users whose username or email contains {string} are listed", (text: string) => {
  const users = listed(lastResponse());
  expect(users, "listed users").to.have.length.greaterThan(0);
  users.forEach((user) => {
    expect(containsText(user, text), `${user.username} / ${user.email} contains "${text}"`).to.eq(true);
  });
});

Then("every listed user has the status {string}", (status: string) => {
  const users = listed(lastResponse());
  expect(users, "listed users").to.have.length.greaterThan(0);
  users.forEach((user) => expect(user.status, `status of ${user.username}`).to.eq(status));
});

Then("the user {string} is listed", (username: string) => {
  const expected = fillTokens(username);
  expect(listed(lastResponse()).map((user) => user.username), "listed usernames").to.include(expected);
});

Then("the user {string} is not listed", (username: string) => {
  const expected = fillTokens(username);
  expect(listed(lastResponse()).map((user) => user.username), "listed usernames").not.to.include(expected);
});

Then("the users in the {string} response are all different from the users in the {string} response", (second: string, first: string) => {
  const firstIds = listed(namedResponse(first)).map((user) => user.id);
  const secondIds = listed(namedResponse(second)).map((user) => user.id);
  expect(secondIds, `users in "${second}"`).to.have.length.greaterThan(0);
  expect(new Set(secondIds).size, `duplicates inside "${second}"`).to.eq(secondIds.length);
  expect(secondIds.filter((id) => firstIds.includes(id)), `users found in both "${first}" and "${second}"`).to.deep.eq([]);
});

// ---------------------------------------------------------------- the state afterwards

// Reads the account back through GET /api/admin/users, so the check shows what was really saved.
Then("the User list shows the Client account {string} with the status {string}", (username: string, status: string) => {
  const expected = fillTokens(username);
  adminApi<Page<User>>("GET", `${ENDPOINTS.users}?search=${encodeURIComponent(expected)}&size=100`).then((res) => {
    expect(res.status, "GET users").to.eq(200);
    const match = res.body.data!.content.find((user) => user.username === expected);
    expect(match, `account "${expected}" in the User list`).to.exist;
    expect(match!.status, `status of ${expected}`).to.eq(status);
  });
});

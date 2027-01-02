/**
 * Member 6 (224242V): helpers for Admin login and Admin User Management (TC-AUTH-*, TC-USR-*).
 *
 * Test accounts are created through the registration API with a {uid} in the username, so a scenario
 * owns the accounts it changes and the tests can run again and again. The app has no delete-user API,
 * so these accounts stay in the database.
 *
 * Exception: a Client who has to be logged in (TC-USR-API-12, TC-USR-UI-12) is the saved Client account from
 * cypress.env.json, because an account registered through the API cannot log in (BUG-REG-API-001, the
 * login returns 404 "User not found"). Its status is put back by the After hook in users/hooks.ts.
 */
import { adminApi, adminListAll, ENDPOINTS, publicApi, type ApiResult } from "./api";
import { fillTokens } from "./context";
import type { LoginData, User } from "./types";

/** Password of every account created by these tests (it passes the registration password rule). */
export const ACCOUNT_PASSWORD = "Plant1234";

export interface Account {
  id: number;
  username: string;
  email: string;
  password: string;
  /** Set when the account has logged in through the API (token "C1" of TC-USR-API-12). */
  token?: string;
  /** Set for an account that already existed: its status before the scenario, put back afterwards. */
  originalStatus?: Status;
}

export type Status = "ACTIVE" | "INACTIVE";

/** Accounts created in this scenario, by username. Reset by the Before hook in users/hooks.ts. */
export const accounts: Record<string, Account> = {};

/** Usernames noted from the list page by a When step, by name ("after one click"). */
export const notedUsernames: Record<string, string[]> = {};

export function resetM1State(): void {
  Object.keys(accounts).forEach((key) => delete accounts[key]);
  Object.keys(notedUsernames).forEach((key) => delete notedUsernames[key]);
}

// ---------------------------------------------------------------- Admin login

/**
 * POST /api/admin/auth/login with the Admin account from cypress.env.json. The request is not logged,
 * so the password never appears in the Cypress command log, screenshots or videos.
 * Pass a password to send the Admin username with a different (for example wrong) password.
 */
export function adminLoginRequest(password?: string): Cypress.Chainable<ApiResult<LoginData>> {
  return cy.env(["adminUsername", "adminPassword"], { log: false }).then(({ adminUsername, adminPassword }) =>
    cy.request<ApiResult<LoginData>["body"]>({
      method: "POST",
      url: ENDPOINTS.adminLogin,
      body: { username: adminUsername, password: password ?? adminPassword },
      failOnStatusCode: false,
      log: false,
    }),
  );
}

/**
 * Replaces {adminUsername}, {adminPassword}, {clientUsername} and {clientPassword} in a feature file value
 * with the ones from cypress.env.json, so the real values are never written in a feature file.
 */
export function withEnvValues(text: string): Cypress.Chainable<string> {
  return cy
    .env(["adminUsername", "adminPassword", "clientUsername", "clientPassword"], { log: false })
    .then((values) =>
      text
        .replace(/\{adminUsername\}/g, values.adminUsername)
        .replace(/\{adminPassword\}/g, values.adminPassword)
        .replace(/\{clientUsername\}/g, values.clientUsername)
        .replace(/\{clientPassword\}/g, values.clientPassword),
    );
}

// ---------------------------------------------------------------- Client accounts

/** Registers a Client account (and deactivates it when the status is INACTIVE). */
export function createAccount(rawUsername: string, status: Status): Cypress.Chainable<Account> {
  const username = fillTokens(rawUsername);
  const email = `${username.toLowerCase()}@gmail.com`;
  return publicApi<User>("POST", ENDPOINTS.register, {
    fullName: "QA Tester",
    email,
    username,
    password: ACCOUNT_PASSWORD,
    confirmPassword: ACCOUNT_PASSWORD,
  }).then((res) => {
    expect(res.status, `register ${username}: ${res.body.message}`).to.eq(201);
    const account: Account = { id: res.body.data!.id, username, email, password: ACCOUNT_PASSWORD };
    accounts[username] = account;
    if (status === "ACTIVE") return cy.wrap(account, { log: false });
    return adminApi("PATCH", `${ENDPOINTS.users}/${account.id}/deactivate`).then((deactivated) => {
      expect(deactivated.status, `deactivate ${username}: ${deactivated.body.message}`).to.eq(200);
      return account;
    });
  });
}

/**
 * An account created in this scenario, or (if the name is not one of them) the one found in the User list.
 * The name may use {clientUsername}. The saved Client account comes with its password from cypress.env.json.
 */
export function findAccount(rawUsername: string): Cypress.Chainable<Account> {
  return withEnvValues(fillTokens(rawUsername)).then((username) => {
    const known = accounts[username];
    if (known) return cy.wrap(known, { log: false });
    return cy.env(["clientUsername", "clientPassword"], { log: false }).then(({ clientUsername, clientPassword }) =>
      adminListAll<User>(ENDPOINTS.users, { search: username }).then((users) => {
        const match = users.find((user) => user.username === username);
        expect(match, `Client account "${username}" in the User list`).to.exist;
        const account: Account = {
          id: match!.id,
          username,
          email: match!.email,
          password: username === clientUsername ? clientPassword : "",
          originalStatus: match!.status,
        };
        accounts[username] = account;
        return account;
      }),
    );
  });
}

/** Puts every account that existed before the scenario back to the status it had (After hook). */
export function restoreExistingAccounts(): void {
  Object.values(accounts)
    .filter((account) => account.originalStatus)
    .forEach((account) => {
      adminListAll<User>(ENDPOINTS.users, { search: account.username }).then((users) => {
        const current = users.find((user) => user.username === account.username);
        if (!current || current.status === account.originalStatus) return;
        const action = account.originalStatus === "ACTIVE" ? "activate" : "deactivate";
        adminApi("PATCH", `${ENDPOINTS.users}/${account.id}/${action}`).then((res) => {
          expect(res.status, `put ${account.username} back to ${account.originalStatus}: ${res.body.message}`).to.eq(200);
        });
      });
    });
}

/** Logs the account in through the Client login API and keeps its token (token C1 of TC-USR-API-12). */
export function loginAccount(account: Account): Cypress.Chainable<string> {
  return publicApi<LoginData>("POST", ENDPOINTS.clientLogin, {
    username: account.username,
    password: account.password,
  }).then((res) => {
    expect(res.status, `login of ${account.username}: ${res.body.message}`).to.eq(200);
    account.token = res.body.data!.token;
    return account.token;
  });
}

/** Every Client account in the User list (the API never lists Admin accounts). */
export function allClientAccounts(): Cypress.Chainable<User[]> {
  return adminListAll<User>(ENDPOINTS.users);
}

/** A username compared the way the list is sorted: not case sensitive. */
export function sortKey(username: string): string {
  return username.toLowerCase();
}

/** True when every neighbouring pair of values is in order. */
export function isSorted(values: string[], direction: "asc" | "desc"): boolean {
  return values.every((value, index) => {
    if (index === 0) return true;
    const before = sortKey(values[index - 1]);
    const current = sortKey(value);
    return direction === "asc" ? before <= current : before >= current;
  });
}

// ---------------------------------------------------------------- Users page (/admin/users)

export const USER_ROWS = "#users-body tr";
export const SUMMARY_LINE = '[data-testid="list-summary"]';
export const EMPTY_MESSAGE = '[data-testid="users-empty"]';
const SUMMARY = /^Showing (\d+)(?:–(\d+))? of (\d+) \S+$/;

/** Waits until the list has finished loading: a summary line, or the "No users found" message. */
export function waitForUserList(): void {
  cy.get("body", { log: false }).should("not.have.class", "d-none");
  cy.get("#users-body", { log: false }).should(($body) => {
    const summary = $body.closest("main").find(SUMMARY_LINE).text().trim();
    const loaded = SUMMARY.test(summary) || $body.find(EMPTY_MESSAGE).length > 0;
    expect(loaded, "the user list has loaded").to.eq(true);
  });
}

/**
 * Runs an action that reloads the list (search, filter, sorting) and waits until the new rows are
 * shown. Unlike waitForListReload in ui.ts this also finishes when the result is "No users found".
 */
export function reloadUserList(action: () => void): void {
  cy.get(USER_ROWS, { log: false }).invoke("attr", "data-stale", "true");
  action();
  cy.get("#users-body tr[data-stale]", { log: false }).should("not.exist");
  waitForUserList();
}

/** The usernames shown on the current page. */
export function usernamesOnPage(): Cypress.Chainable<string[]> {
  return cy.get("#users-body", { log: false }).then(($body) =>
    $body
      .find(".user-username")
      .toArray()
      .map((cell) => cell.textContent!.trim()),
  );
}

/** The row of a user on the current page. */
export function userRow(username: string): Cypress.Chainable<JQuery<HTMLTableRowElement>> {
  return cy
    .contains("#users-body .user-username", new RegExp(`^\\s*${username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`))
    .closest("tr");
}

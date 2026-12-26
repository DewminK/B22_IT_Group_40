/**
 * Member 6 (224242V): Admin Users page, /admin/users (TC-USR-UI-01..12).
 * Test accounts are created through the registration API ("these Client accounts exist:" in
 * user_management_api.steps.ts). Rows are found by searching for the scenario's {uid}, so a scenario
 * never depends on how many users the database already holds.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { fillTokens } from "../../context";
import { collectAllPages } from "../../ui";
import {
  allClientAccounts,
  EMPTY_MESSAGE,
  findAccount,
  isSorted,
  notedUsernames,
  reloadUserList,
  userRow,
  usernamesOnPage,
  waitForUserList,
  withEnvValues,
} from "../../users";

const SEARCH_FIELD = '[data-testid="user-search"]';
const SEARCH_BUTTON = '[data-testid="user-search-button"]';
const PAGE_ALERT = '[data-testid="page-alert"] .alert-text';
const DIALOG = '[data-testid="confirm-dialog"]';
const DEACTIVATE_REQUEST = "deactivateRequest";

// ---------------------------------------------------------------- small helpers

function channels(color: string): number[] {
  return (color.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
}
const isGreen = ([r, g, b]: number[]) => g > r + 20 && g > b + 20;
const isGrey = ([r, g, b]: number[]) => Math.max(r, g, b) - Math.min(r, g, b) < 25;

function openUsersPage(): void {
  // Counts every deactivate request the page sends, for TC-USR-UI-10 ("Cancel sends nothing").
  cy.intercept("PATCH", "**/api/admin/users/*/deactivate").as(DEACTIVATE_REQUEST);
  cy.visit("/admin/users");
  waitForUserList();
}

function searchFor(text: string): void {
  cy.get(SEARCH_FIELD).clear().type(fillTokens(text));
  reloadUserList(() => cy.get(SEARCH_BUTTON).click());
}

function clickDeactivate(username: string): void {
  userRow(fillTokens(username)).find(".btn-deactivate").click();
}

/**
 * Wait until the prompt has finished opening. Bootstrap ignores a close request made while the prompt is still
 * fading in, so a click that comes too early would leave the prompt open.
 */
function promptFullyOpen(): void {
  cy.get(DIALOG)
    .should("be.visible")
    .and(($dialog) => {
      expect(getComputedStyle($dialog[0]).opacity, "prompt opacity").to.equal("1");
    });
  cy.wait(400, { log: false });
}

function confirmPrompt(): void {
  promptFullyOpen();
  cy.get('[data-testid="confirm-ok"]').click();
  cy.get(DIALOG).should("not.be.visible");
}

/** Text of the action button of a row, e.g. "Deactivate" (the icon has no text). */
function actionOf(row: JQuery<HTMLTableRowElement>): string {
  return row.find("button").text().trim();
}

// ---------------------------------------------------------------- opening, searching and filtering

When("the Admin opens the Users page", () => {
  openUsersPage();
});

When("the Admin enters {string} in the Search field", (text: string) => {
  cy.get(SEARCH_FIELD).clear().type(fillTokens(text));
});

When("the Admin clicks the Search button", () => {
  reloadUserList(() => cy.get(SEARCH_BUTTON).click());
});

When("the Admin searches the list for {string}", (text: string) => {
  searchFor(text);
});

When("the Admin reads the usernames on every page as {string}", (name: string) => {
  collectAllPages(($row) => $row.find(".user-username").text().trim()).then(({ rows }) => {
    notedUsernames[name] = rows;
  });
});

When("the Admin notes the usernames on the page as {string}", (name: string) => {
  usernamesOnPage().then((names) => {
    notedUsernames[name] = names;
  });
});

// ---------------------------------------------------------------- page layout and list content

Then("the user list shows these columns in this order:", (table: DataTable) => {
  const columns = table.raw().flat();
  cy.get("#users-table thead th")
    .should("have.length", columns.length)
    .each(($header, index) => {
      expect($header.text().trim(), `column ${index + 1}`).to.eq(columns[index]);
    });
});

Then("at most {int} users are shown on the page", (count: number) => {
  usernamesOnPage().then((names) => {
    expect(names.length, "users on the page").to.be.within(1, count);
  });
});

// The page shows no role, so the check is: the Admin is not on the page, and every listed name is a Client account.
Then("only Client accounts are listed", () => {
  usernamesOnPage().then((names) => {
    withEnvValues("{adminUsername}").then((admin) => {
      expect(names.map((name) => name.toLowerCase()), "usernames on the page").not.to.include(admin.toLowerCase());
      allClientAccounts().then((clients) => {
        const known = clients.map((client) => client.username);
        names.forEach((name) => expect(known, `${name} is a Client account in GET /api/admin/users`).to.include(name));
      });
    });
  });
});

Then("the usernames noted as {string} do not include the Admin account {string}", (name: string, username: string) => {
  withEnvValues(username).then((admin) => {
    const names = notedUsernames[name];
    expect(names, `usernames noted as "${name}"`).to.have.length.greaterThan(0);
    expect(names.map((value) => value.toLowerCase()), `usernames noted as "${name}"`).not.to.include(admin.toLowerCase());
  });
});

// "unless a Client username or email contains admin": decided from the full Client list, not from the page itself.
Then("the list shows {string} unless a Client account contains {string}", (message: string, text: string) => {
  allClientAccounts().then((clients) => {
    const matching = clients.filter(
      (client) => client.username.toLowerCase().includes(text.toLowerCase()) || client.email.toLowerCase().includes(text.toLowerCase()),
    );
    if (matching.length === 0) {
      cy.get(EMPTY_MESSAGE).should("be.visible").and("have.text", message);
      return;
    }
    usernamesOnPage().then((names) => {
      expect(names, "listed usernames").to.have.length.greaterThan(0);
      names.forEach((listedName) => {
        expect(matching.map((client) => client.username), `${listedName} contains "${text}"`).to.include(listedName);
      });
    });
  });
});

Then("only users whose username or email contains {string} are displayed", (text: string) => {
  cy.get("#users-body tr").should("have.length.greaterThan", 0);
  cy.get(`#users-body ${EMPTY_MESSAGE}`).should("not.exist");
  cy.get("#users-body tr").each(($row) => {
    const rowText = `${$row.find(".user-username").text()} ${$row.find(".user-email").text()}`.toLowerCase();
    expect(rowText, `row "${$row.find(".user-username").text()}"`).to.contain(text.toLowerCase());
  });
});

Then("the message {string} is displayed in the user list", (message: string) => {
  cy.get(EMPTY_MESSAGE).should("be.visible").and("have.text", message);
  cy.get("#users-body .user-username").should("not.exist");
});

Then("every user on every page shows the {string} badge", (label: string) => {
  collectAllPages(($row) => $row.find(".user-status .badge").text().trim()).then(({ rows, total }) => {
    expect(rows, "users read on all pages").to.have.length(total);
    expect(rows.length, "users read").to.be.greaterThan(0);
    rows.forEach((status, index) => expect(status, `Status of user ${index + 1}`).to.eq(label));
  });
});

Then("the usernames noted as {string} are in ascending alphabetical order", (name: string) => {
  expect(notedUsernames[name], `usernames noted as "${name}"`).to.have.length.greaterThan(1);
  expect(isSorted(notedUsernames[name], "asc"), `ascending: ${notedUsernames[name].join(", ")}`).to.eq(true);
});

Then("the usernames noted as {string} are in descending alphabetical order", (name: string) => {
  expect(notedUsernames[name], `usernames noted as "${name}"`).to.have.length.greaterThan(1);
  expect(isSorted(notedUsernames[name], "desc"), `descending: ${notedUsernames[name].join(", ")}`).to.eq(true);
});

// ---------------------------------------------------------------- status badge and action of one row

Then("the user {string} shows a green {string} badge", (username: string, label: string) => {
  userRow(fillTokens(username)).find(".user-status .badge").should(($badge) => {
    expect($badge.text().trim(), "badge text").to.eq(label);
    expect(isGreen(channels($badge.css("background-color"))), `badge colour ${$badge.css("background-color")} is green`).to.eq(true);
  });
});

Then("the user {string} shows a grey {string} badge", (username: string, label: string) => {
  userRow(fillTokens(username)).find(".user-status .badge").should(($badge) => {
    expect($badge.text().trim(), "badge text").to.eq(label);
    expect(isGrey(channels($badge.css("background-color"))), `badge colour ${$badge.css("background-color")} is grey`).to.eq(true);
  });
});

Then("the action of the user {string} is {string}", (username: string, action: string) => {
  userRow(fillTokens(username)).should(($row) => {
    expect(actionOf($row), `action of ${fillTokens(username)}`).to.eq(action);
  });
});

// ---------------------------------------------------------------- Deactivate and Activate

When("the Admin clicks Deactivate on the row of the user {string}", (username: string) => {
  clickDeactivate(username);
});

When("the Admin clicks Activate on the row of the user {string}", (username: string) => {
  userRow(fillTokens(username)).find(".btn-activate").click();
});

When("the Admin confirms the prompt", () => {
  confirmPrompt();
});

When("the Admin cancels the prompt", () => {
  promptFullyOpen();
  cy.get('[data-testid="confirm-cancel"]').click();
  cy.get(DIALOG).should("not.be.visible");
  // "Nothing happens" cannot be waited for, so give a request that Cancel might wrongly send time to start.
  cy.wait(1000, { log: false });
});

Then("a confirmation prompt is displayed", () => {
  cy.get(DIALOG).should("be.visible");
});

Then("the confirmation prompt shows {string}", (message: string) => {
  cy.get('[data-testid="confirm-message"]').should("have.text", fillTokens(message));
});

Then("the confirmation prompt is closed", () => {
  cy.get(DIALOG).should("not.be.visible");
});

Then("no confirmation prompt is displayed", () => {
  cy.get("body").then(($body) => {
    expect($body.find(`${DIALOG}.show`).length, "open confirmation prompts").to.eq(0);
  });
});

Then("the Users page shows the message {string}", (message: string) => {
  cy.get(PAGE_ALERT).should("be.visible").and("have.text", message);
});

Then("no message is displayed on the Users page", () => {
  cy.get('[data-testid="page-alert"]').should("be.empty");
});

Then("no deactivate request was sent to the server", () => {
  cy.get(`@${DEACTIVATE_REQUEST}.all`).should("have.length", 0);
});

// ---------------------------------------------------------------- TC-USR-UI-12: effect on a logged-in Client

Given("the Client {string} is logged in on the Client App", (username: string) => {
  findAccount(username).then((account) => {
    expect(account.password, `password of ${account.username} (only the saved Client account has one)`).not.to.be.empty;
    cy.visit("/client/login");
    cy.get('[data-testid="login-username"]').type(account.username);
    cy.get('[data-testid="login-password"]').type(account.password, { log: false });
    cy.get('[data-testid="login-submit"]').click();
    cy.location("pathname").should("eq", "/client/plants");
    cy.get('[data-testid="header-username"]').should("have.text", account.username);
  });
});

// Done through the Admin pages, as the sheet says ("deactivate the Client user on /admin/users").
Given("the Admin deactivates the Client {string} on the Users page", (username: string) => {
  withEnvValues(fillTokens(username)).then((name) => {
    openUsersPage();
    searchFor(name);
    clickDeactivate(name);
    confirmPrompt();
    cy.get(PAGE_ALERT).should("have.text", "User deactivated successfully.");
  });
});

When("the Client opens My Purchases in the Client App", () => {
  // The Client App checks the login with the server whenever a page opens.
  cy.visit("/client/purchases");
});

Then("the Client is redirected to {string}", (path: string) => {
  cy.location("pathname").should("eq", path);
});

Then("the Client is logged out of the Client App", () => {
  cy.window().should((win) => {
    expect(win.localStorage.getItem("qa.client.session"), "saved Client session").to.be.null;
  });
  cy.get('[data-testid="header-login"]').should("be.visible");
});

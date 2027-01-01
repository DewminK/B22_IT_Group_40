import { Given } from "@badeball/cypress-cucumber-preprocessor";

Given("the Admin is logged in", () => {
  cy.loginAdminUI();
});

Given("the Client is logged in", () => {
  cy.loginClientUI();
});

Given("an Admin token is obtained from the Admin login API", () => {
  cy.adminToken().should("be.a", "string").and("not.be.empty");
});

Given("a Client token is obtained from the Client login API", () => {
  cy.clientToken().should("be.a", "string").and("not.be.empty");
});

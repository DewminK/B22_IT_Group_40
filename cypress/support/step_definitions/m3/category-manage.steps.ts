/** Steps for adding, editing and deleting categories (TC-CAT-UI-07 to TC-CAT-UI-13). */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import {
  adminListAll,
  createCategory,
  createPlant,
  ENDPOINTS,
  ensureCategoryListData,
  testSubCategory,
} from "../../api";
import { ctx, fillTokens } from "../../context";
import { exactly, openDeleteDialog, searchCategory } from "../../ui";
import type { ApiResponse, Category } from "../../types";

const NONE = "None (main category)";

function categoriesNamed(name: string): Cypress.Chainable<Category[]> {
  return adminListAll<Category>(ENDPOINTS.categories).then((all) =>
    cy.wrap(all.filter((category) => category.name === name), { log: false }),
  );
}

// ---------------------------------------------------------------- test data

Given("the category list has its test data", () => {
  ensureCategoryListData();
});

Given("a disposable main category with a sub-category exists", () => {
  testSubCategory(); // "M<uid>" and "S<uid>", deleted by the After hook
});

Then("the category {string} gets another sub-category {string}", (parent: string, name: string) => {
  categoriesNamed(fillTokens(parent)).then((found) => {
    createCategory(fillTokens(name), found[0].id);
  });
});

Then("the test sub-category gets the plant {string}", (shortName: string) => {
  createPlant(shortName, "10.00", 5);
});

// ---------------------------------------------------------------- add and edit

When("the Admin opens {string}", (path: string) => {
  cy.visit(path);
});

Then("the Category Name field is marked as mandatory", () => {
  cy.get('label[for="name"] .text-danger').should("be.visible").and("have.text", "*");
});

Then("the Parent Category dropdown offers None and the main categories only", () => {
  adminListAll<Category>(ENDPOINTS.categories).then((all) => {
    const expected = [NONE, ...all.filter((c) => c.parentId === null).map((c) => c.name)].sort();
    cy.get('[data-testid="category-parent"] option').should(($options) => {
      const actual = $options.toArray().map((option) => option.textContent ?? "").sort();
      expect(actual, "parent choices").to.deep.eq(expected);
    });
  });
});

Then("the category {string} is not offered as a parent", (name: string) => {
  cy.get('[data-testid="category-parent"]').should("be.visible");
  cy.contains('[data-testid="category-parent"] option', exactly(fillTokens(name))).should("not.exist");
});

Then("the Admin enters the category name {string}", (name: string) => {
  cy.get('[data-testid="category-name"]').clear().type(fillTokens(name));
});

Then("the Admin clicks Save on the category form", () => {
  // Track a category created by the UI at once, so it is cleaned up even if a later step fails.
  cy.intercept("POST", `**${ENDPOINTS.categories}`, (req) => {
    req.continue((res) => {
      const body = res.body as ApiResponse<Category>;
      if (res.statusCode === 201 && body.data) ctx.categoryIds.push(body.data.id);
    });
  });
  cy.get('[data-testid="category-save"]').click();
});

Then("the category name field shows the error {string}", (message: string) => {
  cy.get('[data-testid="category-name-error"]').should("be.visible").and("have.text", message);
});

Then("no category named {string} exists", (name: string) => {
  categoriesNamed(fillTokens(name)).then((found) => {
    expect(found, `categories named "${name}"`).to.have.length(0);
  });
});

Then("the success message {string} is displayed", (message: string) => {
  cy.get('[data-testid="page-alert"] .alert-success').should("be.visible").and("contain.text", message);
});

Then("the category {string} is listed as a main category without extra spaces", (text: string) => {
  const name = fillTokens(text);
  searchCategory(name);
  cy.contains("tbody td.category-name", name).should(($cell) => {
    expect($cell.text(), "name shown in the list").to.eq(name);
  });
  cy.contains("tbody td.category-name", name).siblings(".category-parent").should("have.text", "—");
  categoriesNamed(name).then((found) => {
    expect(found, `saved categories named exactly "${name}"`).to.have.length(1);
  });
});

Then("the Admin opens the Edit page of the category {string}", (text: string) => {
  const name = fillTokens(text);
  cy.visit("/admin/categories");
  searchCategory(name);
  cy.get(`a[aria-label="Edit ${name}"]`).click();
  cy.location("pathname").should("match", /^\/admin\/categories\/edit\/\d+$/);
  cy.get('[data-testid="page-title"]').should("have.text", "Edit Category");
  cy.get("#breadcrumb-current").should("have.text", "Edit Category");
  cy.get('[data-testid="category-name"]').should("be.visible").and("have.value", name);
});

Then("the Edit Category form shows the name {string} and the parent {string}", (name: string, parent: string) => {
  cy.get('[data-testid="category-name"]').should("have.value", fillTokens(name));
  cy.get('[data-testid="category-parent"] option:selected').should("have.text", fillTokens(parent));
});

Then("the category {string} is listed with parent {string}", (name: string, parent: string) => {
  searchCategory(fillTokens(name));
  cy.contains("tbody td.category-name", exactly(fillTokens(name)))
    .siblings(".category-parent")
    .should("have.text", fillTokens(parent));
});

// ---------------------------------------------------------------- delete

let deleteRequests = 0;
let refusals = 0;

Then("the Admin opens the delete confirmation for {string}", (text: string) => {
  const name = fillTokens(text);
  deleteRequests = 0;
  cy.intercept("DELETE", `**${ENDPOINTS.categories}/*`, () => {
    deleteRequests++;
  });
  searchCategory(name);
  openDeleteDialog(name);
});

Then("the confirmation dialog asks to delete the category {string}", (name: string) => {
  cy.get("#confirm-title").should("have.text", "Delete category");
  cy.get('[data-testid="confirm-message"]').should(
    "have.text",
    `Are you sure you want to delete the category "${fillTokens(name)}"?`,
  );
  cy.get('[data-testid="confirm-cancel"]').should("be.visible").and("have.text", "Cancel");
  cy.get('[data-testid="confirm-ok"]').should("be.visible").and("have.text", "Delete");
});

Then("the Admin cancels the deletion", () => {
  cy.get('[data-testid="confirm-cancel"]').click();
  cy.get("#confirm-dialog").should("not.be.visible");
});

Then("the category {string} is still listed and no delete request was sent", (text: string) => {
  const name = fillTokens(text);
  cy.contains("tbody td.category-name", exactly(name)).should("be.visible");
  categoriesNamed(name).then((found) => {
    expect(found, name).to.have.length(1);
    expect(deleteRequests, "DELETE requests").to.eq(0);
  });
});

Then("deleting the category {string} is refused with {string}", (text: string, message: string) => {
  const name = fillTokens(text);
  searchCategory(name);
  // A new alias each time, because one scenario tries several deletions.
  const alias = `refusedDelete${++refusals}`;
  cy.intercept("DELETE", `**${ENDPOINTS.categories}/*`).as(alias);
  openDeleteDialog(name);
  cy.get('[data-testid="confirm-ok"]').click();
  cy.wait(`@${alias}`).its("response.statusCode").should("eq", 409);
  cy.get('[data-testid="page-alert"] .alert-danger .alert-text').should("have.text", message);
  cy.get("#confirm-dialog").should("not.be.visible");
  cy.contains("tbody td.category-name", exactly(name)).should("be.visible");
  categoriesNamed(name).then((found) => {
    expect(found, `${name} is not deleted`).to.have.length(1);
  });
});

Then("the category pagination controls are hidden", () => {
  cy.get('[data-testid="pagination"]').should("be.empty");
});

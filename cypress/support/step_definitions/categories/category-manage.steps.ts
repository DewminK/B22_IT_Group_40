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
import { exactly } from "../../ui";
import { categoryListPage } from "../../pages/admin/CategoryListPage";
import { categoryFormPage } from "../../pages/admin/CategoryFormPage";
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
  categoryFormPage.mandatoryMark().should("be.visible").and("have.text", "*");
});

Then("the Parent Category dropdown offers None and the main categories only", () => {
  adminListAll<Category>(ENDPOINTS.categories).then((all) => {
    const expected = [NONE, ...all.filter((c) => c.parentId === null).map((c) => c.name)].sort();
    categoryFormPage.parentOptions().should(($options) => {
      const actual = $options.toArray().map((option) => option.textContent ?? "").sort();
      expect(actual, "parent choices").to.deep.eq(expected);
    });
  });
});

Then("the category {string} is not offered as a parent", (name: string) => {
  categoryFormPage.parentDropdown().should("be.visible");
  categoryFormPage.parentOption(fillTokens(name)).should("not.exist");
});

Then("the Admin enters the category name {string}", (name: string) => {
  categoryFormPage.enterName(fillTokens(name));
});

Then("the Admin clicks Save on the category form", () => {
  // Track a category created by the UI at once, so it is cleaned up even if a later step fails.
  cy.intercept("POST", `**${ENDPOINTS.categories}`, (req) => {
    req.continue((res) => {
      const body = res.body as ApiResponse<Category>;
      if (res.statusCode === 201 && body.data) ctx.categoryIds.push(body.data.id);
    });
  });
  categoryFormPage.save();
});

Then("the category name field shows the error {string}", (message: string) => {
  categoryFormPage.nameError().should("be.visible").and("have.text", message);
});

Then("no category named {string} exists", (name: string) => {
  categoriesNamed(fillTokens(name)).then((found) => {
    expect(found, `categories named "${name}"`).to.have.length(0);
  });
});

Then("the success message {string} is displayed", (message: string) => {
  categoryListPage.successAlert().should("be.visible").and("contain.text", message);
});

Then("the category {string} is listed as a main category without extra spaces", (text: string) => {
  const name = fillTokens(text);
  categoryListPage.find(name);
  categoryListPage.categoryName(name).should(($cell) => {
    expect($cell.text(), "name shown in the list").to.eq(name);
  });
  categoryListPage.categoryName(name).siblings(".category-parent").should("have.text", "—");
  categoriesNamed(name).then((found) => {
    expect(found, `saved categories named exactly "${name}"`).to.have.length(1);
  });
});

Then("the Admin opens the Edit page of the category {string}", (text: string) => {
  const name = fillTokens(text);
  categoryListPage.open();
  categoryListPage.find(name);
  categoryListPage.editLink(name).click();
  cy.location("pathname").should("match", /^\/admin\/categories\/edit\/\d+$/);
  categoryFormPage.pageTitle().should("have.text", "Edit Category");
  categoryFormPage.breadcrumbCurrent().should("have.text", "Edit Category");
  categoryFormPage.nameField().should("be.visible").and("have.value", name);
});

Then("the Edit Category form shows the name {string} and the parent {string}", (name: string, parent: string) => {
  categoryFormPage.nameField().should("have.value", fillTokens(name));
  categoryFormPage.selectedParent().should("have.text", fillTokens(parent));
});

Then("the category {string} is listed with parent {string}", (name: string, parent: string) => {
  categoryListPage.find(fillTokens(name));
  categoryListPage.categoryName(exactly(fillTokens(name)))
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
  categoryListPage.find(name);
  categoryListPage.openDeleteDialog(name);
});

Then("the confirmation dialog asks to delete the category {string}", (name: string) => {
  categoryListPage.confirmTitle().should("have.text", "Delete category");
  categoryListPage.confirmMessage().should(
    "have.text",
    `Are you sure you want to delete the category "${fillTokens(name)}"?`,
  );
  categoryListPage.confirmCancelButton().should("be.visible").and("have.text", "Cancel");
  categoryListPage.confirmDeleteButton().should("be.visible").and("have.text", "Delete");
});

Then("the Admin cancels the deletion", () => {
  categoryListPage.confirmCancelButton().click();
  categoryListPage.confirmDialog().should("not.be.visible");
});

Then("the category {string} is still listed and no delete request was sent", (text: string) => {
  const name = fillTokens(text);
  categoryListPage.categoryName(exactly(name)).should("be.visible");
  categoriesNamed(name).then((found) => {
    expect(found, name).to.have.length(1);
    expect(deleteRequests, "DELETE requests").to.eq(0);
  });
});

Then("deleting the category {string} is refused with {string}", (text: string, message: string) => {
  const name = fillTokens(text);
  categoryListPage.find(name);
  // A new alias each time, because one scenario tries several deletions.
  const alias = `refusedDelete${++refusals}`;
  cy.intercept("DELETE", `**${ENDPOINTS.categories}/*`).as(alias);
  categoryListPage.openDeleteDialog(name);
  categoryListPage.confirmDeleteButton().click();
  cy.wait(`@${alias}`).its("response.statusCode").should("eq", 409);
  categoryListPage.errorAlertText().should("have.text", message);
  categoryListPage.confirmDialog().should("not.be.visible");
  categoryListPage.categoryName(exactly(name)).should("be.visible");
  categoriesNamed(name).then((found) => {
    expect(found, `${name} is not deleted`).to.have.length(1);
  });
});

Then("the category pagination controls are hidden", () => {
  categoryListPage.pagination().should("be.empty");
});

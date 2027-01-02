import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import {
  adminApi,
  adminListAll,
  createCategory,
  ENDPOINTS,
  ensureCategoriesExist,
  keepResponse,
} from "../../api";

import { ctx, fillTokens } from "../../context";
import type { ApiResponse, Category, Page } from "../../types";

/** The page of categories in the last API response. */
function categoryPage(): Page<Category> {
  const body = ctx.res?.body as ApiResponse<Page<Category>> | undefined;
  if (!body?.data) throw new Error("The last response has no category page");
  return body.data;
}

/** Compare two category names alphabetically, ignoring case as the database does. */
function compareText(first: string, second: string): number {
  const a = first.toLowerCase();
  const b = second.toLowerCase();
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The ID of the category with exactly this name. */
function idOf(name: string): Cypress.Chainable<number> {
  return adminListAll<Category>(ENDPOINTS.categories).then((all) => {
    const found = all.find((category) => category.name === name);
    if (!found) throw new Error(`No category named "${name}"`);
    return cy.wrap(found.id, { log: false });
  });
}

/** IDs of the main and sub-category made by "a disposable main category with a sub-category exists". */
let testIds = { main: 0, sub: 0 };

function withTestIds(action: () => void): void {
  idOf(fillTokens("M{uid}")).then((main) => {
    idOf(fillTokens("S{uid}")).then((sub) => {
      testIds = { main, sub };
      action();
    });
  });
}

/** Remembers a category that should not have been created, so it is still cleaned up. */
function track(status: number, body: ApiResponse<Category>): void {
  if (status === 201 && body.data) ctx.categoryIds.push(body.data.id);
}

Given("at least two categories exist", () => {
  // Creates a main and a sub-category only if there is no sub-category yet.
  // The shared After hook deletes anything this creates.
  ensureCategoriesExist();
});

Then("the categories are in ascending ID order, starting from the lowest ID", () => {
  const pageIds = categoryPage().content.map((category) => category.id);
  expect(pageIds.length, "categories on page 1").to.be.at.least(2);

  // Read every category, sort the IDs here, and compare with what page 1 returned.
  adminListAll<Category>(ENDPOINTS.categories).then((all) => {
    const lowestIds = all
      .map((category) => category.id)
      .sort((a, b) => a - b)
      .slice(0, pageIds.length);
    expect(pageIds, "IDs on page 1").to.deep.eq(lowestIds);
  });
});

Then("the response has the pagination information for the default first page", () => {
  const data = categoryPage();
  expect(data.page, "page").to.eq(1);
  expect(data.size, "size").to.eq(10);
  expect(data.totalElements, "totalElements").to.be.a("number");
  expect(data.content.length, "records on page 1").to.eq(Math.min(data.size, data.totalElements));
  expect(data.totalPages, "totalPages").to.eq(Math.ceil(data.totalElements / data.size));
  expect(data.first, "first").to.eq(true);
  expect(data.last, "last").to.eq(data.totalPages === 1);
});

Then("all returned categories match the search term {string}", (searchTerm: string) => {
  const categories = categoryPage().content;

  expect(categories, "matching categories").not.to.be.empty;

  const names = categories.map((category) => category.name);

  expect(names, "matching category names").to.include("Indoor");

  names.forEach((name) => {
    expect(name.toLowerCase()).to.include(searchTerm.toLowerCase());
  });
});

Then("the category search results are empty", () => {
  const data = categoryPage();

  expect(data.content, "category search results").to.be.an("array").that.is.empty;
  expect(data.totalElements, "totalElements").to.eq(0);
});

When("the Admin requests the categories under {string}", (name: string) => {
  cy.then(() => {
    adminApi<Page<Category>>("GET", `${ENDPOINTS.categories}?parentId=${ctx.list.indoorId}`)
      .then((res) => keepResponse(`categories under ${name}`, res));
  });
});

Then("all returned categories belong to {string}", (name: string) => {
  const categories = categoryPage().content;
  expect(categories, "filtered categories").not.to.be.empty;
  categories.forEach((category) => expect(category.parentName).to.eq(name));
});

Then("all returned categories belong to parent ID {int}", (parentId: number) => {
  const categories = categoryPage().content;

  expect(categories, "filtered categories").not.to.be.empty;

  categories.forEach((category) => {
    expect(category.parentId).to.eq(parentId);
  });
});

Then(
  "the categories are sorted by {string} in {string} order",
  (sortBy: string, sortDir: string) => {
    const categories = categoryPage().content;

    expect(categories, "categories to sort").to.have.length.at.least(2);
    expect(sortBy).to.be.oneOf(["id", "name", "parent"]);
    expect(sortDir).to.be.oneOf(["asc", "desc"]);

    const direction = sortDir === "asc" ? 1 : -1;

    const expected = [...categories].sort((a, b) => {
      let comparison = 0;

      if (sortBy === "id") {
        comparison = a.id - b.id;
      } else if (sortBy === "name") {
        comparison = compareText(a.name, b.name);
      } else {
        // Categories without a parent come first in ascending order.
        if (a.parentName === null && b.parentName !== null) {
          comparison = -1;
        } else if (a.parentName !== null && b.parentName === null) {
          comparison = 1;
        } else if (a.parentName !== null && b.parentName !== null) {
          comparison = compareText(a.parentName, b.parentName);
        }
      }

      // Reverse the main sorting order for descending requests.
      if (comparison !== 0) {
        return comparison * direction;
      }

      // Equal sorting values are ordered by category ID.
      return a.id - b.id;
    });

    const actualIds = categories.map((category) => category.id);
    const expectedIds = expected.map((category) => category.id);

    expect(actualIds, `${sortBy} sorting in ${sortDir} order`)
      .to.deep.equal(expectedIds);
  }
);

When("the Admin retrieves category page 1 and page 2 with page size 1", () => {
  adminApi<Page<Category>>("GET", `${ENDPOINTS.categories}?page=1&size=1`)
    .then((res) => {
      keepResponse("category page 1", res);
    })
    .then(() =>
      adminApi<Page<Category>>("GET", `${ENDPOINTS.categories}?page=2&size=1`),
    )
    .then((res) => {
      keepResponse("category page 2", res);
    });
});

Then("both category pages are returned successfully without duplicate records", () => {
  const firstResponse = ctx.responses["category page 1"];
  const secondResponse = ctx.responses["category page 2"];

  expect(firstResponse.status, "page 1 status").to.eq(200);
  expect(secondResponse.status, "page 2 status").to.eq(200);

  const firstPage = (firstResponse.body as ApiResponse<Page<Category>>).data!;
  const secondPage = (secondResponse.body as ApiResponse<Page<Category>>).data!;

  expect(firstPage.content, "page 1 records").to.have.length(1);
  expect(secondPage.content, "page 2 records").to.have.length(1);

  expect(firstPage.page).to.eq(1);
  expect(secondPage.page).to.eq(2);

  expect(firstPage.totalElements).to.be.at.least(2);
  expect(secondPage.totalElements).to.eq(firstPage.totalElements);

  const firstCategoryId = firstPage.content[0].id;
  const secondCategoryId = secondPage.content[0].id;

  expect(secondCategoryId, "page 2 must not repeat page 1 category")
    .not.to.eq(firstCategoryId);
});

When("the Admin requests main categories excluding the test sub-category and main category", () => {
  withTestIds(() => {
    adminApi<Category[]>("GET", `${ENDPOINTS.categories}/main?excludeId=${testIds.sub}`)
      .then((res) => keepResponse("main excluding sub", res));
    adminApi<Category[]>("GET", `${ENDPOINTS.categories}/main?excludeId=${testIds.main}`)
      .then((res) => keepResponse("main excluding main", res));
  });
});

Then("both main category responses contain the expected categories", () => {
  const ids = (key: string): number[] => {
    const response = ctx.responses[key];
    expect(response.status, key).to.eq(200);
    return (response.body as ApiResponse<Category[]>).data!.map((category) => category.id).sort((a, b) => a - b);
  };
  const withoutSub = ids("main excluding sub");
  const withoutMain = ids("main excluding main");

  // Excluding a sub-category removes no main category.
  expect(withoutSub).to.include(testIds.main);
  expect(withoutSub).not.to.include(testIds.sub);
  // Excluding a main category removes only that one.
  expect(withoutMain).to.deep.eq(withoutSub.filter((id) => id !== testIds.main));
});

When("a main category is created with leading and trailing spaces", () => {
  adminApi<Category>("POST", ENDPOINTS.categories, {
    name: " TrimQA09 ",
    parentId: null,
  }).then((res) => {
    keepResponse("trim category", res);

    const data = (res.body as ApiResponse<Category>).data;

    // Register the created category for automatic cleanup.
    if (res.status === 201 && data) {
      ctx.categoryIds.push(data.id);
    }
  });
});

Then("the category should be created successfully with the trimmed name", () => {
  const response = ctx.responses["trim category"];
  const data = (response.body as ApiResponse<Category>).data;

  expect(response.status).to.eq(201);
  expect(data).to.exist;
  expect(data!.name).to.eq("TrimQA09");
  expect(data!.parentId).to.be.null;
});

When("the Admin creates a category with a name shorter than three characters", () => {
  adminApi<Category>("POST", ENDPOINTS.categories, {
    name: "AB",
    parentId: null,
  }).then((res) => keepResponse("short category name", res));
});

Then("the category creation is rejected with a validation error", () => {
  const response = ctx.responses["short category name"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(400);
  expect(body.success).to.eq(false);
  expect(body.message).to.eq("Validation failed");
  expect(body.errors?.name).to.eq(
    "Category name must be between 3 and 10 characters",
  );
});

When('the Admin creates a duplicate main category named "indoor"', () => {
  adminApi<Category>("POST", ENDPOINTS.categories, {
    name: "indoor",
    parentId: null,
  }).then((res) => {
    track(res.status, res.body);
    keepResponse("duplicate category", res);
  });
});

Then("the category creation is rejected because the name already exists", () => {
  const response = ctx.responses["duplicate category"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(409);
  expect(body.success).to.eq(false);
  expect(body.message).to.eq("Validation failed");
  expect(body.errors?.name).to.eq("Category name already exists");
});

When("the Admin creates a third-level category", () => {
  withTestIds(() => {
    adminApi<Category>("POST", ENDPOINTS.categories, { name: "GrandKid", parentId: testIds.sub })
      .then((res) => {
        track(res.status, res.body);
        keepResponse("third-level category", res);
      });
  });
});

Then("the category creation is rejected because the parent is not a main category", () => {
  const response = ctx.responses["third-level category"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(400);
  expect(body.success).to.eq(false);
  expect(body.message).to.eq("Validation failed");
  expect(body.errors?.parentId).to.eq(
    "Parent category must be a main category",
  );
});

When("the Admin updates the test sub-category with new details", () => {
  withTestIds(() => {
    adminApi<Category>("PUT", `${ENDPOINTS.categories}/${testIds.sub}`, {
      name: fillTokens("H{uid}"),
      parentId: testIds.main,
    }).then((res) => keepResponse("category update", res));
  });
});

Then("the category update succeeds with the new details", () => {
  const response = ctx.responses["category update"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(200);
  expect(body.success).to.eq(true);
  expect(body.message).to.eq("Category updated successfully");
  expect(body.data!.id).to.eq(testIds.sub);
  expect(body.data!.name).to.eq(fillTokens("H{uid}"));
  expect(body.data!.parentId).to.eq(testIds.main);
  expect(body.data!.parentName).to.eq(fillTokens("M{uid}"));
});

When("the Admin attempts to delete a main category with two sub-categories", () => {
  withTestIds(() => {
    createCategory(fillTokens("T{uid}"), testIds.main);
    cy.then(() => {
      adminApi<Category>("DELETE", `${ENDPOINTS.categories}/${testIds.main}`)
        .then((res) => keepResponse("delete category with subcategories", res));
    });
  });
});

Then("the category deletion is rejected because it has subcategories", () => {
  const response = ctx.responses["delete category with subcategories"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(409);
  expect(body.success).to.eq(false);
  expect(body.message).to.eq("Category cannot be deleted because it has 2 sub-categories.");
});

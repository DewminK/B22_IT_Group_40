import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import {
  adminApi,
  adminListAll,
  ENDPOINTS,
  ensureCategoriesExist,
  keepResponse,
} from "../../api";

import { ctx } from "../../context";
import type { ApiResponse, Category, Page } from "../../types";

/** The page of categories in the last API response. */
function categoryPage(): Page<Category> {
  const body = ctx.res?.body as ApiResponse<Page<Category>> | undefined;
  if (!body?.data) throw new Error("The last response has no category page");
  return body.data;
}

/** Compare two category names alphabetically. */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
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

When("the Admin requests main categories excluding category IDs 2 and 1", () => {
  adminApi<Category[]>(
    "GET",
    `${ENDPOINTS.categories}/main?excludeId=2`,
  )
    .then((res) => {
      keepResponse("main categories excluding ID 2", res);
    })
    .then(() =>
      adminApi<Category[]>(
        "GET",
        `${ENDPOINTS.categories}/main?excludeId=1`,
      ),
    )
    .then((res) => {
      keepResponse("main categories excluding ID 1", res);
    });
});

Then("both main category responses contain the expected categories", () => {
  const responseExclude2 = ctx.responses["main categories excluding ID 2"];
  const responseExclude1 = ctx.responses["main categories excluding ID 1"];

  expect(responseExclude2.status).to.eq(200);
  expect(responseExclude1.status).to.eq(200);

  const categoriesExclude2 = (
    responseExclude2.body as ApiResponse<Category[]>
  ).data!;

  const categoriesExclude1 = (
    responseExclude1.body as ApiResponse<Category[]>
  ).data!;

  // Excluding subcategory ID 2 should not remove main category ID 1.
  expect(categoriesExclude2.map((category) => category.id)).to.include(1);
  expect(categoriesExclude2.some((category) => category.id === 2)).to.be.false;

  // Excluding main category ID 1 should remove it from the main category list.
  expect(categoriesExclude1.some((category) => category.id === 1)).to.be.false;

  // All remaining main categories should be present in both responses.
  const remainingIds = categoriesExclude2
  .map((category) => category.id)
  .filter((id) => id !== 1)
  .sort((a, b) => a - b);

  const expectedIds = categoriesExclude1
    .map((category) => category.id)
    .sort((a, b) => a - b);

  expect(remainingIds).to.deep.equal(expectedIds);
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
  }).then((res) => keepResponse("duplicate category", res));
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
  adminApi<Category>("POST", ENDPOINTS.categories, {
    name: "GrandKid",
    parentId: 2,
  }).then((res) => keepResponse("third-level category", res));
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

When("the Admin updates category ID 2 with the new details", () => {
  adminApi<Category>("PUT", `${ENDPOINTS.categories}/2`, {
    name: "Houseplant",
    parentId: 1,
  }).then((res) => {
    keepResponse("category update", res);

    // Restore the original category name after the update.
    return adminApi<Category>("PUT", `${ENDPOINTS.categories}/2`, {
      name: "PlantCare",
      parentId: 1,
    });
  }).then((res) => {
    keepResponse("category restore", res);
  });
});

Then("the category update succeeds and the original details are restored", () => {
  const updateResponse = ctx.responses["category update"];
  const updateBody = updateResponse.body as ApiResponse<Category>;

  const restoreResponse = ctx.responses["category restore"];
  const restoreBody = restoreResponse.body as ApiResponse<Category>;

  // Verify the update.
  expect(updateResponse.status).to.eq(200);
  expect(updateBody.success).to.eq(true);
  expect(updateBody.message).to.eq("Category updated successfully");
  expect(updateBody.data!.id).to.eq(2);
  expect(updateBody.data!.name).to.eq("Houseplant");
  expect(updateBody.data!.parentId).to.eq(1);
  expect(updateBody.data!.parentName).to.eq("Indoor");

  // Verify the original value was restored.
  expect(restoreResponse.status).to.eq(200);
  expect(restoreBody.success).to.eq(true);
  expect(restoreBody.data!.name).to.eq("PlantCare");
  expect(restoreBody.data!.parentId).to.eq(1);
});

When("the Admin attempts to delete main category ID 1", () => {
  adminApi<Category>("DELETE", `${ENDPOINTS.categories}/1`).then((res) =>
    keepResponse("delete category with subcategories", res),
  );
});

Then("the category deletion is rejected because it has subcategories", () => {
  const response = ctx.responses["delete category with subcategories"];
  const body = response.body as ApiResponse<Category>;

  expect(response.status).to.eq(409);
  expect(body.success).to.eq(false);
  expect(body.message).to.eq(
    "Category cannot be deleted because it has 3 sub-categories.",
  );
});

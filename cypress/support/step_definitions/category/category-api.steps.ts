import { Given, Then } from "@badeball/cypress-cucumber-preprocessor";
import { adminListAll, ENDPOINTS, ensureCategoriesExist } from "../../api";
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


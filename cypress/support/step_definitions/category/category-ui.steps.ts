import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import {
  collectAllPages,
  exactly,
  openDeleteDialog,
  readSummary,
  waitForListReload,
} from "../../ui";

import {
  adminListAll,
  ENDPOINTS,
  prepareSingleRecordLastPage,
  markTestCategoryDeleted,
} from "../../api";

import type { Category } from "../../types";

import { ctx } from "../../context";

Then(
  "the category table displays the columns ID, Name, Parent and Actions",
  () => {
    cy.get("thead th").should("have.length", 4).then(($headers) => {
      const headers = $headers.toArray().map((header) =>
        header.innerText.trim(),
      );

      expect(headers).to.deep.equal(["ID", "Name", "Parent", "Actions"]);
    });
  },
);

Then("categories are displayed in ascending order of ID", () => {
  cy.get("tbody tr").should(($rows) => {
    const ids = $rows.toArray().map((row) =>
      Number(row.querySelector("td")?.textContent?.trim()),
    );

    expect(ids.length).to.be.greaterThan(1);
    expect(ids.every(Number.isInteger)).to.eq(true);
    expect(ids).to.deep.equal([...ids].sort((a, b) => a - b));
  });
});

Then("main categories show a dash in the Parent column", () => {
  cy.contains("tbody tr td:nth-child(2)", /^Indoor$/)
    .should("be.visible")
    .closest("tr")
    .find("td")
    .eq(2)
    .should(($cell) => {
      expect($cell.text().trim()).to.eq("—");
    });
});

When("the Admin searches categories for {string}", (term: string) => {
  cy.get("tbody tr", { log: false }).invoke("attr", "data-stale", "true");

  cy.get('[data-testid="category-search"]')
    .clear()
    .type(`${term}{enter}`);

  cy.get("tbody tr[data-stale]", { log: false }).should("not.exist");
});

Then("the category results include {string}", (name: string) => {
  cy.contains("tbody tr td:nth-child(2)", exactly(name))
    .should("be.visible");
});

Then("no category records are displayed", () => {
  cy.get("tbody td.category-name").should("not.exist");
});

Then("the empty-result message {string} is displayed", (message: string) => {
  cy.get('[data-testid="categories-empty"]')
    .should("be.visible")
    .and("have.text", message);
});

Then("the category list summary is empty", () => {
  cy.get('[data-testid="list-summary"]').should(($summary) => {
    expect($summary.text().trim()).to.eq("");
  });
});

Then("the Parent category filter lists All and main categories only", () => {
  collectAllPages((row) => {
    const cells = row.find("td");

    return {
      name: cells.eq(1).text().trim(),
      parent: cells.eq(2).text().trim(),
    };
  }).then(({ rows }) => {
    const mainCategories = rows
      .filter((row) => row.parent === "—")
      .map((row) => row.name)
      .sort((a, b) => a.localeCompare(b));

    cy.get('[data-testid="category-parent-filter"]')
      .find("option")
      .then(($options) => {
        const options = Array.from($options).map(
          (option) => option.textContent?.trim() ?? "",
        );

        expect(options).to.deep.equal(["All", ...mainCategories]);
      });
  });
});

Then("all displayed categories have parent {string}", (parent: string) => {
  cy.get("tbody tr").should(($rows) => {
    expect($rows.length).to.be.greaterThan(0);

    $rows.each((_index, row) => {
      const cells = row.querySelectorAll("td");

      expect(cells[2]?.textContent?.trim()).to.eq(parent);
    });
  });
});

Then(
  "categories are sorted by {string} in {string} order with ID tie-breaking",
  (column: string, direction: string) => {
    if (!["ID", "Name", "Parent"].includes(column)) {
      throw new Error(`Unsupported sorting column: ${column}`);
    }

    if (!["ascending", "descending"].includes(direction)) {
      throw new Error(`Unsupported sorting direction: ${direction}`);
    }

    cy.get("tbody tr").should(($rows) => {
      const rows = $rows.toArray().map((row) => {
        const cells = row.querySelectorAll("td");

        return {
          id: Number(cells[0]?.textContent?.trim()),
          name: cells[1]?.textContent?.trim() ?? "",
          parent: cells[2]?.textContent?.trim() === "—"
            ? ""
            : cells[2]?.textContent?.trim() ?? "",
        };
      });

      expect(rows.length).to.be.greaterThan(1);

      for (let i = 1; i < rows.length; i++) {
        const previous = rows[i - 1];
        const current = rows[i];

        let comparison = 0;

        if (column === "ID") {
          comparison = previous.id - current.id;
        } else if (column === "Name") {
          comparison = previous.name.localeCompare(current.name);
        } else {
          comparison = previous.parent.localeCompare(current.parent);
        }

        if (direction === "descending") {
          comparison *= -1;
        }

        expect(
          comparison,
          `${column} ${direction} ordering at rows ${i} and ${i + 1}`,
        ).to.be.at.most(0);

        if (comparison === 0) {
          expect(
            previous.id,
            "Equal sort values should be ordered by ID",
          ).to.be.at.most(current.id);
        }
      }
    });
  },
);

Then("a downward arrow is shown on the {string} column header", (column: string) => {
  cy.contains("th[data-sort] .sort-label", exactly(column))
    .closest("th")
    .should("have.attr", "aria-sort", "descending")
    .find(".sort-icon")
    .should("have.class", "bi-arrow-down")
    .and("be.visible");
});

Then("category pagination controls display up to five page numbers", () => {
  cy.get('[data-testid="pagination"]')
    .should("be.visible")
    .within(() => {
      cy.get('button[aria-label="Previous page"]')
        .should("be.disabled");

      cy.get('button[aria-label="Next page"]')
        .should("be.enabled");

      cy.get('button[aria-label^="Page "]').should(($pages) => {
        expect($pages.length).to.be.within(2, 5);
      });
    });
});

Then("the category summary matches the current page", () => {
  readSummary().then((summary) => {
    cy.get('[data-testid="pagination"] button[aria-current="page"]')
      .invoke("attr", "aria-label")
      .then((label) => {
        const page = Number(label?.replace("Page ", ""));

        const expectedFrom = (page - 1) * 10 + 1;
        const expectedTo = Math.min(page * 10, summary.total);

        expect(summary.from).to.eq(expectedFrom);
        expect(summary.to).to.eq(expectedTo);
      });
  });
});

When("the Admin moves to the next category page", () => {
  waitForListReload(() => {
    cy.get('[data-testid="pagination"] button[aria-label="Next page"]')
      .click();
  });
});

When("the Admin moves to the previous category page", () => {
  waitForListReload(() => {
    cy.get('[data-testid="pagination"] button[aria-label="Previous page"]')
      .click();
  });
});

Then("the next category page is active", () => {
  cy.get('[data-testid="pagination"] button[aria-current="page"]')
    .should("have.attr", "aria-label", "Page 2");
});

Then("the first category page is active", () => {
  cy.get('[data-testid="pagination"] button[aria-current="page"]')
    .should("have.attr", "aria-label", "Page 1");
});

Then("category records across all pages contain no duplicates", () => {
  collectAllPages((row) =>
    Number(row.find("td").eq(0).text().trim()),
  ).then(({ rows, total }) => {
    expect(rows.length).to.eq(total);
    expect(new Set(rows).size).to.eq(rows.length);
  });
});

Then("the category URL contains the search and parent filter parameters", () => {
  cy.location("search").should((search) => {
    const params = new URLSearchParams(search);

    expect(params.get("search")).to.eq("t");
    expect(params.get("parentId")).to.eq(String(ctx.list.indoorId));
  });
});

When("the Admin refreshes the category list", () => {
  cy.reload();
  cy.location("pathname").should("eq", "/admin/categories");
});

Then("the search and parent filter remain selected after refresh", () => {
  cy.get('[data-testid="category-search"]')
    .should("have.value", "t");

  cy.get('[data-testid="category-parent-filter"]')
    .should("have.value", String(ctx.list.indoorId));

  cy.location("search").should((search) => {
    const params = new URLSearchParams(search);

    expect(params.get("search")).to.eq("t");
    expect(params.get("parentId")).to.eq(String(ctx.list.indoorId));
  });
});

Then("the Name column remains sorted ascending after refresh", () => {
  cy.get('th[data-sort="name"]')
    .should("have.attr", "aria-sort", "ascending")
    .find(".sort-icon")
    .should("have.class", "bi-arrow-up");
});

Then("the Admin uses the browser Back button", () => {
  cy.go("back");
});

Then("the first category page is restored", () => {
  cy.location("pathname").should("eq", "/admin/categories");

  cy.get('[data-testid="pagination"] button[aria-current="page"]')
    .should("have.attr", "aria-label", "Page 1");
});

When("the Admin resets category filters", () => {
  waitForListReload(() => {
    cy.get('[data-testid="category-reset-button"]').click();
  });
});

Then("the category URL has no query parameters", () => {
  cy.location("search").should("eq", "");
});

Then("the category search field is empty", () => {
  cy.get('[data-testid="category-search"]')
    .should("have.value", "");
});

Then("the Admin prepares a single-record last category page", () => {
  return prepareSingleRecordLastPage().then((data) => {
    ctx.list.lastPageCategoryId = data.targetId;
    ctx.list.lastPageNumber = data.lastPage;
    ctx.list.lastPageTotal = data.total;
    ctx.filters.lastPageCategoryName = data.targetName;

    cy.visit(`/admin/categories?page=${data.lastPage}`);
  });
});

Then("only the temporary category is displayed on the last page", () => {
  const name = ctx.filters.lastPageCategoryName;

  if (!name) throw new Error("Temporary category name was not recorded");

  cy.get("tbody tr").should("have.length", 1);

  cy.contains("tbody tr td:nth-child(2)", exactly(name))
    .should("be.visible");

  const total = ctx.list.lastPageTotal;
  cy.get('[data-testid="list-summary"]')
    .should("have.text", `Showing ${total} of ${total} categories`);
});

Then(
  "the category list returns to the previous page after deletion",
  () => {
    const lastPage = ctx.list.lastPageNumber;
    const totalBeforeDeletion = ctx.list.lastPageTotal;

    if (!lastPage || !totalBeforeDeletion) {
      throw new Error("Last-page test information is missing");
    }

    const previousPage = lastPage - 1;

    cy.location("pathname").should("eq", "/admin/categories");

    cy.location("search").should((search) => {
      const params = new URLSearchParams(search);
      expect(params.get("page")).to.eq(String(previousPage));
    });

    cy.get('[data-testid="pagination"] button[aria-current="page"]')
      .should("have.attr", "aria-label", `Page ${previousPage}`);

    cy.get("tbody tr").should("have.length", 10);

    readSummary().should((summary) => {
      expect(summary.total).to.eq(totalBeforeDeletion - 1);
      expect(summary.from).to.eq((previousPage - 1) * 10 + 1);
      expect(summary.to).to.eq(previousPage * 10);
    });
  },
);

Then("the Admin deletes the only category on the last page", () => {
  const id = ctx.list.lastPageCategoryId;
  const name = ctx.filters.lastPageCategoryName;

  if (!id || !name) {
    throw new Error("Temporary category information is missing");
  }

  cy.intercept("DELETE", `**${ENDPOINTS.categories}/${id}`).as("deleteCategory");

  openDeleteDialog(name);

  cy.get('#confirm-dialog [data-testid="confirm-message"]').should("contain.text", name);
  cy.get('#confirm-dialog [data-testid="confirm-ok"]').should("be.enabled").click();

  // The DELETE must come from the UI click itself.
  cy.wait("@deleteCategory").its("response.statusCode").should("eq", 200);
  cy.get("#confirm-dialog").should("not.be.visible");

  adminListAll<Category>(ENDPOINTS.categories).then((categories) => {
    const stillExists = categories.some(
      (category) => category.id === id,
    );

    expect(stillExists, `${name} should be deleted`).to.eq(false);

    markTestCategoryDeleted(id);
  });
});

Then("the current category count is recorded", () => {
  readSummary().then((summary) => {
    ctx.list.categoriesBeforeAdd = summary.total;
  });
});

Then("the Add Category button is visible", () => {
  cy.contains("a, button", exactly("Add Category"))
    .should("be.visible");
});

When("the Admin opens the Add Category page", () => {
  cy.contains("a, button", exactly("Add Category"))
    .click();

  cy.location("pathname")
    .should("eq", "/admin/categories/add");
});

Then("the Add Category page displays the required fields", () => {
  cy.contains("h1, h2", exactly("Add Category"))
    .should("be.visible");

  cy.get("#breadcrumb-current")
    .should("have.text", "Add Category");

  cy.get('[data-testid="category-name"]')
  .should("be.visible");

  cy.get('[data-testid="category-parent"]')
    .should("be.visible")
    .and("not.have.attr", "required");

  cy.get('[data-testid="category-cancel"]')
    .should("be.visible");
});

Then("the Parent Category dropdown defaults to None", () => {
  cy.get('[data-testid="category-parent"]')
    .should("have.value", "")
    .find("option")
    .first()
    .should("have.text", "None (main category)");
});

Then("the Categories breadcrumb links to the category list", () => {
  cy.get("li.breadcrumb-item a[href='/admin/categories']")
    .should("be.visible")
    .and("have.text", "Categories");
});

When("the Admin cancels category creation", () => {
  cy.get('[data-testid="category-cancel"]').click();

  cy.location("pathname")
    .should("eq", "/admin/categories");
});

Then("the category count remains unchanged", () => {
  readSummary().then((summary) => {
    expect(summary.total).to.eq(
      ctx.list.categoriesBeforeAdd,
    );
  });
});

When("the Admin submits the Add Category form without a name", () => {
  cy.get('[data-testid="category-name"]').clear();
  cy.contains("button", exactly("Save")).click();
});

Then("the required category name message is displayed", () => {
  cy.contains(/category name is required/i)
    .should("be.visible");
});
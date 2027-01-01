import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { collectAllPages, exactly } from "../../ui";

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
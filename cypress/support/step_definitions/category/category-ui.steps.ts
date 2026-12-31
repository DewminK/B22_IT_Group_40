import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { waitForListReload, exactly } from "../../ui";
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
  cy.get("tbody tr").then(($rows) => {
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
  waitForListReload(() => {
    cy.get('[data-testid="category-search"]')
      .clear()
      .type(`${term}{enter}`);
  });
});

Then("the category results include {string}", (name: string) => {
  cy.contains("tbody tr td:nth-child(2)", exactly(name))
    .should("be.visible");
});

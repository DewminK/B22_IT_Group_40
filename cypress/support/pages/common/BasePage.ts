export class BasePage {
  constructor(readonly path: string) {}

  /** Waits until the page script has drawn the page (it hides the body until then). */
  waitUntilReady(): void {
    cy.get("body").should("not.have.class", "d-none");
  }

  open(query = ""): void {
    cy.visit(`${this.path}${query}`);
    this.waitUntilReady();
  }

  waitUntilOpen(): void {
    cy.location("pathname").should("eq", this.path);
    this.waitUntilReady();
  }
}

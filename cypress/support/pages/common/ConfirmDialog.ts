const DIALOG = '[data-testid="confirm-dialog"]';

class ConfirmDialog {
  root() { return cy.get(DIALOG); }
  openRoot() { return cy.get(`${DIALOG}.show`); }
  title() { return cy.get("#confirm-title"); }
  message() { return cy.get('[data-testid="confirm-message"]'); }
  okButton() { return cy.get('[data-testid="confirm-ok"]'); }
  cancelButton() { return cy.get('[data-testid="confirm-cancel"]'); }

  /** Waits until the dialog has finished opening (Bootstrap ignores a close request while it fades in). */
  waitUntilOpen(): void {
    this.root()
      .should("be.visible")
      .and(($dialog) => {
        expect(getComputedStyle($dialog[0]).opacity, "dialog opacity").to.equal("1");
      });
    cy.wait(400, { log: false });
  }

  confirm(): void {
    this.waitUntilOpen();
    this.okButton().click();
    this.root().should("not.be.visible");
  }

  cancel(): void {
    this.waitUntilOpen();
    this.cancelButton().click();
    this.root().should("not.be.visible");
  }
}

export const confirmDialog = new ConfirmDialog();

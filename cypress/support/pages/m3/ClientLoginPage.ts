/** Page Object for the Client login page (/client/login). */
class ClientLoginPage {
  readonly path = "/client/login";

  open() {
    cy.visit(this.path);
  }

  logIn(username: string, password: string) {
    cy.get('[data-testid="login-username"]').type(username);
    cy.get('[data-testid="login-password"]').type(password, { log: false });
    cy.get('[data-testid="login-submit"]').click();
  }
}

export const clientLoginPage = new ClientLoginPage();

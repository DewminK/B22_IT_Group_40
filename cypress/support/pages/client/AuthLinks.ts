const LINKS: Record<string, string> = {
  "Already have an account? Log in": '[data-testid="login-link"]',
  "Don't have an account? Register": '[data-testid="register-link"]',
  "Continue as Guest": '[data-testid="continue-as-guest"]',
};

class AuthLinks {
  link(text: string) {
    const selector = LINKS[text];
    if (!selector) throw new Error(`Unknown link "${text}"`);
    return cy.get(selector);
  }

  addresses(): Cypress.Chainable<Record<string, string>> {
    return cy.get("body").then(($body) => {
      const addresses: Record<string, string> = {};
      Object.entries(LINKS).forEach(([text, selector]) => {
        const link = $body.find(selector).get(0) as unknown as HTMLAnchorElement | undefined;
        if (link) addresses[text] = link.href;
      });
      return addresses;
    });
  }
}

export const authLinks = new AuthLinks();

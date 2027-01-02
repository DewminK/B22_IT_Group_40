import { exactly } from "../../ui";

const MENU_LINK = "#admin-menu .nav-link";
const TOP_BAR = "header.admin-topbar";
const PAGE_ALERT = '[data-testid="page-alert"]';

class AdminLayout {
  sidebar() { return cy.get("#admin-sidebar"); }
  menuButton() { return cy.get('button[aria-controls="admin-sidebar"]'); }
  menuLinks() { return cy.get(MENU_LINK); }
  menuLink(item: string) { return cy.contains(`${MENU_LINK} span`, exactly(item)).closest("a"); }
  activeMenuLink() { return cy.get(`${MENU_LINK}.active`); }

  topBar() { return cy.get(TOP_BAR); }
  brand() { return cy.get(`${TOP_BAR} .navbar-brand`); }
  logo() { return cy.get(`${TOP_BAR} [data-testid="brand-logo"]`); }
  username() { return cy.get('[data-testid="nav-username"]'); }
  logoutButton() { return cy.get('[data-testid="nav-logout"]'); }

  pageAlert() { return cy.get(PAGE_ALERT); }
  alertText() { return cy.get(`${PAGE_ALERT} .alert-text`); }
  successText() { return cy.get(`${PAGE_ALERT} .alert-success .alert-text`); }
  errorText() { return cy.get(`${PAGE_ALERT} .alert-danger .alert-text`); }

  clickMenu(item: string): void {
    this.menuLink(item).click();
  }
}

export const adminLayout = new AdminLayout();

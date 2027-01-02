import type { Layout } from "../../context";
import { exactly } from "../../ui";

const SIDEBAR = "#admin-sidebar";
const MENU_BUTTON = 'button[aria-controls="admin-sidebar"]';
const MENU_LINK = "#admin-menu .nav-link";
const TOP_BAR = "header.admin-topbar";
const BRAND = `${TOP_BAR} .navbar-brand`;
const USERNAME = '[data-testid="nav-username"]';
const LOGOUT = '[data-testid="nav-logout"]';
const PAGE_ALERT = '[data-testid="page-alert"]';

class AdminLayout {
  sidebar() { return cy.get(SIDEBAR); }
  menuButton() { return cy.get(MENU_BUTTON); }
  menuLinks() { return cy.get(MENU_LINK); }
  menuLink(item: string) { return cy.contains(`${MENU_LINK} span`, exactly(item)).closest("a"); }
  activeMenuLink() { return cy.get(`${MENU_LINK}.active`); }

  topBar() { return cy.get(TOP_BAR); }
  brand() { return cy.get(BRAND); }
  logo() { return cy.get(`${TOP_BAR} [data-testid="brand-logo"]`); }
  username() { return cy.get(USERNAME); }
  logoutButton() { return cy.get(LOGOUT); }

  pageAlert() { return cy.get(PAGE_ALERT); }
  alertText() { return cy.get(`${PAGE_ALERT} .alert-text`); }
  successText() { return cy.get(`${PAGE_ALERT} .alert-success .alert-text`); }
  errorText() { return cy.get(`${PAGE_ALERT} .alert-danger .alert-text`); }

  clickMenu(item: string): void {
    this.menuLink(item).click();
  }

  /** What the top bar and the left panel show at the current screen width. */
  readLayout(width: number): Cypress.Chainable<Layout> {
    return cy.get("body").then(($body): Layout => {
      const visible = (selector: string) => {
        const element = $body.find(selector)[0];
        return element ? Cypress.dom.isVisible(element) : false;
      };
      const textOf = (element: Element) => element.textContent?.trim() ?? "";
      const button = $body.find(MENU_BUTTON)[0];
      const brand = $body.find(BRAND)[0];
      const logoutWord = $body.find(`${LOGOUT} span`).filter((_, span) => textOf(span) === "Logout")[0];
      const links = [...$body.find(MENU_LINK)];
      return {
        width,
        sidebarVisible: visible(SIDEBAR),
        menuButtonVisible: visible(MENU_BUTTON),
        menuButtonLeftOfBrand:
          !!button && !!brand && button.getBoundingClientRect().right <= brand.getBoundingClientRect().left,
        usernameTextVisible: visible(USERNAME),
        userIconVisible: visible(`${TOP_BAR} .bi-person-circle`),
        logoutButtonVisible: visible(LOGOUT),
        logoutIconVisible: visible(`${LOGOUT} .bi-box-arrow-right`),
        logoutWordVisible: logoutWord ? Cypress.dom.isVisible(logoutWord) : false,
        menuItems: links
          .filter((link) => Cypress.dom.isVisible(link))
          .map((link) => ({ text: textOf(link), icons: link.querySelectorAll("i.bi").length })),
        highlighted: links.filter((link) => link.classList.contains("active")).map(textOf),
      };
    });
  }
}

export const adminLayout = new AdminLayout();

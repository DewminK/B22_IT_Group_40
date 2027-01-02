/** Page Object for the Client Plant Catalog page (/client/plants), 224024F. */
import { PUBLIC_PLANTS, shortNameOf } from "../../catalog";
import { exactly } from "../../ui";
import { BasePage } from "../common/BasePage";
import { findBadge, normalize, type Badge } from "./stockBadge";

const CARD = ".plant-card";

export interface Card {
  name: string;
  text: string;
  price: string;
  badge: Badge | null;
  hasBuy: boolean;
  buyEnabled: boolean;
}

class PlantCatalogPage extends BasePage {
  // ---------------- elements
  cards() { return cy.get(CARD); }
  card(plantId: number) { return cy.get<HTMLElement>(`${CARD}[data-id="${plantId}"]`); }
  buyButton(plantId: number) { return cy.get(`${CARD}[data-id="${plantId}"] .btn-buy`); }
  plantLink(plantId: number, plantName: string) { return this.card(plantId).contains("a", plantName); }
  searchBox() { return cy.get('[data-testid="catalog-search"]'); }
  searchButton() { return cy.get('[data-testid="catalog-search-button"]'); }
  summary() { return cy.contains(/Showing \d+(–\d+)? of \d+ plants?/); }
  nextPageButton() { return cy.get('button[aria-label="Next page"], a[aria-label="Next page"]').first(); }
  categoryOptions() { return cy.contains("select", "All categories").find("option"); }
  option(text: string) { return cy.contains("select option", exactly(text)); }
  message(text: string) { return cy.contains(text); }

  // ---------------- actions
  open(query = ""): void {
    this.reload(() => cy.visit(`${this.path}${query}`));
  }

  /** Runs an action that reloads the catalog and waits until the new cards (or the empty message) are drawn. */
  reload(action: () => void): void {
    cy.intercept({ method: "GET", pathname: PUBLIC_PLANTS }).as("catalog");
    cy.get("body", { log: false }).then(($body) => {
      $body.find(CARD).attr("data-stale", "true");
    });
    action();
    cy.wait("@catalog");
    this.waitUntilReady();
    cy.get(`${CARD}[data-stale]`, { log: false }).should("not.exist");
    cy.get("body", { log: false }).should(($body) => {
      const drawn = $body.find(CARD).length > 0 || /No plants found/.test($body[0].innerText);
      expect(drawn, "catalog is loaded").to.eq(true);
    });
  }

  search(text: string): void {
    this.searchBox().clear();
    this.searchBox().type(text);
    this.reload(() => this.searchButton().click());
  }

  goToNextPage(): void {
    this.reload(() => this.nextPageButton().click());
  }

  /** Chooses an option by its text in whichever dropdown has it. The page reloads the list immediately. */
  chooseOption(text: string): void {
    this.option(text).then(($option) => {
      this.reload(() => cy.wrap($option.closest("select")).select(String($option.val())));
    });
  }

  clickBuy(plantId: number): void {
    this.buyButton(plantId).click();
  }

  /** Searches for the plant and clicks Buy on its card. */
  buy(plant: { id: number; name: string }): void {
    this.search(plant.name);
    this.buyButton(plant.id).should("be.enabled").click();
  }

  /** force: a real user can also click a disabled button; nothing may happen. */
  clickDisabledBuy(plantId: number): void {
    this.buyButton(plantId).click({ force: true });
    cy.wait(500, { log: false });
  }

  clickPlantName(plantId: number, plantName: string): void {
    this.plantLink(plantId, plantName).click();
  }

  // ---------------- reading the page
  readCards(): Cypress.Chainable<Card[]> {
    return cy.get("body", { log: false }).then(($body) =>
      [...$body.find(CARD)].map((element): Card => {
        const $card = Cypress.$(element) as unknown as JQuery<HTMLElement>;
        const $buy = $card.find(".btn-buy");
        return {
          name: shortNameOf(Number($card.attr("data-id"))),
          text: normalize($card.text()),
          price: /[\d,]+\.\d+/.exec($card.find(".plant-price").text())?.[0] ?? "",
          badge: findBadge($card),
          hasBuy: $buy.length === 1,
          buyEnabled: $buy.length === 1 && !$buy.is(":disabled, .disabled, [aria-disabled='true']"),
        };
      }),
    );
  }
}

export const plantCatalogPage = new PlantCatalogPage("/client/plants");

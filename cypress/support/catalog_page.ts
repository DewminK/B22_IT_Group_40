/** Reading the Client Plant Catalog page: plant cards, stock badges and their colours (224024F). */
import { PUBLIC_PLANTS, shortNameOf } from "./catalog";

export const CARD = ".plant-card";
const BADGE_TEXT = /^(In Stock|Out of Stock|Only \d+ left)$/;

export interface Badge {
  text: string;
  colour: string;
}

export interface Card {
  name: string;
  text: string;
  price: string;
  badge: Badge | null;
  hasBuy: boolean;
  buyEnabled: boolean;
}

export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** Waits until the page script has drawn the page (it hides the body until then). */
export function pageDrawn(): void {
  cy.get("body").should("not.have.class", "d-none");
}

/** Runs an action that reloads the catalog and waits until the new cards (or the empty message) are drawn. */
export function reloadCatalog(action: () => void): void {
  cy.intercept({ method: "GET", pathname: PUBLIC_PLANTS }).as("catalog");
  cy.get("body", { log: false }).then(($body) => {
    $body.find(CARD).attr("data-stale", "true");
  });
  action();
  cy.wait("@catalog");
  pageDrawn();
  cy.get(`${CARD}[data-stale]`, { log: false }).should("not.exist");
  cy.get("body", { log: false }).should(($body) => {
    const drawn = $body.find(CARD).length > 0 || /No plants found/.test($body[0].innerText);
    expect(drawn, "catalog is loaded").to.eq(true);
  });
}

export function visitCatalog(): void {
  reloadCatalog(() => cy.visit("/client/plants"));
}

export function searchCatalog(text: string): void {
  cy.get('[data-testid="catalog-search"]').clear();
  cy.get('[data-testid="catalog-search"]').type(text);
  reloadCatalog(() => cy.get('[data-testid="catalog-search-button"]').click());
}

function findBadge($root: JQuery<HTMLElement>): Badge | null {
  const element = [...$root.find("*:visible")].filter((el) => BADGE_TEXT.test(normalize(el.textContent ?? ""))).pop();
  if (!element) return null;
  const style = getComputedStyle(element);
  const filled = !/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor);
  return { text: normalize(element.textContent ?? ""), colour: filled ? style.backgroundColor : style.color };
}

/** Waits for a stock badge to appear and returns it. */
export function badgeIn(root: () => Cypress.Chainable<JQuery<HTMLElement>>): Cypress.Chainable<Badge> {
  return root()
    .should(($root) => expect(findBadge($root), "stock badge").to.exist)
    .then(($root) => findBadge($root) as Badge);
}

export function readCards(): Cypress.Chainable<Card[]> {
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

const COLOURS: Record<string, (r: number, g: number, b: number) => boolean> = {
  green: (r, g, b) => g > r + 20 && g > b + 20,
  red: (r, g, b) => r > g + 80 && r > b + 80 && g < 90,
  orange: (r, g, b) => r > 180 && g >= 90 && g < r && b < 110,
};

export function checkBadge(badge: Badge | null, colour: string, text: string): void {
  expect(badge?.text, "badge text").to.eq(text);
  const [r, g, b] = (badge!.colour.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  expect(COLOURS[colour](r, g, b), `badge colour ${badge!.colour} is ${colour}`).to.eq(true);
}

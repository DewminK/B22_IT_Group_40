/** The stock badge shown on the catalog cards and on the Plant Details page (224024F). */
const BADGE_TEXT = /^(In Stock|Out of Stock|Only \d+ left)$/;

export interface Badge {
  text: string;
  colour: string;
}

export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

export function findBadge($root: JQuery<HTMLElement>): Badge | null {
  const element = [...$root.find("*:visible")].filter((el) => BADGE_TEXT.test(normalize(el.textContent ?? ""))).pop();
  if (!element) return null;
  const style = getComputedStyle(element);
  const filled = !/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor);
  return { text: normalize(element.textContent ?? ""), colour: filled ? style.backgroundColor : style.color };
}

const COLOURS: Record<string, (r: number, g: number, b: number) => boolean> = {
  green: (r, g, b) => g > r + 20 && g > b + 20,
  red: (r, g, b) => r > g + 80 && r > b + 80 && g < 90,
  orange: (r, g, b) => r > 180 && g >= 90 && g < r && b < 110,
};

/** Checks the text and the colour of a stock badge. */
export function checkBadge(badge: Badge | null, colour: string, text: string): void {
  expect(badge?.text, "badge text").to.eq(text);
  const [r, g, b] = (badge!.colour.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  expect(COLOURS[colour](r, g, b), `badge colour ${badge!.colour} is ${colour}`).to.eq(true);
}

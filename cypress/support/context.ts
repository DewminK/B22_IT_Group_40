/**
 * Data shared between the steps of one scenario.
 * The Before hook in step_definitions/common/hooks.ts resets it before every scenario.
 */

export interface TestPlant {
  id: number;
  /** The full name saved in the app, e.g. "Fern A k3x9q2". */
  name: string;
  price: string;
  quantity: number;
}

/** Where a step ended up: the page, its returnTo value, the login message and the links on it. */
export interface PageVisit {
  pathname: string;
  returnTo: string | null;
  message: string;
  links: Record<string, string>;
}

/** What the Admin top bar and left navigation panel looked like at one screen width. */
export interface Layout {
  width: number;
  sidebarVisible: boolean;
  menuButtonVisible: boolean;
  menuButtonLeftOfBrand: boolean;
  usernameTextVisible: boolean;
  userIconVisible: boolean;
  logoutButtonVisible: boolean;
  logoutIconVisible: boolean;
  logoutWordVisible: boolean;
  /** Visible menu items in order, with the number of icons each one has. */
  menuItems: { text: string; icons: number }[];
  highlighted: string[];
}

export interface Ctx {
  /** Unique text for this scenario. Feature files use it as {uid} so they can run again and again. */
  uid: string;
  /** The last API response. */
  res?: Cypress.Response<any>;
  /**
   * Responses kept by name, for scenarios that send several requests in their When steps and
   * check them all in the Then steps (one Given / When / Then per scenario).
   */
  responses: Record<string, Cypress.Response<any>>;
  /** Raw text of the Dashboard values, by label ("Total revenue" -> "1,285.50"). */
  dashText: Record<string, string>;
  /** Pages reached by the When steps, by name ("after clicking Buy"), checked later by Then steps. */
  visits: Record<string, PageVisit>;
  /** Screen layouts noted by the When steps, by name ("800 px"), checked later by Then steps. */
  layouts: Record<string, Layout>;
  /** Values of list filters noted when a page opened, by label ("Status" -> "All"). */
  filters: Record<string, string>;
  /** Dashboard values noted while loading and after loading (TC-DASH-UI-07). */
  loading: { whileLoading?: string[]; loaded?: string[]; summary?: any };
  /** Values read from the Dashboard cards, by label ("Main categories"). */
  dash: Record<string, number>;
  /** Values read or counted on the list pages ("main categories", "revenue"). */
  list: Record<string, number>;
  /** The rows read from a list page by the last counting step. */
  rows: any[];
  /** Dashboard summary values noted before an action, by path ("sales.total"). */
  noted: Record<string, number>;
  /** Plants created for this scenario, by the short name used in the feature file ("Fern A"). */
  plants: Record<string, TestPlant>;
  /** Sale ids created for this scenario, by the plant's short name. */
  sales: Record<string, number>;
  /** Records created through the API. The After hook deletes them again. */
  categoryIds: number[];
  plantIds: number[];
  saleIds: number[];
  /** The sub-category that holds this scenario's plants. */
  subCategoryId?: number;
}

export const ctx: Ctx = emptyCtx();

function emptyCtx(): Ctx {
  return {
    uid: newUid(),
    res: undefined,
    responses: {},
    dashText: {},
    visits: {},
    layouts: {},
    filters: {},
    loading: {},
    dash: {},
    list: {},
    rows: [],
    noted: {},
    plants: {},
    sales: {},
    categoryIds: [],
    plantIds: [],
    saleIds: [],
    subCategoryId: undefined,
  };
}

export function resetCtx(): void {
  Object.assign(ctx, emptyCtx());
}

/** 6 lowercase letters and digits, e.g. "k3x9q2". */
function newUid(): string {
  return Date.now().toString(36).slice(-5) + Math.floor(Math.random() * 36).toString(36);
}

/**
 * Replaces the tokens used in feature files:
 *   {uid}       this scenario's unique text        nimal_{uid}  -> nimal_k3x9q2
 *   {UID}       the same in upper case             NIMAL{UID}   -> NIMALK3X9Q2
 *   {email:N}   an email address of N characters   {email:101}
 *   {spaces:N}  N space characters                 {spaces:8}
 */
export function fillTokens(text: string): string {
  return text
    .replace(/\{uid\}/g, ctx.uid)
    .replace(/\{UID\}/g, ctx.uid.toUpperCase())
    .replace(/\{email:(\d+)\}/g, (_, length: string) => emailOfLength(Number(length)))
    .replace(/\{spaces:(\d+)\}/g, (_, count: string) => " ".repeat(Number(count)));
}

/**
 * An email of the given length, built like the test data:
 * "p" + uid padded with a's to 40 characters, "@", 30 b's, ".", c's, ".com".
 * 100 characters gives 24 c's and 101 characters gives 25 c's.
 */
export function emailOfLength(length: number): string {
  const local = `p${ctx.uid}`.padEnd(40, "a");
  const cCount = length - local.length - "@".length - 30 - ".".length - ".com".length;
  return `${local}@${"b".repeat(30)}.${"c".repeat(cCount)}.com`;
}

/** Reads a value by its dotted path, e.g. valueAt(body, "data.user.role"). */
export function valueAt(source: unknown, path: string): unknown {
  return path.split(".").reduce<any>((value, key) => (value == null ? undefined : value[key]), source);
}

/** "1,285.50" -> 1285.5 */
export function toNumber(text: string): number {
  return Number(text.replace(/,/g, "").trim());
}

/** Compares money values to the cent, so 0.1 + 0.2 still equals 0.3. */
export function cents(value: number): number {
  return Math.round(value * 100);
}

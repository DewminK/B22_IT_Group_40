import type { ApiResponse, Category, Page, Plant, Sale, User } from "./types";
import { ctx, type TestPlant } from "./context";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type ApiResult<T = any> = Cypress.Response<ApiResponse<T>>;

export const ENDPOINTS = {
  health: "/api/health",
  adminLogin: "/api/admin/auth/login",
  clientLogin: "/api/client/public/auth/login",
  register: "/api/client/public/auth/register",
  summary: "/api/admin/dashboard/summary",
  categories: "/api/admin/categories",
  plants: "/api/admin/plants",
  sales: "/api/admin/sales",
  users: "/api/admin/users",
  purchases: "/api/client/purchases",
} as const;

function send<T>(method: Method, url: string, body?: unknown, token?: string): Cypress.Chainable<ApiResult<T>> {
  return cy.request<ApiResponse<T>>({
    method,
    url,
    body: body as Cypress.RequestBody,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    failOnStatusCode: false,
  });
}

/**
 * Keeps a response as the last response (ctx.res) and under a name (ctx.responses[name]), so a
 * scenario can send several requests in its When steps and check each one in its Then steps.
 */
export function keepResponse<T>(name: string, res: ApiResult<T>): ApiResult<T> {
  ctx.res = res;
  ctx.responses[name] = res;
  return res;
}

/** A request without an Authorization header. */
export function publicApi<T = any>(method: Method, url: string, body?: unknown): Cypress.Chainable<ApiResult<T>> {
  return send<T>(method, url, body);
}

/** A request with the Admin token (Authorization: Bearer <admin token>). */
export function adminApi<T = any>(method: Method, url: string, body?: unknown): Cypress.Chainable<ApiResult<T>> {
  return cy.adminToken().then((token) => send<T>(method, url, body, token));
}

/** A request with the Client token of the default Client account. */
export function clientApi<T = any>(method: Method, url: string, body?: unknown): Cypress.Chainable<ApiResult<T>> {
  return cy.clientToken().then((token) => send<T>(method, url, body, token));
}

/** Reads every page of an Admin list API (100 rows per page) and yields all the rows. */
export function adminListAll<T>(path: string, query: Record<string, string> = {}): Cypress.Chainable<T[]> {
  const rows: T[] = [];
  const loadPage = (page: number): Cypress.Chainable<T[]> => {
    const params = new URLSearchParams({ ...query, page: String(page), size: "100" });
    return adminApi<Page<T>>("GET", `${path}?${params}`).then((res) => {
      expect(res.status, `GET ${path}?${params}`).to.eq(200);
      const data = res.body.data as Page<T>;
      rows.push(...data.content);
      return data.last || data.content.length === 0 ? cy.wrap(rows, { log: false }) : loadPage(page + 1);
    });
  };
  return loadPage(1);
}

/** { categories: { mainCategories: 2 } } -> { "categories.mainCategories": 2 } */
export function flattenNumbers(source: object, prefix = ""): Record<string, number> {
  const result: Record<string, number> = {};
  Object.entries(source).forEach(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") Object.assign(result, flattenNumbers(value, path));
    else if (typeof value === "number") result[path] = value;
  });
  return result;
}

// ---------------------------------------------------------------- test data

export function createCategory(name: string, parentId: number | null): Cypress.Chainable<number> {
  return adminApi<Category>("POST", ENDPOINTS.categories, { name, parentId }).then((res) => {
    expect(res.status, `create category "${name}": ${res.body.message}`).to.eq(201);
    const id = res.body.data!.id;
    ctx.categoryIds.push(id);
    return id;
  });
}

/**
 * A main category "M<uid>" with a sub-category "S<uid>" for this scenario's plants, created once.
 * The check runs inside the command chain, so several plants queued in one step share it.
 */
export function testSubCategory(): Cypress.Chainable<number> {
  return cy.wrap(null, { log: false }).then(() => {
    if (ctx.subCategoryId) return cy.wrap(ctx.subCategoryId, { log: false });
    return createCategory(`M${ctx.uid}`, null)
      .then((mainId) => createCategory(`S${ctx.uid}`, mainId))
      .then((subId) => {
        ctx.subCategoryId = subId;
        return subId;
      });
  });
}

/** Creates the plant "<shortName> <uid>" in this scenario's sub-category. */
export function createPlant(shortName: string, price: string, quantity: number): Cypress.Chainable<TestPlant> {
  return testSubCategory().then((categoryId) =>
    adminApi<Plant>("POST", ENDPOINTS.plants, { name: `${shortName} ${ctx.uid}`, categoryId, price, quantity }).then(
      (res) => {
        expect(res.status, `create plant "${shortName}": ${res.body.message}`).to.eq(201);
        const plant: TestPlant = { id: res.body.data!.id, name: res.body.data!.name, price, quantity };
        ctx.plantIds.push(plant.id);
        ctx.plants[shortName] = plant;
        return plant;
      },
    ),
  );
}

/** A plant created earlier in this scenario, by its short name. */
export function testPlant(shortName: string): TestPlant {
  const plant = ctx.plants[shortName];
  if (!plant) throw new Error(`No test plant "${shortName}" was created in this scenario`);
  return plant;
}

function rememberSale(shortName: string, res: ApiResult<Sale>): void {
  if (res.status === 201 && res.body.data) {
    ctx.saleIds.push(res.body.data.id);
    ctx.sales[shortName] = res.body.data.id;
  }
}

/** POST /api/admin/sales for a test plant. */
export function adminSale(shortName: string, quantity: number): Cypress.Chainable<ApiResult<Sale>> {
  return cy
    .wrap(null, { log: false })
    .then(() => adminApi<Sale>("POST", ENDPOINTS.sales, { plantId: testPlant(shortName).id, quantity }))
    .then((res) => {
      rememberSale(shortName, res);
      return res;
    });
}

/** POST /api/client/purchases for a test plant, as the default Client. */
export function clientPurchase(shortName: string, quantity: number): Cypress.Chainable<ApiResult<Sale>> {
  return cy
    .wrap(null, { log: false })
    .then(() => clientApi<Sale>("POST", ENDPOINTS.purchases, { plantId: testPlant(shortName).id, quantity }))
    .then((res) => {
      rememberSale(shortName, res);
      return res;
    });
}

/** DELETE /api/admin/sales/{id} for the sale of a test plant. */
export function deleteSale(shortName: string): Cypress.Chainable<ApiResult> {
  const id = ctx.sales[shortName];
  if (!id) throw new Error(`No sale of "${shortName}" was created in this scenario`);
  return adminApi("DELETE", `${ENDPOINTS.sales}/${id}`).then((res) => {
    if (res.status === 200) ctx.saleIds = ctx.saleIds.filter((saleId) => saleId !== id);
    return res;
  });
}

/** Creates a main and a sub-category only when the app has no sub-category at all. */
export function ensureCategoriesExist(): void {
  adminApi<Category[]>("GET", `${ENDPOINTS.categories}/sub`).then((res) => {
    expect(res.status, "GET sub-categories").to.eq(200);
    if ((res.body.data ?? []).length === 0) testSubCategory();
  });
}

/** Registers a Client (and deactivates it for INACTIVE) only when no Client has that status yet. */
export function ensureClientWithStatus(status: "ACTIVE" | "INACTIVE"): void {
  adminApi<Page<User>>("GET", `${ENDPOINTS.users}?status=${status}&size=1`).then((res) => {
    expect(res.status, `GET users with status ${status}`).to.eq(200);
    if (res.body.data!.totalElements > 0) return;
    const username = `${status === "ACTIVE" ? "act" : "ina"}_${ctx.uid}`;
    publicApi<User>("POST", ENDPOINTS.register, {
      fullName: "Status Test",
      email: `${username}@gmail.com`,
      username,
      password: "Plant1234",
      confirmPassword: "Plant1234",
    }).then((reg) => {
      expect(reg.status, `register ${username}`).to.eq(201);
      if (status === "INACTIVE") {
        adminApi("PATCH", `${ENDPOINTS.users}/${reg.body.data!.id}/deactivate`).its("status").should("eq", 200);
      }
    });
  });
}

export function cleanupTestData(): void {
  const remove = (path: string, ids: number[]) =>
    [...ids].reverse().forEach((id) => {
      adminApi("DELETE", `${path}/${id}`).then((res) => {
        if (res.status !== 200) cy.log(`Cleanup: DELETE ${path}/${id} returned ${res.status} ${res.body.message}`);
      });
    });
  remove(ENDPOINTS.sales, ctx.saleIds);
  remove(ENDPOINTS.plants, ctx.plantIds);
  remove(ENDPOINTS.categories, ctx.categoryIds);
}

export function prepareSingleRecordLastPage(): Cypress.Chainable<{
  targetId: number;
  targetName: string;
  lastPage: number;
  total: number;
}> {
  return adminListAll<Category>(ENDPOINTS.categories).then((existing) => {
    const additional = (10 - (existing.length % 10)) % 10 + 1;
    const fillerCount = additional - 1;
    const suffix = ctx.uid;

    const createFillers = (index: number): Cypress.Chainable<undefined> => { 
       if (index >= fillerCount) {
        return cy.wrap(undefined, { log: false });
      }

      return createCategory(`F${suffix}${index.toString(36)}`, null)
        .then(() => createFillers(index + 1));
    };

    const targetName = `Z${suffix}`;

    return createFillers(0)
      .then(() => createCategory(targetName, null))
      .then((targetId) => {
        const total = existing.length + additional;

        return {
          targetId,
          targetName,
          lastPage: Math.ceil(total / 10),
          total,
        };
      });
  });
}

/**
 * Makes the category list tests work on any database, including an empty one:
 * a main category "Indoor", a sub-category of it with "t" in its name, and more than one page.
 * Only missing records are created, and the After hook deletes only those.
 */
export function ensureCategoryListData(): void {
  adminListAll<Category>(ENDPOINTS.categories).then((all) => {
    const indoor = all.find((c) => c.parentId === null && c.name.toLowerCase() === "indoor");
    const hasSub = !!indoor && all.some((c) => c.parentId === indoor.id && c.name.toLowerCase().includes("t"));
    let count = all.length;

    const indoorId = indoor
      ? cy.wrap(indoor.id, { log: false })
      : createCategory("Indoor", null).then((id) => {
          count++;
          return cy.wrap(id, { log: false });
        });

    indoorId.then((id) => {
      ctx.list.indoorId = id;
      if (!hasSub) {
        createCategory(`t${ctx.uid}`, id);
        count++;
      }
      cy.then(() => {
        for (let i = 0; count + i < 11; i++) createCategory(`D${ctx.uid}${i.toString(36)}`, null);
      });
    });
  });
}

export function markTestCategoryDeleted(id: number): void {
  ctx.categoryIds = ctx.categoryIds.filter((categoryId) => categoryId !== id);
}

/**
 * npm run check:steps
 *
 * Checks every .feature file against the step definitions without starting Cypress:
 *   - a step with no matching definition            (Cucumber: "Step implementation missing")
 *   - a step that matches two or more definitions    (Cucumber: "Multiple matching step definitions")
 *   - the same step text defined twice               (the lecturer's rule: no duplicated step methods)
 *   - a definition whose function takes the wrong number of arguments
 *   - a scenario with more than one Given, When or Then (the lecturer's rule: one of each, then And)
 *   - a test case ID (@TC-...) used by two scenarios
 * Exit code 1 when anything is wrong, so it can run before a commit or in Jenkins.
 */
const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");
const { CucumberExpression, ParameterTypeRegistry, ParameterType } = require("@cucumber/cucumber-expressions");
const Gherkin = require("@cucumber/gherkin");
const Messages = require("@cucumber/messages");

const ROOT = path.resolve(__dirname, "..");
const STEPS_DIR = path.join(ROOT, "cypress", "support", "step_definitions");
const FEATURES_DIR = path.join(ROOT, "cypress", "e2e");

const filesIn = (dir, ext) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(full, ext);
    return entry.name.endsWith(ext) ? [full] : [];
  });

// 1. Load every step definition file with a stand-in for the Cucumber library that records the definitions.
const definitions = [];
const parameterTypes = [];
const stub = `
  const record = (keyword) => (pattern, fn) => globalThis.__definitions.push({ keyword, pattern, fn });
  module.exports = {
    Given: record("Given"), When: record("When"), Then: record("Then"), Step: record("Step"),
    Before() {}, After() {}, BeforeAll() {}, AfterAll() {}, BeforeStep() {}, AfterStep() {},
    defineParameterType: (type) => globalThis.__parameterTypes.push(type),
    DataTable: class {},
  };`;
const stepFiles = filesIn(STEPS_DIR, ".ts").concat(filesIn(STEPS_DIR, ".js"));
async function main() {
const result = await esbuild.build({
  stdin: {
    contents: stepFiles.map((file) => `import ${JSON.stringify(file.split(path.sep).join("/"))};`).join("\n"),
    resolveDir: ROOT,
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
  logLevel: "silent",
  plugins: [
    {
      name: "cucumber-stub",
      setup(build) {
        build.onResolve({ filter: /^@badeball\/cypress-cucumber-preprocessor$/ }, () => ({ path: "stub", namespace: "stub" }));
        build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: stub, loader: "js" }));
      },
    },
  ],
});
globalThis.__definitions = definitions;
globalThis.__parameterTypes = parameterTypes;
const noop = () => new Proxy(() => {}, { get: () => noop() });
globalThis.cy = noop();
globalThis.Cypress = noop();
["beforeEach", "afterEach", "before", "after"].forEach((name) => (globalThis[name] = () => {}));
new Function("module", "exports", "require", result.outputFiles[0].text)({ exports: {} }, {}, require);

const registry = new ParameterTypeRegistry();
parameterTypes.forEach((type) =>
  registry.defineParameterType(new ParameterType(type.name, type.regexp, null, type.transformer || ((s) => s), true, false)),
);
const matchers = definitions.map((definition) => ({
  ...definition,
  expression:
    typeof definition.pattern === "string"
      ? new CucumberExpression(definition.pattern, registry)
      : { match: (text) => (definition.pattern.exec(text) ? definition.pattern.exec(text).slice(1) : null) },
}));

const problems = [];
const seen = new Map();
definitions.forEach((definition) => {
  const key = String(definition.pattern);
  if (seen.has(key)) problems.push(`Duplicated step definition: "${key}"`);
  seen.set(key, true);
});

// 2. Read every feature file and match its steps (Scenario Outlines are expanded with their Examples).
const used = new Set();
const testCaseIds = new Map();
let scenarioCount = 0;
let stepCount = 0;
for (const file of filesIn(FEATURES_DIR, ".feature")) {
  const relative = path.relative(ROOT, file);
  const parser = new Gherkin.Parser(new Gherkin.AstBuilder(Messages.IdGenerator.uuid()), new Gherkin.GherkinClassicTokenMatcher());
  const feature = parser.parse(fs.readFileSync(file, "utf8")).feature;
  if (!feature) continue;
  const featureTags = feature.tags.map((tag) => tag.name);
  const background = feature.children.find((child) => child.background)?.background?.steps ?? [];

  for (const { scenario } of feature.children.filter((child) => child.scenario)) {
    const keywords = scenario.steps.map((step) => step.keyword.trim());
    ["Given", "When", "Then"].forEach((keyword) => {
      const count = keywords.filter((k) => k === keyword).length;
      if (count > 1) problems.push(`${relative}: "${scenario.name}" has ${count} ${keyword} steps; use And for the extra ones`);
    });

    const variants = scenario.examples.length
      ? scenario.examples.flatMap((examples) =>
          examples.tableBody.map((row) => {
            const values = Object.fromEntries(examples.tableHeader.cells.map((cell, i) => [cell.value, row.cells[i].value]));
            return {
              tags: [...featureTags, ...scenario.tags.map((t) => t.name), ...examples.tags.map((t) => t.name)],
              fill: (text) => text.replace(/<([^>]+)>/g, (all, name) => (name in values ? values[name] : all)),
            };
          }),
        )
      : [{ tags: [...featureTags, ...scenario.tags.map((t) => t.name)], fill: (text) => text }];

    for (const variant of variants) {
      scenarioCount++;
      variant.tags.filter((tag) => tag.startsWith("@TC-")).forEach((id) => {
        const where = `${relative}: "${scenario.name}"`;
        if (testCaseIds.has(id) && testCaseIds.get(id) !== where) problems.push(`${id} is used by two scenarios: ${testCaseIds.get(id)} and ${where}`);
        testCaseIds.set(id, where);
      });
      for (const step of [...background, ...scenario.steps]) {
        stepCount++;
        const text = variant.fill(step.text);
        const matches = matchers.filter((m) => m.expression.match(text));
        matches.forEach((m) => used.add(String(m.pattern)));
        if (matches.length === 0) problems.push(`${relative}: no step definition for "${text}"`);
        else if (matches.length > 1)
          problems.push(`${relative}: "${text}" matches ${matches.length} definitions: ${matches.map((m) => `"${m.pattern}"`).join(", ")}`);
        else {
          const args = matches[0].expression.match(text).length + (step.dataTable || step.docString ? 1 : 0);
          if (matches[0].fn.length !== args)
            problems.push(`${relative}: "${matches[0].pattern}" takes ${matches[0].fn.length} arguments but the step gives ${args}`);
        }
      }
    }
  }
}

const unused = definitions.filter((definition) => !used.has(String(definition.pattern)));
console.log(`${definitions.length} step definitions, ${scenarioCount} scenarios, ${stepCount} steps, ${testCaseIds.size} test case IDs`);
if (unused.length) console.log(`Not used by any feature yet (fine for shared steps):\n  ${unused.map((d) => `"${d.pattern}"`).join("\n  ")}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n  ${[...new Set(problems)].join("\n  ")}`);
  process.exit(1);
}
console.log("No missing, duplicated or ambiguous steps, and every scenario has one Given, one When and one Then.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

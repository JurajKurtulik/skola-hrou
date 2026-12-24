import { test } from "node:test";
import assert from "node:assert/strict";
import { makeSession } from "../src/engine";
import { defaultProductSelection, productFactorLimit, productQuestionGroups, productTopics } from "../src/multiplication";
import { createWorksheet, paperSections, validateSelection, worksheetSelections, worksheetTopicLimit } from "../src/worksheet";

test("Every multiplication and division exercise has one whole-number answer and stays within the selected band", () => {
  for (const topic of productTopics) {
    const defaults = defaultProductSelection(topic.band);
    assert.equal(defaults.format, "result");
    const questions = productQuestionGroups(topic, { ...defaults, format: "mixed" }).flat();
    for (const question of questions) {
      const match = /^(\d+|\?) ([×:]) (\d+|\?) = (\d+|\?)$/.exec(question.prompt)!;
      const [left, right, result] = [match[1], match[3], match[4]]
        .map(value => Number(value === "?" ? question.answers[0] : value));
      const divide = topic.operation === "divide";
      const factor = divide ? right : left;
      const multiplier = divide ? result : right;
      assert.equal((divide ? left / right : left * right), result);
      assert.ok([left, right, result].every(value => Number.isInteger(value) && value > 0 && value <= 100));
      assert.ok(factor >= 2 && factor <= 10);
      assert.ok(factor * multiplier <= productFactorLimit(factor, topic.band));
      if (topic.band === "small") assert.ok(multiplier <= 10);
      if (topic.band === "tens") assert.equal(multiplier % 10, 0);
      if (topic.band === "split") assert.ok(multiplier > 10 && multiplier % 10 !== 0);
    }
    if (topic.id === "divide-split") {
      const fifty = questions.find(question => question.prompt === "50 : 2 = ?");
      assert.deepEqual(fifty?.answers, ["25"]);
      assert.match(fifty!.explanation, /40 a 10/);
    }
  }
});

test("Picked rows and input format survive worksheet generation and regeneration", () => {
  const product = { factors: [2, 3], format: "missing" as const };
  const selection = { topic: "multiply-small", count: 8, product };
  const worksheet = createWorksheet("math", [selection]);
  assert.deepEqual(worksheetSelections(JSON.parse(JSON.stringify(worksheet))), [selection]);
  const newWorksheet = createWorksheet("math", worksheetSelections(worksheet));
  assert.ok(newWorksheet.sections[0].questions.every(question => /^[23] × \? = \d+$/.test(question.prompt)));
  assert.ok(paperSections(worksheet)[0].items.every(item => /^[23] × ________ = \d+$/.test(item.lines[0])));
  assert.ok(validateSelection("math", [{ ...selection, count: 11, product: { ...product, factors: [2] } }]));
  const allRows = defaultProductSelection("small");
  const mixed = makeSession(["divide-small"], 9, [], { "divide-small": { ...allRows, format: "mixed" } });
  assert.equal(new Set(mixed.map(question => question.prompt.split(" : ")[1].split(" ")[0])).size, 9);
  assert.ok(mixed.some(question => question.prompt.startsWith("? : ")));
  assert.ok(mixed.some(question => question.prompt.endsWith(" = ?")));
  const count = worksheetTopicLimit("multiply-tens");
  assert.ok(validateSelection("math", [{ topic: "multiply-tens", count: count + 1 }]));
  const tens = createWorksheet("math", [{ topic: "multiply-tens", count }]);
  assert.ok(tens.sections[0].questions.every(question => question.prompt.endsWith(" = ?")));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  syllables,
  opposites,
  dityni,
  detene,
  sentenceGroups,
  wordSentences,
  alternateSentences,
  capitalSentences,
  categories,
} from "../src/content";
import { storyTemplates, storyText } from "../src/banks/math-stories-grade2";
import { twoStepStories } from "../src/banks/math-two-step-stories-grade2";
import { wishSentences } from "../src/banks/czech-wishes-grade2";
import { synonymGroups } from "../src/banks/czech-synonyms-grade2";
import { rebuses } from "../src/banks/czech-rebuses-grade2";
import { sentenceStories } from "../src/banks/czech-sentence-stories-grade2";
import { bankSizes, generate, makeSession, signature } from "../src/engine";
import { createWorksheet, worksheetQuestions } from "../src/worksheet";
const unique = (values: string[]) => new Set(values).size;
test("New Czech banks meet content floors and the extended sentence lesson mixes all four kinds", () => {
  assert.ok(unique(wishSentences) >= 100);
  assert.ok(unique(synonymGroups.map(([word]) => word)) >= 100);
  assert.ok(unique(rebuses.map(([left, sign, right]) => left + sign + right)) >= 100);
  assert.ok(unique(sentenceStories.map(([first]) => first)) >= 25);
  for (const [left, sign, right, result] of rebuses) {
    assert.equal(sign === "+" ? left + right : left.replace(right, ""), result);
    if (sign === "−") assert.equal(left.split(right).length, 2);
  }
  assert.equal(new Set(makeSession(["sentences-with-wishes"], 8).map((item) => item.answers[0])).size, 4);
  assert.ok(makeSession(["sentences"], 8).every((item) => !item.choices!.includes("Přací")));
});
test("Content floors count real prompts and each sentence kind independently", () => {
  for (const words of [
    syllables.map((x) => x.replaceAll("|", "")),
    wordSentences,
    capitalSentences,
    dityni.map((x) => x[1]),
    detene.map((x) => x[1]),
    opposites.map((x) => x[0]),
  ])
    assert.ok(unique(words) >= 100);
  for (const [kind, words] of sentenceGroups) {
    assert.ok(unique(words) >= 100, kind);
    assert.equal(unique(words), words.length);
    assert.ok(
      words.every((w) =>
        w.endsWith(
          kind === "Tázací" ? "?" : kind === "Rozkazovací" ? "!" : ".",
        ),
      ),
    );
  }
  assert.equal(wordSentences.length, alternateSentences.length);
  assert.ok(unique(categories.flatMap(([, words]) => words)) >= 100);
  assert.equal(unique(storyTemplates.map((s) => s.id)), storyTemplates.length);
  assert.ok(storyTemplates.length >= 25);
  assert.equal(twoStepStories.length, storyTemplates.length);
  assert.equal(unique(twoStepStories.map(([id]) => id)), twoStepStories.length);
  assert.equal(unique(twoStepStories.map(([, , text]) => text)), twoStepStories.length);
  assert.equal(
    unique(storyTemplates.map((s) => s.text)),
    storyTemplates.length,
  );
});
test("Every finite-bank item generates correct distinct choices and preserves all words", () => {
  for (const [topic, size] of Object.entries(bankSizes))
    for (let i = 0; i < size; i++) {
      const q = generate(topic, i);
      assert.equal(q.topic, topic);
      assert.ok(q.answers[0]);
      if (q.kind === "choice") {
        assert.ok(q.choices!.includes(q.answers[0]));
        assert.equal(new Set(q.choices).size, q.choices!.length);
      }
      if (q.kind === "order")
        for (const answer of q.answers)
          assert.deepEqual(
            q.tokens!.map((w) => w.toLocaleLowerCase("cs")).sort(),
            answer.replace(/\.$/, "").toLocaleLowerCase("cs").split(" ").sort(),
          );
    }
});
test("Ten eight-item worksheets use eighty different prompts per fixed Czech topic", () => {
  for (const topic of [
    "syllables",
    "opposites",
    "sentences",
    "wordorder",
    "capitals",
    "dityni",
    "detene",
  ]) {
    let recent: string[] = [];
    for (let round = 0; round < 10; round++) {
      const w = createWorksheet("czech", [{ topic, count: 8 }], recent);
      const keys = worksheetQuestions(w).map(signature);
      assert.ok(
        keys.every((k) => !recent.includes(k)),
        topic,
      );
      recent = [...keys, ...recent];
    }
    assert.equal(new Set(recent).size, 80, topic);
  }
});
test("Exhausted bank repeats the oldest prompt and story templates do not repeat just with new numbers", () => {
  const size = bankSizes.syllables;
  const all = makeSession(["syllables"], size);
  const recent = all.map(signature);
  assert.equal(
    signature(makeSession(["syllables"], 1, recent)[0]),
    recent.at(-1),
  );
  const stories = makeSession(["story"], 25);
  assert.equal(unique(stories.map(signature)), 25);
});
test("Two-step stories substitute three quantities and support both answer formats", () => {
  for (const topic of ["story-two-step", "story-two-step-input"]) {
    const questions = makeSession([topic], twoStepStories.length);
    assert.equal(new Set(questions.map(signature)).size, twoStepStories.length);
    for (const question of questions) {
      const quantities = question.text!.match(/\d+/g)!.map(Number);
      assert.equal(quantities.length, 3);
      assert.ok(!question.text!.includes("{"));
      const equations = [...question.explanation.matchAll(/(\d+) ([+−]) (\d+) = (\d+)/g)];
      assert.equal(equations.length, 2);
      for (const [, left, sign, right, result] of equations) {
        assert.equal(Number(left) + (sign === "+" ? 1 : -1) * Number(right), Number(result));
        assert.ok(Number(result) > 0 && Number(result) <= 100);
      }
      assert.ok(equations[1].slice(1, 4).includes(equations[0][4]));
      assert.equal(question.kind, topic.endsWith("-input") ? "input" : "choice");
      if (question.kind === "input") assert.deepEqual(question.answers, [equations[1][4]]);
    }
  }
});

test("All story templates substitute both quantities and use addition or valid subtraction in range", () => {
  for (const template of storyTemplates)
    for (const [a, b] of [
      [1, 1],
      [4, 2],
      [20, 10],
    ]) {
      const text = storyText(template, a, b);
      assert.ok(!/[{}]/.test(text));
      assert.ok(text.includes(String(a)));
      assert.ok(text.includes(String(b)));
    }
  for (let i = 0; i < 500; i++) {
    const q = generate("story");
    const [a, b, result] = q.answers[0].match(/\d+/g)!.map(Number);
    assert.equal(q.answers[0].includes("+") ? a + b : a - b, result);
    assert.ok(result >= 0 && result <= 100);
    assert.ok(
      q.answers[0].includes("+")
        ? a + b <= 20 || [a, b].every((n) => n % 10 === 0)
        : a <= 20 || [a, b].every((n) => n % 10 === 0),
    );
  }
});

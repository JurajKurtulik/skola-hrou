// Optional browser regression tests against npm run build. No live profiles or API calls.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium, webkit } = require("playwright");

async function open(browser, width, height, touch = true, id = "tablet-test") {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(5000);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "school.test") {
      return route.fulfill({ path: path.join("dist", url.pathname === "/" ? "index.html" : url.pathname) });
    }
    if (url.pathname.endsWith("/progress"))
      return route.fulfill({
        json: { events: [], next: null },
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      });
    return route.abort();
  });
  await page.addInitScript((id) => {
    localStorage.setItem(
      "skola-hrou-session-v1",
      JSON.stringify({
        token: "offline",
        expires: Date.now() + 3600000,
        profile: { id, name: "Test", avatar: "🦉" },
      }),
    );
    let seed = 8989;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  }, id);
  await page.goto("https://school.test");
  await page.locator(".sidebar").waitFor();
  return page;
}

async function choose(page, subject, ...titles) {
  await page.locator(".nav-item").filter({ hasText: subject }).click();
  for (const title of titles) await page.locator(".topic-card").filter({ hasText: title }).first().click();
}

async function fits(page, selector) {
  const box = await page.locator(selector).boundingBox();
  const { width, height } = page.viewportSize();
  assert(
    box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
    selector + " outside " + width + " × " + height + ": " + JSON.stringify(box),
  );
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  return box;
}

async function practice(browser, width, height) {
  const p = await open(browser, width, height);
  await choose(p, "Matematika", "Násobení");
  await fits(p, ".product-start");
  await p.locator(".product-start").tap();
  const action = ".tablet-keyboard > button";
  const digit = (key) => p.locator(".tablet-keys").getByRole("button", { name: key, exact: true }).tap();
  const output = p.locator(".tablet-result");
  await output.waitFor();
  assert.equal(await p.locator(".sidebar").isVisible(), false);
  assert.equal(await p.locator(".number-input").count(), 0);
  for (let i = 0; i < 8; i++) {
    const box = await fits(p, action);
    const [a, b] = (await p.locator(".tablet-equation").innerText()).match(/\d+/g).map(Number);
    if (!i) {
      await digit("0");
      await p.keyboard.press("Enter");
      assert.equal(await output.innerText(), "0");
      await p.locator(".feedback.bad").waitFor();
      assert.deepEqual(await fits(p, action), box);
      await digit("Smazat číslici");
      assert.equal(await p.locator(".feedback").count(), 0);
      await p.keyboard.type("100");
      assert.equal(await output.innerText(), "100");
      await p.keyboard.press("Backspace");
      assert.equal(await output.innerText(), "10");
      await digit("Smazat vše");
    }
    for (const n of String(a * b)) await digit(n);
    await p.locator(action).tap();
    await p.locator(".feedback.good").waitFor();
    assert.deepEqual(await fits(p, action), box);
    assert.equal(await p.evaluate(() => scrollY), 0);
    if (i === 7) assert.match(await p.locator(action).innerText(), /Vyhodnotit/);
    await p.locator(action).tap();
  }
  await p.locator(".results").waitFor();
  assert.match(await p.locator(".results").innerText(), /Před nápovědou: 7 \/ 8 · Po opravě: 8 \/ 8/);
  await p.close();
}

async function navigation(browser) {
  const p = await open(browser, 944, 656, true, "oliver");
  await choose(p, "Matematika", "Dělení");
  await p.getByText("Doplň chybějící číslo", { exact: true }).tap();
  await p.locator(".product-start").tap();
  await p.locator(".tablet-keys button").first().tap();
  await p.setViewportSize({ width: 656, height: 944 });
  await fits(p, ".tablet-keyboard");
  const menu = p.getByRole("button", { name: "Menu", exact: true });
  await menu.tap();
  await p.keyboard.press("9");
  await p.keyboard.press("Escape");
  await p.locator("dialog[open]").waitFor({ state: "hidden" });
  await menu.tap();
  await p.touchscreen.tap(540, 310);
  await p.locator("dialog[open]").waitFor({ state: "hidden" });
  await menu.tap();
  const cancel = p.waitForEvent("dialog").then((d) => d.dismiss());
  await p.locator(".nav-item").first().tap();
  await cancel;
  await p.getByRole("button", { name: /Přejít na úlohu/ }).tap();
  await p.getByRole("button", { name: "Úloha 2" }).tap();
  await p.getByText("Předchozí", { exact: true }).tap();
  await p.getByText("Systémová klávesnice").tap();
  assert.equal(await p.locator(".number-input").inputValue(), "1");
  await p.locator(".number-input").fill("12");
  await p.getByText("Číslice na stránce").tap();
  await p.setViewportSize({ width: 944, height: 656 });
  assert.equal(await p.locator(".tablet-result").innerText(), "12");
  await p.locator(".check-answer").tap();
  await p.setViewportSize({ width: 656, height: 944 });
  assert(await p.locator(".feedback").isVisible());
  await p.setViewportSize({ width: 520, height: 944 });
  assert.equal(await p.locator(".number-input").inputValue(), "12");
  await p.setViewportSize({ width: 944, height: 656 });
  await p.locator(".tablet-result").waitFor();
  assert(await p.locator(".feedback").isVisible());
  await p.close();
}

async function otherExercises(browser) {
  for (const [subject, titles, target] of [
    ["Matematika", ["Slovní úlohy", "Dva kroky · napiš"], ".tablet-keyboard"],
    ["Čeština", ["Čtyřsměrka"], ".word-search-grid"],
    ["Čeština", ["Seřaď věty"], ".sentence-number-bank"],
    ["Čeština", ["Slovní rébusy", "Napiš slovo"], ".tablet-native"],
  ]) {
    const p = await open(browser, 1194, 834);
    await choose(p, subject, ...titles);
    for (const [width, height] of [
      [1194, 834],
      [834, 1194],
      [944, 656],
      [768, 924],
    ]) {
      await p.setViewportSize({ width, height });
      await fits(p, target);
      await fits(p, ".check-answer");
    }
    if (target === ".tablet-native") {
      await p.setViewportSize({ width: 1194, height: 340 });
      await p.locator(".number-input").fill("úkol");
      await fits(p, target);
      await p.locator(".check-answer").tap();
      await fits(p, ".tablet-native .primary");
    }
    await p.close();
  }
  const p = await open(browser, 1194, 834);
  await choose(p, "Zkus si písemku");
  await p.locator(".test-card.math .test-presets button").first().tap();
  for (const text of ["Pokračovat", "Online", "Vygenerovat a spustit"])
    await p.getByText(text, { exact: true }).tap();
  await p.locator(".tablet-keys button").first().tap();
  await p.getByText("Další úloha", { exact: true }).tap();
  assert.equal(await p.locator(".feedback, .check-answer").count(), 0);
  await p.getByRole("button", { name: /Přejít na úlohu · 2/ }).tap();
  assert((await p.locator(".question-dots button").count()) > 20);
  await p.locator(".question-dots button").last().tap();
  await p.getByText("Vyhodnotit", { exact: true }).waitFor();
  await p.close();
}

async function run(engine) {
  const browser = await engine.launch(
    engine === chromium && process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
  );
  try {
    for (const [w, h] of [
      [1194, 834],
      [834, 1194],
      [1180, 820],
      [820, 1180],
      [944, 656],
      [656, 944],
    ]) {
      await practice(browser, w, h);
      console.log(engine.name(), w, h, "OK");
    }
    await navigation(browser);
    await otherExercises(browser);
    for (const [w, h] of [
      [1194, 834],
      [1280, 720],
      [1440, 900],
      [390, 844],
      [844, 390],
    ]) {
      const p = await open(browser, w, h, Math.min(w, h) === 390);
      await choose(p, "Matematika", "Násobení");
      await p.locator(".product-start").click();
      await p.locator(".number-input").fill("99");
      await p.keyboard.press("Enter");
      await p.locator(".feedback.bad").waitFor();
      assert.equal(await p.locator(".tablet-shell").count(), 0);
      assert(await p.locator(".sidebar").isVisible());
      await p.close();
    }
    const preschool = await open(browser, 834, 1194, true, "sarinka");
    await preschool.locator(".preschool-games").waitFor();
    assert.equal(await preschool.locator(".tablet-shell").count(), 0);
    await preschool.close();
    console.log(engine.name(), "navigation, other exercises, desktop and mobile OK");
  } finally {
    await browser.close();
  }
}

run(chromium)
  .then(() => run(webkit))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });

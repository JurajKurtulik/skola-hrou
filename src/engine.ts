import { storyTemplates, storyText } from "./banks/math-stories-grade2";
import { twoStepStories } from "./banks/math-two-step-stories-grade2";
import { rebuses } from "./banks/czech-rebuses-grade2";
import { synonymGroups } from "./banks/czech-synonyms-grade2";
import { sentenceStories } from "./banks/czech-sentence-stories-grade2";
import { wishSentences } from "./banks/czech-wishes-grade2";
import { makeWordSearch } from "./word-search";
import { defaultProductSelection, productQuestionGroups, productTopic, productTopics, type ProductSelection } from "./multiplication";
import {
  topics,
  syllables,
  opposites,
  categories,
  sentenceGroups,
  dityni,
  detene,
  wordSentences,
  alternateSentences,
  capitalSentences,
  type Question,
  type Subject,
} from "./content";
export const shuffle = <T>(xs: readonly T[]): T[] => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const random = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(xs: readonly T[]) => xs[random(0, xs.length - 1)];
export const normalize = (s: string) =>
  s.trim().replace(/\s+/g, " ").normalize("NFC");
export const isCorrect = (q: Question, value: string) =>
  q.answers.some((a) => q.topic === "rebuses-input"
    ? normalize(a).toLocaleLowerCase("cs") === normalize(value).toLocaleLowerCase("cs")
    : normalize(a) === normalize(value));
const q = (
  topic: string,
  prompt: string,
  answer: string,
  explanation: string,
  extra: Partial<Question> = {},
): Question => ({
  id: "",
  topic,
  prompt,
  kind: "input",
  answers: [answer],
  explanation,
  ...extra,
});

function arithmeticChain(): Question {
  let total = random(1, 10);
  let prompt = String(total);
  const steps: string[] = [];
  for (let i = 0; i < 4; i++) {
    const subtract = total > 0 && Math.random() < 0.5;
    const operand = random(1, subtract ? Math.min(10, total) : 10);
    const operation = `${subtract ? "−" : "+"} ${operand}`;
    const next = total + (subtract ? -operand : operand);
    prompt += ` ${operation}`;
    steps.push(`${total} ${operation} = ${next}`);
    total = next;
  }
  return q(
    "arithmetic-chain",
    `${prompt} = ?`,
    String(total),
    `Počítáme zleva doprava. ${steps.join(". ")}.`,
  );
}

function hundredQuestions(): Map<string, Question[][]> {
  const noCrossing: Question[][] = [[], []];
  const crossing: Question[][] = [[], []];
  const twoDigit: Question[][] = [[], [], [], []];
  for (const subtract of [false, true]) {
    const sign = subtract ? "−" : "+";
    const direction = subtract ? -1 : 1;
    for (let left = 10; left <= 99; left++) {
      for (let right = 1; right <= 99; right++) {
        const result = left + direction * right;
        if (result < 0 || result > 100) continue;
        const units = (left % 10) + direction * (right % 10);
        const crosses = units < 0 || units >= 10;
        const equation = `${left} ${sign} ${right}`;
        if (right >= 10) {
          const tens = right - (right % 10);
          const afterTens = left + direction * tens;
          const explanation =
            right % 10
              ? `Nejdřív desítky: ${left} ${sign} ${tens} = ${afterTens}. Potom jednotky: ${afterTens} ${sign} ${right % 10} = ${result}.`
              : `${right} jsou celé desítky. ${equation} = ${result}.`;
          twoDigit[Number(subtract) * 2 + Number(crosses)].push(
            q(
              "hundred-two-digit",
              `${equation} = ?`,
              String(result),
              explanation,
            ),
          );
        } else if (crosses) {
          const toBoundary = subtract ? left % 10 : 10 - (left % 10);
          const boundary = left + direction * toBoundary;
          const explanation =
            toBoundary > 0 && toBoundary < right
              ? `Nejdřív k celé desítce: ${left} ${sign} ${toBoundary} = ${boundary}. Potom ${boundary} ${sign} ${right - toBoundary} = ${result}.`
              : `${equation} = ${result}. ${subtract ? "Odčítáme od celé desítky." : "Součet je celá desítka."}`;
          crossing[Number(subtract)].push(
            q(
              "hundred-crossing",
              `${equation} = ?`,
              String(result),
              explanation,
            ),
          );
        } else {
          noCrossing[Number(subtract)].push(
            q(
              "hundred-no-crossing",
              `${equation} = ?`,
              String(result),
              `Počítáme jen s jednotkami: ${left % 10} ${sign} ${right} = ${units}. Desítky se nemění. Výsledek je ${result}.`,
            ),
          );
        }
      }
    }
  }
  return new Map([
    ["hundred-no-crossing", noCrossing],
    ["hundred-crossing", crossing],
    ["hundred-two-digit", twoDigit],
  ]);
}

function lengthQuestions(): Question[][] {
  const units = ["mm", "cm", "dm"];
  return units.flatMap((from, fromIndex) =>
    units.flatMap((to, toIndex) => {
      if (from === to) return [];
      const toSmaller = fromIndex > toIndex;
      const factor = 10 ** Math.abs(fromIndex - toIndex);
      const rule = `1 ${toSmaller ? from : to} = ${factor} ${toSmaller ? to : from}`;
      return [
        Array.from({ length: 9 }, (_, index) => {
          const largerUnitValue = index + 1;
          const given = toSmaller ? largerUnitValue : largerUnitValue * factor;
          const answer = toSmaller ? largerUnitValue * factor : largerUnitValue;
          return q(
            "length-conversion",
            `${given} ${from} = ? ${to}`,
            String(answer),
            `${rule}. Proto ${given} ${toSmaller ? "×" : ":"} ${factor} = ${answer} ${to}.`,
          );
        }),
      ];
    }),
  );
}

const generatedMath = hundredQuestions();
for (const topic of productTopics) generatedMath.set(topic.id, productQuestionGroups(topic, defaultProductSelection(topic.band)));
const extendedSentenceGroups = [...sentenceGroups, ["Přací", wishSentences] as const];
generatedMath.set("sentences-with-wishes", extendedSentenceGroups.map(([type, sentences]) =>
  sentences.map((text) => q("sentences-with-wishes", "Jaký je to druh věty?", type,
    type === "Přací" ? "Touto větou vyjadřujeme přání." : `Jde o větu druhu: ${type.toLowerCase()}.`,
    { kind: "choice", text, choices: extendedSentenceGroups.map(([label]) => label) })),
));
generatedMath.set("length-conversion", lengthQuestions());
generatedMath.set("twenty-crossing", [false, true].map((subtract) =>
  Array.from({ length: 8 }, (_, index) => index + 2).flatMap((a) =>
    Array.from({ length: a - 1 }, (_, index) => 11 - a + index).map((b) => {
      const sum = a + b;
      const equation = subtract ? `${sum} − ${b} = ${a}` : `${a} + ${b} = ${sum}`;
      return q("twenty-crossing", equation.replace(/\d+$/, "?"), String(subtract ? a : sum), equation);
    }),
  ),
));

export function generate(topic: string, variant?: number): Question {
  if (topic === "arithmetic-chain") return arithmeticChain();
  const groups = generatedMath.get(topic);
  if (groups) {
    if (variant === undefined) return pick(pick(groups));
    const candidates = groups.flat();
    return candidates[variant % candidates.length];
  }
  const choose = <T>(bank: readonly T[]): T =>
    variant === undefined ? pick(bank) : bank[variant % bank.length];
  if (topic === "word-search") {
    const wordSearch = makeWordSearch(shuffle);
    const words = wordSearch.words.map(({ text }) => text).join(", ");
    return q(topic, "Najdi šest skrytých slov.", words, `Skrytá slova: ${words}.`, {
      kind: "word-search", wordSearch, contentKey: `${topic}:${wordSearch.letters.join("")}`,
    });
  }
  if (topic === "sentence-story") {
    const story: readonly string[] = choose(sentenceStories);
    const shuffled = shuffle(story);
    if (shuffled.every((text, index) => text === story[index])) {
      shuffled.push(shuffled.shift()!);
    }
    const answer = shuffled.map((text) => story.indexOf(text) + 1).join(", ");
    return q(topic, "Přiřaď větám čísla od 1 do 5.", answer,
      story.map((text, index) => `${index + 1}. ${text}`).join(" "), {
        kind: "sentence-numbers", tokens: shuffled,
        contentKey: `${topic}:${story[0]}`,
      });
  }
  if (topic === "rebuses" || topic === "rebuses-input") {
    const [left, operator, right, word] = choose(rebuses);
    const expression = `${left} ${operator} ${right}`;
    const distractors = shuffle(rebuses.filter((entry) => entry[3] !== word))
      .sort((a, b) => {
        const distance = (candidate: string) =>
          Math.abs(candidate.length - word.length) + (candidate[0] === word[0] ? 0 : 3);
        return distance(a[3]) - distance(b[3]);
      }).slice(0, 3).map((entry) => entry[3]);
    return q(topic, "Vylušti slovní rébus.", word, `${expression} = ${word}.`, {
      text: expression, contentKey: `${topic}:${expression}`,
      ...(topic === "rebuses" && { kind: "choice", choices: shuffle([word, ...distractors]) }),
    });
  }
  if (topic === "synonyms" || topic === "synonyms-odd") {
    const group = choose(synonymGroups);
    const [word, equivalent] = group;
    const index = synonymGroups.indexOf(group);
    const verb = index >= synonymGroups.findIndex(([first]) => first === "mluvit")
      && index < synonymGroups.findIndex(([first]) => first === "divný");
    const adjective = index >= synonymGroups.findIndex(([first]) => first === "odvážný")
      && (!verb && index < synonymGroups.findIndex(([first]) => first === "hned"));
    const adverb = index >= synonymGroups.findIndex(([first]) => first === "hned")
      && index < synonymGroups.findIndex(([first]) => first === "kamarád");
    const unrelated = verb ? ["skákat", "měřit", "péct", "montovat"]
      : adjective ? ["pruhovaný", "dřevěný", "kulatý", "modrý"]
      : adverb ? ["vpravo", "dole", "uvnitř", "napříč"]
      : ["mrkev", "kladivo", "motýl", "lavice"];
    if (topic === "synonyms") return q(topic, `Které slovo má podobný význam jako „${word}“?`,
      equivalent, `„${word}“ a „${equivalent}“ mají stejný nebo podobný význam.`, {
        kind: "choice", choices: shuffle([equivalent, ...shuffle(unrelated).slice(0, 3)]),
      });
    const odd = word === "odvážný" ? "pečlivý" : pick(unrelated);
    return q(topic, "Které slovo k ostatním významem nepatří?", odd,
      `Slova ${group.join(", ")} mají podobný význam. „${odd}“ mezi ně nepatří.`, {
        contentKey: `${topic}:${word}`,
        kind: "choice", choices: shuffle([...group, odd]),
      });
  }
  const a = random(0, 20),
    b = random(0, 20 - a);
  if (topic === "arithmetic" || topic === "tens") {
    const scale = topic === "tens" ? 10 : 1,
      max = topic === "tens" ? 10 : 20,
      x = random(0, max),
      y = random(0, max - x),
      subtract = Math.random() < 0.5;
    return q(
      topic,
      subtract
        ? `${(x + y) * scale} − ${y * scale} = ?`
        : `${x * scale} + ${y * scale} = ?`,
      String((subtract ? x : x + y) * scale),
      subtract
        ? `Od ${(x + y) * scale} odečteme ${y * scale}. Zbude ${x * scale}.`
        : `K ${x * scale} přidáme ${y * scale}. Dohromady je to ${(x + y) * scale}.`,
    );
  }
  if (topic === "decompose") {
    const n = random(10, 99),
      t = Math.floor(n / 10) * 10,
      u = n % 10;
    return q(
      topic,
      `Rozlož číslo ${n} na desítky a jednotky.`,
      `${t} + ${u}`,
      `${n} tvoří ${t / 10} desítek a ${u} jednotek.`,
      {
        kind: "choice",
        choices: shuffle([
          `${t} + ${u}`,
          `${u} + ${t / 10}`,
          `${t} + ${u + 1}`,
        ]),
      },
    );
  }
  if (topic === "missing") {
    const scale = Math.random() < 0.5 ? 1 : 10,
      x = scale === 1 ? a : random(0, 10),
      y = scale === 1 ? b : random(0, 10 - x);
    const mode = random(0, 2);
    return q(
      topic,
      mode === 0
        ? `${x * scale} + □ = ${(x + y) * scale}`
        : mode === 1
          ? `□ − ${y * scale} = ${x * scale}`
          : `${(x + y) * scale} − □ = ${x * scale}`,
      String((mode === 0 || mode === 2 ? y : x + y) * scale),
      `Celý příklad je ${mode === 0 ? `${x * scale} + ${y * scale} = ${(x + y) * scale}` : `${(x + y) * scale} − ${y * scale} = ${x * scale}`}.`,
    );
  }
  if (topic === "sequence") {
    const step = pick([1, 2, 5, 10]),
      start = random(0, 100 - 5 * step),
      values = Array.from({ length: 6 }, (_, i) => start + i * step),
      hole = random(1, 4);
    return q(
      topic,
      values.map((v, i) => (i === hole ? "□" : v)).join(" → "),
      String(values[hole]),
      `Pokaždé přičteme ${step}. Celá řada: ${values.join(", ")}.`,
    );
  }
  if (topic === "story-two-step" || topic === "story-two-step-input") {
    const [id, operation, template] = choose(twoStepStories);
    const first = random(5, Math.random() < 0.5 ? 9 : 40);
    const second = random(5, first <= 9 ? 9 : 40);
    const subtotal = first + second;
    const add = operation === "add";
    const remaining = operation === "remaining";
    const third = remaining ? subtotal + random(5, 100 - subtotal)
      : random(5, add ? Math.min(20, 100 - subtotal) : subtotal - 1);
    const result = remaining ? third - subtotal : subtotal + (add ? third : -third);
    const firstStep = `${first} + ${second} = ${subtotal}`;
    const secondStep = remaining ? `${third} − ${subtotal} = ${result}`
      : `${subtotal} ${add ? "+" : "−"} ${third} = ${result}`;
    const solution = `${firstStep}; ${secondStep}`;
    const input = topic === "story-two-step-input";
    return q(topic, "Vyřeš příběh ve dvou krocích.", input ? String(result) : solution,
      `Nejdřív: ${firstStep}. Potom: ${secondStep}.`, {
        contentKey: `${topic}:${id}`,
        text: template.replace("{a}", String(first)).replace("{b}", String(second)).replace("{c}", String(third)),
        ...(!input && { kind: "choice", choices: shuffle([
          solution,
          `${firstStep}; ${secondStep.replace(/\d+$/, String(result + 1))}`,
          `${firstStep}; ${secondStep.replace(/\d+$/, String(result - 1))}`,
        ]) }),
      });
  }
  if (topic === "story" || topic === "story-input") {
    const template = choose(storyTemplates);
    const scale = Math.random() < 0.3 ? 10 : 1;
    const x = scale === 1 ? random(3, 12) : random(1, 5);
    const y = scale === 1 ? random(1, 20 - x) : random(1, 10 - x);
    const add = template.operation === "add";
    const first = (add ? x : x + y) * scale,
      second = y * scale,
      result = (add ? x + y : x) * scale;
    const equation = `${first} ${add ? "+" : "−"} ${second} = ${result}`;
    return q(
      topic,
      "Vyřeš příběh.",
      topic === "story" ? equation : String(result),
      `${equation}. Výsledek: ${result}.`,
      {
        contentKey: `${topic}:${template.id}`,
        text: storyText(template, first, second),
        ...(topic === "story" && { kind: "choice", choices: shuffle([
          equation,
          `${first} ${add ? "−" : "+"} ${second} = ${add ? first - second : first + second}`,
          `${first} + 0 = ${first}`,
        ]) }),
      },
    );
  }
  if (topic === "alphabet") {
    const words = shuffle(categories.flatMap((c) => c[1])).slice(0, 5);
    const sorted = [...words].sort((a, b) => a.localeCompare(b, "cs"));
    return q(
      topic,
      "Seřaď slova podle abecedy.",
      sorted.join(" "),
      `Podle české abecedy: ${sorted.join(", ")}.`,
      { kind: "order", tokens: shuffle(words) },
    );
  }
  if (topic === "syllables") {
    const word = choose(syllables);
    return q(
      topic,
      "Klikni mezi písmena a rozděl slovo na slabiky.",
      word,
      `Slabiky: ${word.split("|").join(" – ")}. Zkus si slovo pomalu vytleskat.`,
      { kind: "syllables", text: word.replaceAll("|", "") },
    );
  }
  if (topic === "sentences") {
    const [type, text] = choose(
      sentenceGroups.flatMap(([type, bank]) =>
        bank.map((text) => [type, text] as const),
      ),
    );
    return q(
      topic,
      "Jaký je to druh věty?",
      type,
      type === "Tázací"
        ? "Touto větou se ptáme."
        : type === "Rozkazovací"
          ? "Touto větou dáváme pokyn nebo vyjadřujeme žádost."
          : "Touto větou něco oznamujeme.",
      { kind: "choice", text, choices: sentenceGroups.map((x) => x[0]) },
    );
  }
  if (topic === "opposites") {
    const [word, answer] = choose(opposites);
    return q(
      topic,
      `Co je opak slova „${word}“?`,
      answer,
      `Slova „${word}“ a „${answer}“ mají opačný význam.`,
      {
        kind: "choice",
        choices: shuffle([
          answer,
          ...shuffle(
            [...new Set(opposites.map((x) => x[1]))].filter(
              (x) => x !== answer,
            ),
          ).slice(0, 3),
        ]),
      },
    );
  }
  if (topic === "categories") {
    const [category, words] = pick(categories);
    if (Math.random() < 0.5)
      return q(
        topic,
        "Jaké slovo je nadřazené?",
        category,
        `${words.slice(0, 3).join(", ")} patří do skupiny „${category}“.`,
        {
          text: shuffle(words).slice(0, 3).join(" · "),
          kind: "choice",
          choices: shuffle([
            category,
            ...shuffle(
              categories.map((x) => x[0]).filter((x) => x !== category),
            ).slice(0, 3),
          ]),
        },
      );
    const answer = pick(words);
    return q(
      topic,
      `Co patří do skupiny „${category}“?`,
      answer,
      `„${answer}“ patří do skupiny „${category}“.`,
      {
        kind: "choice",
        choices: shuffle([
          answer,
          ...shuffle(
            categories.filter((x) => x[0] !== category).map((x) => pick(x[1])),
          ).slice(0, 3),
        ]),
      },
    );
  }
  if (topic === "wordorder") {
    const index =
        variant === undefined
          ? random(0, wordSentences.length - 1)
          : variant % wordSentences.length,
      sentence = wordSentences[index],
      tokens = sentence
        .slice(0, -1)
        .split(" ")
        .map((w, i) =>
          i === 0 &&
          !["Eva", "Petr", "Klára", "Tomáš", "Ema", "Jana"].includes(w)
            ? w.toLocaleLowerCase("cs")
            : w,
        );
    return q(
      topic,
      "Poskládej větu. Velké písmeno a tečku doplníme.",
      sentence,
      `Jedna správná věta: ${sentence}`,
      {
        kind: "order",
        tokens: shuffle(tokens),
        answers: [sentence, alternateSentences[index]],
      },
    );
  }
  if (topic === "dityni" || topic === "detene") {
    const [answer, word] = choose(topic === "dityni" ? dityni : detene);
    const contexts: Record<string, string> = {
      kotě: "Malá kočka je kotě.",
      koně: "Ve stáji stojí koně.",
      tělo: "Hlava, ruce a nohy jsou části těla. Toto je moje tělo.",
      děj: "Pohádka má napínavý děj.",
      dlaně: "Na rukou máme dlaně.",
      vůně: "Z kuchyně se line příjemná vůně.",
      lodě: "Po řece plují lodě.",
      nit: "Jehla a nit patří k šití.",
      tygr: "Pruhovaná šelma je tygr.",
      sady: "Rostou tam ovocné stromy. Jsou to sady.",
      sudy: "Velké nádoby na vodu jsou sudy.",
    };
    const blank = word.replace(answer, "___");
    return q(
      topic,
      "Doplň slabiku do slova.",
      answer,
      `Správně píšeme „${word}“.`,
      {
        text: contexts[word] ? contexts[word].replace(word, blank) : blank,
        kind: "choice",
        choices:
          topic === "dityni"
            ? ["di", "dy", "ti", "ty", "ni", "ny"]
            : ["dě", "tě", "ně"],
      },
    );
  }
  const sentence = choose(capitalSentences);
  return q(
    "capitals",
    "Kliknutím na slova oprav velká písmena.",
    sentence,
    `Správně: ${sentence} Velké písmeno patří na začátek věty a k vlastním jménům.`,
    { kind: "case", tokens: sentence.toLocaleLowerCase("cs").split(" ") },
  );
}
export const bankSizes: Record<string, number> = {
  syllables: syllables.length,
  opposites: opposites.length,
  sentences: sentenceGroups.reduce((n, [, bank]) => n + bank.length, 0),
  "sentences-with-wishes": extendedSentenceGroups.reduce((n, [, bank]) => n + bank.length, 0),
  "sentence-story": sentenceStories.length,
  rebuses: rebuses.length,
  "rebuses-input": rebuses.length,
  synonyms: synonymGroups.length,
  "synonyms-odd": synonymGroups.length,
  wordorder: wordSentences.length,
  capitals: capitalSentences.length,
  dityni: dityni.length,
  detene: detene.length,
  story: storyTemplates.length,
  "story-input": storyTemplates.length,
  "story-two-step": twoStepStories.length,
  "story-two-step-input": twoStepStories.length,
};

export function makeSession(
  topicIds: string[],
  count: number,
  recent: string[] = [],
  productSelections: Record<string, ProductSelection> = {},
): Question[] {
  const output: Question[] = [],
    used = new Set<string>();
  const mathCandidates = new Map<string, Question[]>();
  const recentPositions = new Map<string, number>();
  recent.forEach((key, index) => {
    if (!recentPositions.has(key)) recentPositions.set(key, index);
  });
  for (let i = 0; i < count; i++) {
    const topic = topicIds[i % topicIds.length];
    const groups = generatedMath.get(topic);
    const product = productTopic(topic);
    if (groups && !mathCandidates.has(topic)) {
      let shuffled: Question[][];
      if (product) {
        const settings = productSelections[topic] ?? defaultProductSelection(product.band);
        const banks = productQuestionGroups(product, settings).map(bank => shuffle(bank).sort(
          (a, b) => (recentPositions.get(signature(b)) ?? Infinity) - (recentPositions.get(signature(a)) ?? Infinity),
        ));
        if (settings.format === "mixed") {
          // One question per selected factor before returning to the same factor.
          shuffled = shuffle(settings.factors.map((_, index) => {
            const result = banks[index * 2];
            const missing = banks[index * 2 + 1];
            const first = index % 2 ? missing : result;
            const second = index % 2 ? result : missing;
            return first.flatMap((question, item) => [question, second[item]]);
          }));
        } else shuffled = shuffle(banks);
      } else shuffled = shuffle(groups).map(shuffle);
      // One candidate from each group per round gives a mix of operations or conversion directions.
      mathCandidates.set(
        topic,
        Array.from(
          { length: Math.max(...shuffled.map((group) => group.length)) },
          (_, index) =>
            shuffled.flatMap((group) => (group[index] ? [group[index]] : [])),
        ).flat(),
      );
    }
    if (groups || bankSizes[topic]) {
      const candidates =
        mathCandidates.get(topic) ??
        shuffle(
          Array.from({ length: bankSizes[topic] }, (_, index) =>
            generate(topic, index),
          ),
        );
      let item = candidates.find((candidate) => {
        const key = signature(candidate);
        return !used.has(key) && (product || !recentPositions.has(key));
      });
      if (!item) {
        let oldest = -1;
        for (const candidate of candidates) {
          const key = signature(candidate);
          const position = recentPositions.get(key) ?? -1;
          if (!used.has(key) && position > oldest) {
            oldest = position;
            item = candidate;
          }
        }
      }
      if (!item)
        throw new Error("Počet úloh přesahuje zásobu různých zadání v tématu.");
      used.add(signature(item));
      output.push({ ...item, id: `${Date.now()}-${i}` });
      continue;
    }
    let item: Question;
    let fingerprint = "";
    let attempt = 0;
    do {
      item = generate(topic);
      fingerprint = signature(item);
      attempt++;
    } while (
      (used.has(fingerprint) ||
        (attempt < 60 && recent.includes(fingerprint))) &&
      attempt < 200
    );
    used.add(fingerprint);
    output.push({ ...item, id: `${Date.now()}-${i}` });
  }
  return output;
}
export const signature = (q: Question) =>
  q.contentKey ??
  `${q.topic}:${q.prompt}:${q.text || ""}:${q.answers.join("/")}`;
export const subjectTopics = (
  subject: Subject,
  grade: import("./grades").Grade = 2,
) =>
  topics
    .filter((t) => t.subject === subject && t.grade === grade)
    .map((t) => t.id);

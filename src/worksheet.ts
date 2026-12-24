import { subjects, topics, type Question, type Subject } from "./content";
import { makeSession, signature } from "./engine";
import { DEFAULT_GRADE, type Grade } from "./grades";
import { randomId } from "./random-id";
import { defaultProductSelection, productCapacity, productFactors, productFormats, productTopic, type ProductSelection } from "./multiplication";

export type TopicSelection = { topic: string; count: number; product?: ProductSelection };
export type Worksheet = {
  grade?: Grade;
  id: string;
  subject: Subject;
  createdAt: string;
  sections: { topic: string; questions: Question[]; product?: ProductSelection }[];
};
export const worksheetSelections = (w: Worksheet): TopicSelection[] =>
  w.sections.map(({ topic, questions, product }) => ({ topic, count: questions.length, product }));
export const subjectName = (subject: Subject) => subjects[subject].title;
export function worksheetTopicLimit(topic: string, selection?: ProductSelection) {
  const definition = productTopic(topic);
  return definition ? Math.min(20, productCapacity(definition.band, selection ?? defaultProductSelection(definition.band))) : 20;
}

export function validateSelection(
  subject: Subject,
  selections: TopicSelection[],
  grade: Grade = DEFAULT_GRADE,
): string | null {
  if (!selections.length) return "Vyber alespoň jedno téma.";
  if (new Set(selections.map((s) => s.topic)).size !== selections.length)
    return "Každé téma vyber pouze jednou.";
  if (
    selections.some(
      (s) =>
        !topics.some(
          (t) => t.id === s.topic && t.subject === subject && t.grade === grade,
        ),
    )
  )
    return "Téma nepatří do vybraného předmětu a ročníku.";
  if (
    selections.some(
      (s) => !Number.isInteger(s.count) || s.count < 1 || s.count > 20,
    )
  )
    return "U každého tématu zvol 1 až 20 příkladů.";
  if (selections.reduce((n, s) => n + s.count, 0) > 120)
    return "Jedna písemka může obsahovat nejvýše 120 příkladů.";
  for (const { topic, count, product } of selections) {
    const definition = productTopic(topic);
    if (product && (!definition || !Object.hasOwn(productFormats, product.format) ||
        !product.factors.length || new Set(product.factors).size !== product.factors.length ||
        product.factors.some(factor => !productFactors(definition.band).includes(factor))))
      return "Pro násobení a dělení vyber alespoň jedno číslo a typ zadání.";
    if (!definition) continue;
    const capacity = worksheetTopicLimit(topic, product);
    if (count > capacity)
      return `Pro okruh „${definition.title}“ je v tomto výběru nejvýše ${capacity} různých příkladů.`;
  }
  return null;
}
export function createWorksheet(
  subject: Subject,
  selections: TopicSelection[],
  recent: string[] = [],
  grade: Grade = DEFAULT_GRADE,
): Worksheet {
  const error = validateSelection(subject, selections, grade);
  if (error) throw new Error(error);
  const storyPairs: Record<string, string> = {
    story: "story-input", "story-input": "story",
    "story-two-step": "story-two-step-input", "story-two-step-input": "story-two-step",
  };
  const selectedStories: string[] = [];
  const generated = selections.map(({ topic, count, product }) => {
    const questions = makeSession([topic], count, [...selectedStories, ...recent], product ? { [topic]: product } : {});
    const relatedTopic = storyPairs[topic];
    if (relatedTopic) {
      selectedStories.push(...questions.map((question) =>
        signature(question).replace(`${topic}:`, `${relatedTopic}:`),
      ));
    }
    return { topic, questions, ...(product && { product: { ...product, factors: [...product.factors] } }) };
  });
  const id = randomId().slice(0, 8).toUpperCase();
  return {
    id,
    grade,
    subject,
    createdAt: new Date().toISOString(),
    sections: generated.map((s) => ({
      ...s,
      questions: s.questions.map((q, i) => ({
        ...q,
        id: `${id}-${s.topic}-${i}`,
      })),
    })),
  };
}
export const worksheetQuestions = (w: Worksheet) =>
  w.sections.flatMap((s) => s.questions);
export const worksheetSignatures = (w: Worksheet) =>
  worksheetQuestions(w).map(signature);

export type PaperItem = {
  lines: string[];
  answer: string;
  writingLines: number;
  grid?: string[][];
};
export type PaperSection = {
  style?: import("./content").Topic["paper"];
  title: string;
  instruction: string;
  items: PaperItem[];
  columns: 1 | 2;
};
const instructions: Record<string, string> = {
  arithmetic: "Vypočítej příklady.",
  tens: "Sčítej a odčítej celé desítky do 100.",
  "arithmetic-chain":
    "Počítej zleva doprava. Na řádek pod příkladem si můžeš napsat mezivýsledky.",
  "hundred-no-crossing":
    "Přičti nebo odečti jednotky bez přechodu přes desítku.",
  "hundred-crossing": "Přičti nebo odečti jednotky s přechodem přes desítku.",
  "twenty-crossing": "Sečti nebo odečti. Při počítání překroč desítku.",
  "hundred-two-digit":
    "Sečti nebo odečti dvě dvojciferná čísla. Na řádek si můžeš napsat mezivýpočet.",
  "length-conversion":
    "Převeď délku na uvedenou jednotku. Do mezery doplň jen číslo.",
  decompose: "Rozlož čísla na desítky a jednotky. Vzor: 47 = 40 + 7.",
  missing: "Doplň chybějící číslo do rámečku.",
  sequence: "Doplň chybějící číslo v každé řadě.",
  story: "Zakroužkuj správný výpočet a napiš krátkou odpověď.",
  "story-input": "Napiš výpočet, výsledek a krátkou odpověď.",
  "story-two-step": "Zakroužkuj správnou dvojici výpočtů a napiš krátkou odpověď.",
  "story-two-step-input": "Napiš oba kroky výpočtu a krátkou odpověď.",
  alphabet: "Seřaď slova podle české abecedy.",
  syllables: "Rozděl slova svislými čarami na slabiky. Vzor: ko|lo.",
  sentences: "Napiš O = oznamovací, T = tázací, R = rozkazovací.",
  "sentences-with-wishes": "Napiš O = oznamovací, T = tázací, R = rozkazovací, P = přací.",
  rebuses: "Zakroužkuj slovo, které vznikne přidáním nebo odebráním uvedené části.",
  "rebuses-input": "Přidej nebo odeber uvedenou část. Výsledek napiš s háčky a čárkami.",
  "sentence-story": "Ke každé větě dopiš její pořadí od 1 do 5.",
  synonyms: "Zakroužkuj slovo se stejným nebo podobným významem.",
  "synonyms-odd": "Zakroužkuj slovo, které významem nepatří k ostatním.",
  "word-search": "Najdi šest slov vodorovně, svisle nebo šikmo. Označ je a zapiš pod tabulku.",
  opposites: "Doplň slovo opačného významu.",
  categories: "Doplň nadřazené slovo, nebo jedno slovo z uvedené skupiny.",
  wordorder: "Ze slov sestav větu. Doplň velké písmeno a tečku.",
  dityni: "Doplň di, dy, ti, ty, ni nebo ny.",
  detene: "Doplň dě, tě nebo ně.",
  capitals: "Přepiš větu a oprav velká písmena.",
};
export function paperSections(w: Worksheet): PaperSection[] {
  return w.sections.map((s) => ({
    title: topics.find((t) => t.id === s.topic)!.title,
    style: topics.find((t) => t.id === s.topic)!.paper,
    instruction: productTopic(s.topic) ? "Do mezery dopiš chybějící číslo." : instructions[s.topic] || "Vyřeš následující úlohy.",
    columns:
      topics.find((t) => t.id === s.topic)!.paper?.columns ??
      (["arithmetic", "tens", "decompose", "missing", "opposites"].includes(
        s.topic,
      )
        ? 2
        : 1),
    items: s.questions.map((q) => {
      const base = { answer: q.answers.join(" / "), writingLines: 0 };
      if (q.wordSearch) {
        const { size, letters, theme, words } = q.wordSearch;
        const coordinates = (cell: number) => `ř. ${Math.floor(cell / size) + 1}, sl. ${cell % size + 1}`;
        return { ...base, lines: [`Téma: ${theme}`], writingLines: 2,
          grid: Array.from({ length: size }, (_, row) => letters.slice(row * size, (row + 1) * size)),
          answer: words.map(({ text, cells }) => `${text} (${coordinates(cells[0])} → ${coordinates(cells.at(-1)!)})`).join("; "),
        };
      }
      if (q.kind === "sentence-numbers")
        return { ...base, lines: q.tokens!.map((sentence) => `____  ${sentence}`) };
      if (q.topic === "rebuses-input")
        return { ...base, lines: [`${q.text} = ________________`] };
      if (["synonyms", "synonyms-odd", "rebuses"].includes(q.topic))
        return { ...base, lines: [
          ...(q.topic === "synonyms-odd" ? [] : [q.text || q.prompt]),
          q.choices!.map((choice, index) => `${String.fromCharCode(65 + index)}) ${choice}`).join("    "),
        ] };
      if (q.kind === "input" && q.prompt.includes("?"))
        return {
          ...base,
          lines: [q.prompt.replace("?", "________")],
          writingLines: Number(
            q.topic === "arithmetic-chain" || q.topic === "hundred-two-digit" || productTopic(q.topic)?.band === "split",
          ),
          answer:
            q.topic === "length-conversion" || productTopic(q.topic)
              ? q.prompt.replace("?", base.answer)
              : base.answer,
        };
      if (q.topic === "decompose") {
        const n = q.prompt.match(/\d+/)![0];
        return { ...base, lines: [`${n} = ______ + ______`] };
      }
      if (q.topic === "missing") return { ...base, lines: [q.prompt] };
      if (q.topic === "sequence")
        return { ...base, lines: [q.prompt.replace("□", "______")] };
      if (q.topic === "story" || q.topic.startsWith("story-")) {
        return {
          ...base,
          lines: [q.text!, ...(q.choices ?? []).map((choice, index) =>
            `${String.fromCharCode(65 + index)}) ${choice}`)],
          writingLines: q.topic.startsWith("story-two-step") ? 4 : 3,
          answer: q.explanation,
        };
      }
      if (q.topic === "alphabet")
        return { ...base, lines: [q.tokens!.join(", ")], writingLines: 1 };
      if (q.topic === "syllables") return { ...base, lines: [q.text!] };
      if (q.topic === "sentences" || q.topic === "sentences-with-wishes")
        return {
          ...base,
          lines: [`______    ${q.text}`],
          answer: (
            { Oznamovací: "O", Tázací: "T", Rozkazovací: "R", Přací: "P" } as Record<
              string,
              string
            >
          )[q.answers[0]],
        };
      if (q.topic === "opposites")
        return {
          ...base,
          lines: [`${q.prompt.match(/„(.+)“/)![1]} → __________`],
        };
      if (q.topic === "categories")
        return {
          ...base,
          lines: [
            q.text ? `${q.text} → __________` : `${q.prompt}  __________`,
          ],
        };
      if (q.topic === "wordorder")
        return { ...base, lines: [q.tokens!.join(" / ")], writingLines: 1 };
      if (q.topic === "capitals")
        return { ...base, lines: [q.tokens!.join(" ")], writingLines: 1 };
      return { ...base, lines: [q.text || q.prompt] };
    }),
  }));
}

export type PaperRow = {
  cells: string[];
  grid?: boolean;
  size: number;
  bold?: boolean;
  height: number;
  rule?: boolean;
};
export const paperGridCellWidth = 28;
export type PaperPage = { rows: PaperRow[]; bodyTop: number };
export type Measure = (text: string, size: number, bold?: boolean) => number;
export const PAPER = {
  width: 595.28,
  height: 841.89,
  margin: 54,
  bodyTop: 145,
  continuationTop: 54,
  bodyBottom: 770,
};
function wrap(
  text: string,
  width: number,
  size: number,
  measure: Measure,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
export function layoutPaper(
  w: Worksheet,
  solutions: boolean,
  measure: Measure,
): PaperPage[] {
  const pages: PaperPage[] = [{ rows: [], bodyTop: PAPER.bodyTop }];
  let used = 0;
  const room = () => PAPER.bodyBottom - pages.at(-1)!.bodyTop;
  const width = PAPER.width - 2 * PAPER.margin;
  const put = (rows: PaperRow[]) => {
    const height = rows.reduce((n, r) => n + r.height, 0);
    if (used + height > room()) {
      pages.push({ rows: [], bodyTop: PAPER.continuationTop });
      used = 0;
    }
    pages.at(-1)!.rows.push(...rows);
    used += height;
  };
  paperSections(w).forEach((s, sectionIndex) => {
    const fontSize = solutions ? 14 : (s.style?.fontSize ?? 14);
    const lineHeight = solutions ? 24 : (s.style?.lineHeight ?? 24);
    const writingHeight = s.style?.writingLineHeight ?? 27;
    const itemSpacing = solutions ? 5 : (s.style?.itemSpacing ?? 5);
    const heading: PaperRow[] = [
      {
        cells: [`${sectionIndex + 1}. ${s.title}`],
        size: 16,
        bold: true,
        height: 26,
      },
      ...wrap(s.instruction, width, 11, measure).map((text) => ({
        cells: [text],
        size: 11,
        height: 17,
      })),
      { cells: [], size: 1, height: 5 },
    ];
    const groups: PaperRow[][] = [];
    for (let i = 0; i < s.items.length; i += s.columns) {
      const batch = s.items.slice(i, i + s.columns),
        colWidth = s.columns === 2 ? (width - 26) / 2 : width;
      const wrapped = batch.map((item, j) => {
        const lines = solutions ? [item.answer] : item.lines;
        return lines.flatMap((line, index) => wrap(
          index === 0 ? `${i + j + 1}) ${line}` : line,
          colWidth, fontSize, measure,
        ));
      });
      const rows: PaperRow[] = Array.from(
        { length: Math.max(...wrapped.map((x) => x.length)) },
        (_, line) => ({
          cells: wrapped.map((x) => x[line] || ""),
          size: fontSize,
          height: lineHeight,
        }),
      );
      if (!solutions) {
        for (const cells of batch[0].grid ?? [])
          rows.push({ cells, grid: true, size: 14, height: 22 });
        const writing = Math.max(...batch.map((x) => x.writingLines));
        for (let line = 0; line < writing; line++)
          rows.push({
            cells: s.columns === 2 ? ["", ""] : [""],
            size: 13,
            height: writingHeight,
            rule: true,
          });
      }
      rows.push({ cells: [], size: 1, height: itemSpacing });
      if (
        !solutions &&
        sectionIndex === w.sections.length - 1 &&
        i + s.columns >= s.items.length
      )
        rows.push({
          cells: ["Zkontroluj si všechny odpovědi."],
          size: 11,
          height: 24,
        });
      groups.push(rows);
    }
    put([...heading, ...(groups.shift() || [])]);
    for (const group of groups) {
      if (used + group.reduce((n, r) => n + r.height, 0) > room())
        put([
          {
            cells: [`${sectionIndex + 1}. ${s.title} (pokračování)`],
            size: 14,
            bold: true,
            height: 27,
          },
          ...group,
        ]);
      else put(group);
    }
    if (used + 8 <= room()) put([{ cells: [], size: 1, height: 8 }]);
  });
  return pages;
}

import { DEFAULT_GRADE, type Grade } from "./grades";
import type { WordSearch } from "./word-search";
import { operations, productCategories, productTopics } from "./multiplication";
export const subjects = {
  math: { title: "Matematika" },
  czech: { title: "Český jazyk" },
} as const;
export type Subject = keyof typeof subjects;
export type Kind = "input" | "choice" | "order" | "syllables" | "case" | "word-search" | "sentence-numbers";
export type Question = {
  contentKey?: string;
  id: string;
  topic: string;
  prompt: string;
  text?: string;
  kind: Kind;
  answers: string[];
  choices?: string[];
  tokens?: string[];
  wordSearch?: WordSearch;
  explanation: string;
};
export type Topic = {
  grade: Grade;
  paper?: {
    fontSize?: number;
    lineHeight?: number;
    writingLineHeight?: number;
    itemSpacing?: number;
    columns?: 1 | 2;
  };
  id: string;
  subject: Subject;
  title: string;
  description: string;
  icon: string;
};
export const topics: Topic[] = [
  ...productTopics.map(({ id, title, description }): Topic => ({
    id, title, description, grade: 2, subject: "math", icon: "×",
    paper: { columns: 2, fontSize: 16, lineHeight: 32, writingLineHeight: 24 },
  })),
  {
    id: "arithmetic",
    subject: "math",
    grade: 2,
    title: "Počítání do 20",
    description: "Sčítání a odčítání malých čísel.",
    icon: "＋",
  },
  {
    id: "tens",
    subject: "math",
    grade: 2,
    title: "Celé desítky",
    description: "Po desítkách až do stovky.",
    icon: "10",
  },
  {
    id: "decompose",
    subject: "math",
    grade: 2,
    title: "Rozklad čísel",
    description: "Rozlož číslo na dvě části.",
    icon: "▦",
  },
  {
    id: "missing",
    subject: "math",
    grade: 2,
    title: "Ztracené číslo",
    description: "Najdi číslo, které se schovalo.",
    icon: "?",
  },
  {
    id: "sequence",
    subject: "math",
    grade: 2,
    title: "Číselné řady",
    description: "Objev pravidlo a pokračuj.",
    icon: "→",
  },
  {
    id: "story",
    subject: "math",
    grade: 2,
    title: "Jeden krok · vyber výpočet",
    description: "Vyber správný příklad i s výsledkem.",
    icon: "✎",
  },
  ...[
    ["story-input", "Jeden krok · napiš výsledek", "Vyřeš příběh a napiš číslo."],
    ["story-two-step", "Dva kroky · vyber výpočet", "Vyber správný výpočet s mezivýsledkem."],
    ["story-two-step-input", "Dva kroky · napiš výsledek", "Najdi mezivýsledek a napiš konečné číslo."],
  ].map(([id, title, description]): Topic => ({ id, title, description, subject: "math", grade: 2, icon: "✎" })),
  {
    id: "arithmetic-chain",
    subject: "math",
    grade: 2,
    title: "Početní řetězce",
    description: "Sečti a odečti pět čísel zleva doprava.",
    icon: "＋−",
    paper: { fontSize: 16, lineHeight: 30, writingLineHeight: 27, columns: 1 },
  },
  {
    id: "hundred-no-crossing",
    subject: "math",
    grade: 2,
    title: "Do 100 bez přechodu přes desítku",
    description: "Přičti nebo odečti jednotky a zůstaň ve stejné desítce.",
    icon: "＋",
    paper: { fontSize: 16, lineHeight: 32, columns: 2 },
  },
  {
    id: "twenty-crossing",
    subject: "math",
    grade: 2,
    title: "Do 20 s přechodem přes desítku",
    description: "Při sčítání nebo odčítání překroč desítku.",
    icon: "↗",
    paper: { fontSize: 16, lineHeight: 32, columns: 2 },
  },
  {
    id: "hundred-crossing",
    subject: "math",
    grade: 2,
    title: "Do 100 s přechodem přes desítku",
    description: "Přičti nebo odečti jednotky a přejdi do sousední desítky.",
    icon: "↗",
    paper: { fontSize: 16, lineHeight: 32, columns: 2 },
  },
  {
    id: "hundred-two-digit",
    subject: "math",
    grade: 2,
    title: "Dvojciferná čísla do 100",
    description: "Sčítej a odčítej dvě dvojciferná čísla.",
    icon: "±",
    paper: { fontSize: 16, lineHeight: 30, writingLineHeight: 27, columns: 2 },
  },
  {
    id: "length-conversion",
    subject: "math",
    grade: 2,
    title: "Převody délky (mm, cm, dm)",
    description: "Převáděj milimetry, centimetry a decimetry.",
    icon: "↔",
    paper: { fontSize: 16, lineHeight: 32, columns: 2 },
  },
  {
    id: "alphabet",
    paper: {
      fontSize: 18,
      lineHeight: 32,
      writingLineHeight: 54,
      itemSpacing: 12,
      columns: 1,
    },
    subject: "czech",
    grade: 2,
    title: "Hrátky s abecedou",
    description: "Seřaď slova od A do Ž.",
    icon: "A",
  },
  {
    id: "syllables",
    paper: { fontSize: 22, lineHeight: 46, itemSpacing: 18, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Slova a slabiky",
    description: "Rozděl slova malým kliknutím.",
    icon: "••",
  },
  {
    id: "sentences",
    paper: { fontSize: 18, lineHeight: 38, itemSpacing: 12, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Úroveň 1 · Tři druhy vět",
    description: "Oznamujeme, ptáme se, přikazujeme.",
    icon: "?!",
  },
  ...[
    ["sentences-with-wishes", "Úroveň 2 · I přací věty", "Rozlišuj čtyři druhy vět.", "?!"],
    ["rebuses", "Úroveň 1 · Vyber slovo", "Přidej nebo odeber část slova.", "±"],
    ["rebuses-input", "Úroveň 2 · Napiš slovo", "Vylušti rébus a napiš slovo s háčky a čárkami.", "±"],
    ["sentence-story", "Seřaď věty v příběhu", "Přiděl pěti větám čísla od 1 do 5.", "↕"],
    ["synonyms", "Úroveň 1 · Najdi podobné slovo", "Vyber slovo se stejným nebo podobným významem.", "≈"],
    ["synonyms-odd", "Úroveň 2 · Co sem nepatří?", "Najdi slovo s jiným významem než mají ostatní.", "≈"],
    ["word-search", "Čtyřsměrka", "Najdi šest skrytých slov.", "▦"],
  ].map(([id, title, description, icon]): Topic => ({ id, title, description, icon, subject: "czech", grade: 2,
    paper: { columns: 1, fontSize: 16, lineHeight: 25 } })),
  {
    id: "opposites",
    paper: { fontSize: 18, lineHeight: 38, itemSpacing: 12, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Slovní protiklady",
    description: "Najdi slovo opačného významu.",
    icon: "↔",
  },
  {
    id: "categories",
    paper: { fontSize: 18, lineHeight: 38, itemSpacing: 12, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Co k sobě patří?",
    description: "Nadřazená a podřazená slova.",
    icon: "⌘",
  },
  {
    id: "wordorder",
    paper: {
      fontSize: 18,
      lineHeight: 32,
      writingLineHeight: 54,
      itemSpacing: 12,
      columns: 1,
    },
    subject: "czech",
    grade: 2,
    title: "Poskládej větu",
    description: "Ze slov sestav celý příběh.",
    icon: "≡",
  },
  {
    id: "dityni",
    paper: { fontSize: 20, lineHeight: 42, itemSpacing: 14, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Di, dy, ti, ty, ni, ny",
    description: "Vyber slabiku do slova.",
    icon: "i/y",
  },
  {
    id: "detene",
    paper: { fontSize: 20, lineHeight: 42, itemSpacing: 14, columns: 1 },
    subject: "czech",
    grade: 2,
    title: "Dě, tě, ně",
    description: "Doplň správné háčky.",
    icon: "ě",
  },
  {
    id: "capitals",
    paper: {
      fontSize: 18,
      lineHeight: 32,
      writingLineHeight: 54,
      itemSpacing: 12,
      columns: 1,
    },
    subject: "czech",
    grade: 2,
    title: "Velká písmena",
    description: "Jména lidí, zvířat a měst.",
    icon: "Aa",
  },
];
export {
  syllables,
  opposites,
  categories,
  sentenceGroups,
  dityni,
  detene,
  wordSentences,
  alternateSentences,
  capitalSentences,
} from "./banks/czech-grade2";

export const topicsForGrade = (
  grade: Grade = DEFAULT_GRADE,
  subject?: Subject,
) =>
  topics.filter(
    (t) => t.grade === grade && (!subject || t.subject === subject),
  );

export const topicGroups: { id: string; subject: Subject; title: string; icon: string; topics: string[] }[] = [
  { id: "addition-subtraction", subject: "math", title: "Sčítání a odčítání", icon: "±",
    topics: ["arithmetic", "twenty-crossing", "tens", "hundred-no-crossing", "hundred-crossing", "hundred-two-digit"] },
  ...productCategories.map(({ id, operation, icon }) => ({
    id, subject: "math" as const, title: operations[operation], icon,
    topics: productTopics.filter(topic => topic.operation === operation).map(topic => topic.id),
  })),
  { id: "word-problems", subject: "math", title: "Slovní úlohy", icon: "✎",
    topics: ["story", "story-input", "story-two-step", "story-two-step-input"] },
  { id: "sentence-types", subject: "czech", title: "Druhy vět", icon: "?!",
    topics: ["sentences", "sentences-with-wishes"] },
  { id: "word-rebuses", subject: "czech", title: "Slovní rébusy", icon: "±",
    topics: ["rebuses", "rebuses-input"] },
  { id: "similar-words", subject: "czech", title: "Slova stejného nebo podobného významu", icon: "≈",
    topics: ["synonyms", "synonyms-odd"] },
];

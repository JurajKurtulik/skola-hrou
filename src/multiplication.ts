import type { Question } from "./content";

export const operations = { multiply: "Násobení", divide: "Dělení" } as const;
export type ProductOperation = keyof typeof operations;
export const productCategories = [
  { id: "multiplication", operation: "multiply", icon: "×" },
  { id: "division", operation: "divide", icon: ":" },
] as const;
export const productBands = {
  small: "Malá násobilka",
  tens: "Celé desítky do 100",
  split: "Počítání rozkladem do 100",
} as const;
export type ProductBand = keyof typeof productBands;
export const productFormats = {
  result: "Dopiš výsledek",
  missing: "Doplň chybějící číslo",
  mixed: "Střídej oba typy",
} as const;
export type ProductFormat = keyof typeof productFormats;
export type ProductSelection = { factors: number[]; format: ProductFormat };

export const productTopics = (Object.keys(operations) as ProductOperation[]).flatMap(operation =>
  (Object.keys(productBands) as ProductBand[]).map(band => ({
    id: `${operation}-${band}`, operation, band,
    title: `${operations[operation]} · ${productBands[band]}`,
    description: band === "small" ? "Řady od 2 do 10."
      : band === "tens" ? "Procvič celé desítky."
      : "Rozděl si výpočet na dva jednodušší kroky.",
  })),
);
export const productTopic = (id: string) => productTopics.find(topic => topic.id === id);

function multipliers(factor: number, band: ProductBand) {
  const max = band === "small" ? 10 : Math.floor(100 / factor);
  return Array.from({ length: max }, (_, i) => i + 1).filter(value => {
    if (band === "tens") return value % 10 === 0;
    if (band === "split") return value > 10 && value % 10 !== 0;
    return true;
  });
}

export function productFactors(band: ProductBand) {
  return Array.from({ length: 9 }, (_, i) => i + 2).filter(factor => multipliers(factor, band).length);
}

export function productFactorLimit(factor: number, band: ProductBand) {
  return factor * (multipliers(factor, band).at(-1) ?? 0);
}

export function productCapacity(band: ProductBand, selection: ProductSelection) {
  return selection.factors.reduce((total, factor) => total + multipliers(factor, band).length, 0)
    * (selection.format === "mixed" ? 2 : 1);
}

export function defaultProductSelection(band: ProductBand): ProductSelection {
  return { factors: productFactors(band), format: "result" };
}

export function productQuestionGroups(topic: (typeof productTopics)[number], selection: ProductSelection): Question[][] {
  const { id, operation, band } = topic;
  const divide = operation === "divide";
  const formats = selection.format === "mixed" ? ["result", "missing"] : [selection.format];
  return selection.factors.flatMap(factor => formats.map(format => multipliers(factor, band).map(value => {
    const total = factor * value;
    const sign = divide ? ":" : "×";
    const left = divide ? total : factor;
    const right = divide ? factor : value;
    const result = divide ? value : total;
    // Keep the selected table visible in every missing-number exercise.
    const prompt = format === "result" ? `${left} ${sign} ${right} = ?`
      : divide ? `? : ${factor} = ${value}` : `${factor} × ? = ${total}`;
    const answer = format === "result" ? result : divide ? total : value;
    const equation = `${left} ${sign} ${right} = ${result}.`;
    let explanation = divide ? `${equation} Zkouška: ${factor} × ${value} = ${total}.` : equation;
    if (band === "tens") {
      const tens = value / 10;
      explanation = divide
        ? `${total / 10} desítek : ${factor} = ${tens} desítek. ${explanation}`
        : `${factor} × ${tens} desítek = ${total / 10} desítek. ${equation}`;
    }
    if (band === "split") {
      const tens = value - value % 10;
      const units = value % 10;
      explanation = divide
        ? `${total} rozděl na ${factor * tens} a ${factor * units}. ${factor * tens} : ${factor} = ${tens} a ${factor * units} : ${factor} = ${units}. ${tens} + ${units} = ${value}. ${explanation}`
        : `${value} rozděl na ${tens} a ${units}. ${factor} × ${tens} = ${factor * tens} a ${factor} × ${units} = ${factor * units}. ${factor * tens} + ${factor * units} = ${total}.`;
    }
    return { id: "", topic: id, kind: "input" as const, prompt, answers: [String(answer)], explanation };
  })));
}

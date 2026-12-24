import { useState } from "react";
import { Check, ListChecks } from "lucide-react";
import {
  defaultProductSelection, operations, productBands, productFactorLimit, productFactors, productFormats, productTopics,
  type ProductBand, type ProductFormat, type ProductOperation, type ProductSelection,
} from "./multiplication";

const bandIcons = { small: "×", tens: "10", split: "↗" };
const formatIcons = { result: "=", missing: "?", mixed: "↔" };
const bandExamples = {
  multiply: { small: 4, tens: 30, split: 13 },
  divide: { small: 4, tens: 30, split: 25 },
};

function exampleFor(operation: ProductOperation, band: ProductBand) {
  const value = bandExamples[operation][band];
  return operation === "multiply"
    ? { expression: `2 × ${value}`, missing: `2 × □ = ${2 * value}` }
    : { expression: `${2 * value} : 2`, missing: `□ : 2 = ${value}` };
}

function ProductCard({ title, icon, example, selected, onClick }: {
  title: string;
  icon: string;
  example?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="topic-card math product-card" aria-pressed={selected} onClick={onClick}>
      <span className="topic-icon" aria-hidden="true">{icon}</span>
      <span className="topic-info">
        <strong>{title}</strong>
        {example && <small>{example}</small>}
      </span>
      <span className="product-card-check" aria-hidden="true">{selected && <Check size={18} />}</span>
    </button>
  );
}

export function ProductOptions({ operation, band, selection, onChange }: {
  operation: ProductOperation;
  band: ProductBand;
  selection: ProductSelection;
  onChange: (selection: ProductSelection) => void;
}) {
  const available = productFactors(band);
  const allSelected = available.every(factor => selection.factors.includes(factor));
  const example = exampleFor(operation, band);
  const formatExamples = { result: `${example.expression} = □`, missing: example.missing, mixed: undefined };
  return (
    <div className="product-options">
      <fieldset>
        <legend>{band === "small" ? "Vyber násobilky" : "Vyber čísla"}</legend>
        <div className="product-factor-grid">
          {available.map(factor => {
            const selected = selection.factors.includes(factor);
            const sign = operation === "multiply" ? "×" : ":";
            const range = `do ${productFactorLimit(factor, band)}`;
            return (
              <button type="button" className="topic-card math product-card product-factor" key={factor}
                aria-label={`${operations[operation]} číslem ${factor}, ${range}`}
                aria-pressed={selected}
                onClick={() => onChange({
                  ...selection,
                  factors: selected ? selection.factors.filter(value => value !== factor) : [...selection.factors, factor],
                })}>
                <span className="topic-icon" aria-hidden="true">{sign} {factor}</span>
                <span className="product-factor-range">{range}</span>
                <span className="product-card-check" aria-hidden="true">{selected && <Check size={16} />}</span>
              </button>
            );
          })}
          <button type="button" className="topic-card math product-card product-factor" aria-pressed={allSelected}
            onClick={() => onChange({ ...selection, factors: allSelected ? [] : available })}>
            <span className="topic-icon" aria-hidden="true"><ListChecks size={20} /></span>
            <strong>Všechny</strong>
            <span className="product-card-check" aria-hidden="true">{allSelected && <Check size={16} />}</span>
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>Typ zadání</legend>
        <div className="topic-grid product-choice-grid">
          {(Object.keys(productFormats) as ProductFormat[]).map(format => (
            <ProductCard key={format} icon={formatIcons[format]} title={productFormats[format]}
              example={formatExamples[format]} selected={selection.format === format}
              onClick={() => onChange({ ...selection, format })} />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function ProductPractice({ operation, onStart }: {
  operation: ProductOperation;
  onStart: (topic: string, label: string, selection: ProductSelection) => void;
}) {
  const [band, setBand] = useState<ProductBand>("small");
  const [selection, setSelection] = useState<ProductSelection>(() => ({ ...defaultProductSelection("small"), factors: [2] }));
  const topic = productTopics.find(item => item.operation === operation && item.band === band)!;

  function selectBand(nextBand: ProductBand) {
    if (nextBand === band) return;
    const available = productFactors(nextBand);
    const factors = selection.factors.filter(factor => available.includes(factor));
    setBand(nextBand);
    setSelection({ ...selection, factors: factors.length ? factors : [2] });
  }

  return (
    <div className="product-practice">
      <fieldset>
        <legend>Okruh</legend>
        <div className="topic-grid product-choice-grid">
          {(Object.keys(productBands) as ProductBand[]).map(id => (
            <ProductCard key={id} title={id === "split" ? "Rozkladem do 100" : productBands[id]}
              icon={id === "small" && operation === "divide" ? ":" : bandIcons[id]}
              example={exampleFor(operation, id).expression} selected={band === id} onClick={() => selectBand(id)} />
          ))}
        </div>
      </fieldset>
      <ProductOptions operation={operation} band={band} selection={selection} onChange={setSelection} />
      <button type="button" className="button primary product-start" disabled={!selection.factors.length}
        onClick={() => onStart(topic.id, topic.title, selection)}>Začít procvičovat</button>
    </div>
  );
}

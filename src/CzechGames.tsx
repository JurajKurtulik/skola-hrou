import { useRef, useState } from "react";
import { straightCells, type WordSearch } from "./word-search";

type ResponseProps = { value: string; onAnswer: (answer: string) => void };

export function WordSearchBoard({ puzzle, value, onAnswer }: ResponseProps & { puzzle: WordSearch }) {
  const { size, theme, letters, words } = puzzle;
  const found = value ? value.split(", ") : [];
  const foundCells = new Set(words.filter(({ text }) => found.includes(text)).flatMap(({ cells }) => cells));
  const start = useRef<number | null>(null);
  const [range, setRange] = useState<number[]>([]);
  const [keyboardStart, setKeyboardStart] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  function finish(cells: number[]) {
    const word = words.find(({ cells: target }) => cells.length === target.length &&
      (cells.every((cell, i) => cell === target[i]) ||
        cells.every((cell, i) => cell === target[target.length - i - 1])));
    if (!word) {
      setNotice("Zkus označit celé slovo v přímém směru.");
      return;
    }
    if (found.includes(word.text)) {
      setNotice("Tohle slovo už máš.");
      return;
    }
    onAnswer(words.filter(({ text }) => text === word.text || found.includes(text))
      .map(({ text }) => text).join(", "));
    setNotice(`Našel jsi slovo ${word.text}.`);
  }

  function cellAt(x: number, y: number) {
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-word-cell]");
    return cell ? Number(cell.dataset.wordCell) : null;
  }

  return <div className="word-search">
    <p><strong>{theme}</strong> · Zbývá {words.length - found.length} z {words.length}</p>
    <p className="hint">Táhni od prvního k poslednímu písmenu vodorovně, svisle nebo šikmo.</p>
    <div className="word-search-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary || start.current !== null) return;
        const cell = cellAt(event.clientX, event.clientY);
        if (cell === null) return;
        start.current = cell;
        setKeyboardStart(null);
        setRange([cell]);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!event.isPrimary || start.current === null) return;
        const cell = cellAt(event.clientX, event.clientY);
        setRange(cell === null ? [] : straightCells(start.current, cell, size));
      }}
      onPointerUp={(event) => {
        if (!event.isPrimary || start.current === null) return;
        const cell = cellAt(event.clientX, event.clientY);
        if (cell !== null && cell !== start.current) finish(straightCells(start.current, cell, size));
        start.current = null;
        setRange([]);
      }}
      onLostPointerCapture={() => { start.current = null; setRange([]); }}>
      {letters.map((letter, index) => <button key={index} type="button" data-word-cell={index}
        aria-label={`${letter}, řádek ${Math.floor(index / size) + 1}, sloupec ${index % size + 1}`}
        className={`${foundCells.has(index) ? "found" : ""} ${range.includes(index) || keyboardStart === index ? "marked" : ""}`}
        onClick={(event) => {
          if (event.detail !== 0) return;
          if (keyboardStart === null) setKeyboardStart(index);
          else {
            finish(straightCells(keyboardStart, index, size));
            setKeyboardStart(null);
          }
        }}>{letter}</button>)}
    </div>
    <ul className="found-words" aria-label="Nalezená slova">
      {found.map((word) => <li key={word}>{word}</li>)}
    </ul>
    <p className="hint" role="status">{found.length === words.length ? "Všechna slova jsou nalezená!" : notice}</p>
  </div>;
}

export function SentenceNumbers({ sentences, value, onAnswer }: ResponseProps & { sentences: string[] }) {
  const numbers = value ? value.split(", ").map(Number) : sentences.map(() => 0);
  const [selected, setSelected] = useState<number | null>(null);
  const [dragPreview, setDragPreview] = useState<{ number: number; x: number; y: number } | null>(null);
  const dragging = useRef<{ number: number; x: number; y: number } | null>(null);

  function assign(index: number, number: number) {
    const previous = numbers.indexOf(number);
    const newNumbers = [...numbers];
    if (previous >= 0) newNumbers[previous] = numbers[index];
    newNumbers[index] = number;
    onAnswer(newNumbers.join(", "));
    setSelected(null);
  }

  return <div className="sentence-number-game">
    <p className="hint">Přetáhni čísla k větám. Můžeš také vybrat číslo a pak kliknout na větu.</p>
    <div className="sentence-number-rows">
      {sentences.map((sentence, index) => <button type="button" key={sentence}
        data-sentence-slot={index} className="sentence-number-row"
        onClick={() => {
          if (selected !== null) assign(index, selected);
          else if (numbers[index]) setSelected(numbers[index]);
        }}>
        <span className={`sentence-number ${selected !== null && selected === numbers[index] ? "selected" : ""}`}>
          {numbers[index] || "□"}
        </span>
        <span>{sentence}</span>
      </button>)}
    </div>
    <div className="sentence-number-bank" aria-label="Čísla k přiřazení">
      {sentences.map((_, index) => {
        const number = index + 1;
        return <button type="button" key={number}
          className={`sentence-number ${selected === number ? "selected" : ""}`}
          aria-pressed={selected === number}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            dragging.current = { number, x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const drag = dragging.current;
            if (drag && Math.hypot(drag.x - event.clientX, drag.y - event.clientY) > 6) {
              setSelected(drag.number);
              setDragPreview({ number: drag.number, x: event.clientX, y: event.clientY });
            }
          }}
          onPointerUp={(event) => {
            const drag = dragging.current;
            dragging.current = null;
            setDragPreview(null);
            if (!drag) return;
            const target = document.elementFromPoint(event.clientX, event.clientY)
              ?.closest<HTMLElement>("[data-sentence-slot]");
            if (target) assign(Number(target.dataset.sentenceSlot), drag.number);
            else if (Math.hypot(drag.x - event.clientX, drag.y - event.clientY) <= 6)
              setSelected(drag.number === selected ? null : drag.number);
          }}
          onLostPointerCapture={() => { dragging.current = null; setDragPreview(null); }}
          onClick={(event) => {
            if (event.detail === 0) setSelected(number === selected ? null : number);
          }}>{number}</button>;
      })}
    </div>
    {dragPreview && <span className="sentence-number selected sentence-number-drag" aria-hidden="true"
      style={{ left: dragPreview.x, top: dragPreview.y }}>{dragPreview.number}</span>}
  </div>;
}

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import { Delete, Grid2X2, Keyboard, Menu, X } from "lucide-react";
import type { Question } from "./content";
import "./tablet.css";

// A landscape phone can have the same viewport width as a tablet. Check the
// short screen edge once, so opening the keyboard never changes input mode.
const smallScreen = Math.min(window.screen.width, window.screen.height) < 500;
const tablet = window.matchMedia("(pointer: coarse) and (min-width: 640px) and (max-width: 1366px)");
function subscribe(onChange: () => void) {
  tablet.addEventListener("change", onChange);
  return () => tablet.removeEventListener("change", onChange);
}
export function useTabletLayout() {
  return useSyncExternalStore(subscribe, () => !smallScreen && tablet.matches);
}

export function TabletPanel({ children, count }: { children: ReactNode; count?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = count ? "Přejít na úlohu" : "Menu";
  return (
    <>
      <button
        className="button light"
        ref={trigger}
        aria-haspopup="dialog"
        aria-label={count ? label + " · " + count : label}
        onClick={() => dialog.current?.showModal()}
      >
        {count ? <Grid2X2 size={18} /> : <Menu size={21} />} {count || label}
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        className={count ? "tablet-panel jump" : "tablet-panel drawer"}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
        onChange={(event) => {
          if (event.target instanceof HTMLSelectElement) dialog.current?.close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest("button"))
            dialog.current?.close();
        }}
      >
        <div>
          <button className="button light panel-close" aria-label="Zavřít">
            <X size={21} />
          </button>
          {count && <h2>{label}</h2>}
          {children}
        </div>
      </dialog>
    </>
  );
}

function NumberPrompt({
  question,
  value,
  result,
}: {
  question: Question;
  value: string;
  result: Ref<HTMLOutputElement>;
}) {
  const [before, after] = question.prompt.split(/[?□]/);
  const output = (
    <output ref={result} tabIndex={-1} aria-label="Tvoje odpověď" className="tablet-result">
      {value || "?"}
    </output>
  );
  return question.text ? (
    <>
      <h1 className="question-prompt">{question.prompt}</h1>
      <p className="question-text">{question.text}</p>
      {output}
    </>
  ) : (
    <>
      <span className="tablet-instruction">Doplň číslo</span>
      <h1 className="tablet-equation" data-long={question.prompt.length > 13}>
        {before}
        {output}
        {after}
      </h1>
    </>
  );
}

type PadProps = { value: string; answer: (value: string) => void; advance: () => void };
function NumberPad({ value, answer, advance, focusResult }: PadProps & { focusResult: () => void }) {
  function edit(key: string) {
    if (key === "Delete" || key === "Backspace") {
      if (value) answer(key === "Delete" ? "" : value.slice(0, -1));
    } else if (value.length < 3) {
      const next = value === "0" ? key : value + key;
      if (next !== value) answer(next);
    }
  }
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector("dialog[open], [role=dialog]") ||
        (event.target instanceof Element &&
          event.target.closest("input, textarea, select, [contenteditable]"))
      )
        return;
      if (/^[0-9]$/.test(event.key) || event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        focusResult();
        edit(event.key);
      } else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (!event.repeat) advance();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="tablet-keys" role="group" aria-label="Číselná klávesnice">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Delete", "0", "Backspace"].map((key) => (
        <button
          key={key}
          type="button"
          className="button light"
          onClick={(event) => {
            // Enter after a tap must check the answer, not repeat the last digit.
            // Keep focus on the button for keyboard and assistive activation.
            if (event.detail > 0) focusResult();
            edit(key);
          }}
          aria-label={key === "Backspace" ? "Smazat číslici" : key === "Delete" ? "Smazat vše" : undefined}
        >
          {key === "Backspace" ? <Delete size={28} /> : key === "Delete" ? <span>Smazat</span> : key}
        </button>
      ))}
    </div>
  );
}

// The software keyboard may leave less room than the page layout indicates.
function NativeAnswer({ children }: { children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    function reveal() {
      const el = row.current;
      if (!el || !el.contains(document.activeElement)) return;
      const rect = el.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      if (rect.bottom > bottom - 12) window.scrollBy(0, rect.bottom - bottom + 12);
      else if (rect.top < top + 12) window.scrollBy(0, rect.top - top - 12);
    }
    const frame = requestAnimationFrame(reveal);
    const target = viewport ?? window;
    target.addEventListener("resize", reveal);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener("resize", reveal);
    };
  }, []);
  return (
    <div className="tablet-native" ref={row}>
      {children}
    </div>
  );
}

type Props = PadProps & {
  question: Question;
  topic?: string;
  control: ReactNode;
  feedback: ReactNode;
  previous: ReactNode;
  action: ReactNode;
};

export function TabletExercise({ question, topic, control, feedback, previous, action, ...pad }: Props) {
  const [systemKeys, setSystemKeys] = useState(false);
  const result = useRef<HTMLOutputElement>(null);
  const input = question.kind === "input";
  const numeric = input && question.answers.every((a) => /^\d{1,3}$/.test(a));
  const usePad = numeric && !systemKeys;
  const native = input && !usePad;
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [question.id]);
  return (
    <div
      key={question.id}
      className={"tablet-work " + (usePad ? "with-pad" : native ? "with-input" : "with-" + question.kind)}
    >
      <div className="question-card">
        {topic && <span className="tag">{topic}</span>}
        {usePad ? (
          <NumberPrompt question={question} value={pad.value} result={result} />
        ) : (
          <>
            <h1 className="question-prompt">{question.prompt}</h1>
            {question.text && question.kind !== "syllables" && (
              <p className="question-text">{question.text}</p>
            )}
            {native ? (
              <NativeAnswer>
                {control}
                {action}
              </NativeAnswer>
            ) : (
              control
            )}
          </>
        )}
        <div className="tablet-feedback">{feedback}</div>
      </div>
      {usePad && (
        <div className="tablet-keyboard">
          <NumberPad {...pad} focusResult={() => result.current?.focus({ preventScroll: true })} />
          {action}
        </div>
      )}
      <div className="tablet-actions">
        {previous}
        {numeric && (
          <button className="button light" onClick={() => setSystemKeys(!systemKeys)}>
            {systemKeys ? <Grid2X2 size={20} /> : <Keyboard size={20} />}
            {systemKeys ? "Číslice na stránce" : "Systémová klávesnice"}
          </button>
        )}
        {!input && action}
      </div>
    </div>
  );
}

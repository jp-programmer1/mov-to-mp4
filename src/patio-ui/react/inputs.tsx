"use client";
// Patio UI · controles con comportamiento: segmentado, monto, teclado, menú y buscar o crear.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Icon, cx } from "./base";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type Option<T extends string = string> = { value: T; label: ReactNode; disabled?: boolean };
/** Elegir una de 2 a 5. Flechas para moverse, como un grupo de radios. */
export function Segmented<T extends string>({ label, options, value, onChange, block, accent, size, className }: { label: string; options: Option<NoInfer<T>>[]; value: T; onChange: (v: NoInfer<T>) => void; block?: boolean; accent?: boolean; size?: "lg"; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => { const on = el.querySelector<HTMLElement>('[aria-checked="true"]'); setThumb((t) => (on?.offsetWidth ? (t && t.x === on.offsetLeft && t.w === on.offsetWidth ? t : { x: on.offsetLeft, w: on.offsetWidth }) : null)); };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [value, options.length]);
  const move = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const usable = options.filter((o) => !o.disabled);
    const next = usable[(usable.findIndex((o) => o.value === value) + step + usable.length) % usable.length];
    onChange(next.value);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[options.indexOf(next)]?.focus();
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={label} data-thumb={thumb ? "" : undefined} onKeyDown={move} className={cx("pui-seg", block && "pui-seg--block", accent && "pui-seg--accent", size && "pui-seg--lg", className)}>
      {thumb && <span aria-hidden className="pui-seg__thumb" style={{ "--_x": `${thumb.x}px`, "--_w": `${thumb.w}px` } as CSSProperties} />}
      {options.map((o) => <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} disabled={o.disabled} className="pui-seg__item" onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/** "12.480,5" → 12480.5. Vacío o inválido → null. */
export const parseAmount = (s: string) => { const n = Number(s.replace(/\./g, "").replace(",", ".")); return s.trim() && Number.isFinite(n) ? n : null; };
/** Da formato mientras se escribe: puntos de miles, una coma y hasta `decimals` decimales. */
export function formatAmountInput(raw: string, decimals = 2) {
  const clean = raw.replace(/[^\d,]/g, "");
  const at = clean.indexOf(",");
  const int = (at < 0 ? clean : clean.slice(0, at)).replace(/^0+(?=\d)/, "").slice(0, 12).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return at < 0 || !decimals ? int : `${int || "0"},${clean.slice(at + 1).replace(/,/g, "").slice(0, decimals)}`;
}
/** Monto grande y editable. Guardá el texto ("12.480,50") y convertilo con parseAmount al enviar. keypad: sin teclado del sistema, para usar con NumPad. */
export function AmountInput({ value, onChange, label = "Monto", symbol = "$", decimals = 2, kind, invalid, keypad, describedBy }: { value: string; onChange: (v: string) => void; label?: string; symbol?: string; decimals?: number; kind?: "in"; invalid?: boolean; keypad?: boolean; describedBy?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  useIso(() => {
    const el = ref.current;
    if (!el || caret.current === null) return;
    // El cursor queda después de la misma cifra, aunque se haya agregado o sacado un punto.
    let left = caret.current, i = 0;
    while (i < value.length && left > 0) { if (/[\d,]/.test(value[i])) left--; i++; }
    el.setSelectionRange(i, i);
    caret.current = null;
  }, [value]);
  return (
    <div className="pui-amount" data-kind={kind} style={{ "--pui-len": Math.max(value.length, 1) } as CSSProperties}>
      <label className="pui-amount__box">
        <span className="pui-amount__sym" aria-hidden>{symbol}</span>
        <input ref={ref} data-autofocus={keypad ? undefined : ""} className="pui-amount__input" type="text" inputMode={keypad ? "none" : "decimal"} autoComplete="off" placeholder="0" aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy} value={value}
          onChange={(e) => {
            let raw = e.target.value;
            const pos = e.target.selectionStart ?? raw.length;
            // El punto del teclado numérico también vale como coma.
            if ((e.nativeEvent as InputEvent).data === "." && !raw.replace(/\.$/, "").includes(",")) raw = raw.slice(0, pos - 1) + "," + raw.slice(pos);
            caret.current = raw.slice(0, pos).replace(/[^\d,]/g, "").length;
            const next = formatAmountInput(raw, decimals);
            if (next === value) caret.current = null;
            onChange(next);
          }} />
      </label>
    </div>
  );
}

/** Doce teclas. onKey recibe "0" a "9", "," o "back". extra reemplaza la coma (por ejemplo "00"). */
export function NumPad({ onKey, extra = ",", disabled }: { onKey: (k: string) => void; extra?: string | null; disabled?: boolean }) {
  return (
    <div className="pui-pad" role="group" aria-label="Teclado numérico">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => <button key={k} type="button" className="pui-pad__key" disabled={disabled} onClick={() => onKey(k)}>{k}</button>)}
      {extra ? <button type="button" className="pui-pad__key" aria-label={extra === "," ? "Coma" : undefined} disabled={disabled} onClick={() => onKey(extra)}>{extra}</button> : <span />}
      <button type="button" className="pui-pad__key" disabled={disabled} onClick={() => onKey("0")}>0</button>
      <button type="button" className="pui-pad__key" aria-label="Borrar" disabled={disabled} onClick={() => onKey("back")}><Icon d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6" /></button>
    </div>
  );
}
/** Aplica una tecla de NumPad a un texto de monto. */
export const pressAmount = (value: string, key: string, decimals = 2) => formatAmountInput(key === "back" ? value.slice(0, -1) : key === "," && value.includes(",") ? value : value + key, decimals);

export function PinDots({ length = 4, filled, error }: { length?: number; filled: number; error?: boolean }) {
  return <div role="img" aria-label={`${filled} de ${length} números`} className={cx("pui-pin", error && "pui-pin--error")}>{Array.from({ length }, (_, i) => <i key={i} data-on={i < filled ? "" : undefined} />)}</div>;
}

export type MenuItem = { label: ReactNode; icon?: ReactNode; onSelect: () => void; danger?: boolean; disabled?: boolean } | "sep";
/** Menú de acciones. trigger recibe las props del botón: <Menu items={…} trigger={(p) => <IconButton label="Más" {...p}>…</IconButton>} /> */
export function Menu({ items, trigger, align = "start", up }: { items: MenuItem[]; trigger: (p: { "aria-haspopup": "menu"; "aria-expanded": boolean; "aria-controls"?: string; onClick: () => void }) => ReactNode; align?: "start" | "end"; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const options = () => Array.from(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? []);
  useEffect(() => {
    if (!open) return;
    options()[0]?.focus({ preventScroll: true });
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);
  const shut = () => { setOpen(false); box.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus(); };
  const keys = (e: KeyboardEvent) => {
    if (!open) return;
    const o = options(), i = o.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key === "ArrowDown") { e.preventDefault(); o[(i + 1) % o.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); o[(i - 1 + o.length) % o.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); o[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); o.at(-1)?.focus(); }
  };
  return (
    <div ref={box} className="pui-combo" style={{ width: "fit-content" }} onKeyDown={keys}>
      {trigger({ "aria-haspopup": "menu", "aria-expanded": open, "aria-controls": open ? id : undefined, onClick: () => setOpen((v) => !v) })}
      {open && (
        <div id={id} role="menu" className={cx("pui-menu pui-menu--anchored", align === "end" && "pui-menu--end", up && "pui-menu--up")}>
          {items.map((it, i) => it === "sep" ? <hr key={i} className="pui-menu__sep" /> : <button key={i} type="button" role="menuitem" tabIndex={-1} disabled={it.disabled} className={cx("pui-option", it.danger && "pui-option--danger")} onClick={() => { shut(); it.onSelect(); }}>{it.icon}{it.label}</button>)}
        </div>
      )}
    </div>
  );
}

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/** Buscar en una lista y elegir; si no está y pasás onCreate, ofrece crearlo. Ignora tildes y mayúsculas. */
export function Combobox({ id, options, value, onChange, onCreate, placeholder = "Buscar", emptyText = "Sin resultados", disabled, ...aria }: { id?: string; options: { value: string; label: string; sub?: string }[]; value: string | null; onChange: (v: string | null) => void; onCreate?: (text: string) => void; placeholder?: string; emptyText?: string; disabled?: boolean; "aria-invalid"?: true; "aria-describedby"?: string; "aria-label"?: string }) {
  const list = useId();
  const selected = options.find((o) => o.value === value)?.label ?? "";
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = plain(text ?? "");
  const found = query ? options.filter((o) => plain(`${o.label} ${o.sub ?? ""}`).includes(query)) : options;
  const canCreate = !!onCreate && !!query && !options.some((o) => plain(o.label) === query);
  const total = found.length + (canCreate ? 1 : 0);
  const at = Math.min(active, Math.max(total - 1, 0));
  const shut = () => { setOpen(false); setText(null); setActive(0); };
  const pick = (i: number) => { if (i < found.length) onChange(found[i].value); else if (canCreate) onCreate!(text!.trim()); shut(); };
  useEffect(() => { if (open) document.getElementById(`${list}-${at}`)?.scrollIntoView({ block: "nearest" }); }, [open, at, list]);
  return (
    <div className="pui-combo">
      <input {...aria} id={id} role="combobox" autoComplete="off" disabled={disabled} className="pui-input pui-select" placeholder={placeholder} aria-expanded={open} aria-controls={list} aria-autocomplete="list" aria-activedescendant={open && total ? `${list}-${at}` : undefined}
        value={text ?? selected}
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); if (!e.target.value && value) onChange(null); }}
        onClick={() => setOpen(true)} onFocus={(e) => e.target.select()} onBlur={shut}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!open) setOpen(true); else if (total) setActive((at + (e.key === "ArrowDown" ? 1 : -1) + total) % total); }
          else if (e.key === "Enter" && open && total) { e.preventDefault(); pick(at); }
          else if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); shut(); }
        }} />
      {open && (
        <div id={list} role="listbox" className="pui-menu pui-menu--anchored pui-menu--fit" onPointerDown={(e) => e.preventDefault()}>
          {found.map((o, i) => <div key={o.value} id={`${list}-${i}`} role="option" aria-selected={o.value === value} data-active={i === at} className="pui-option" onClick={() => pick(i)}><span className="pui-option__body">{o.label}{o.sub && <span className="pui-option__sub">{o.sub}</span>}</span></div>)}
          {canCreate && <div id={`${list}-${found.length}`} role="option" aria-selected={false} data-active={at === found.length} className="pui-option pui-option--create" onClick={() => pick(found.length)}><Icon d="M12 5v14M5 12h14" />Crear «{text!.trim()}»</div>}
          {!total && <div className="pui-combo__empty">{emptyText}</div>}
        </div>
      )}
    </div>
  );
}

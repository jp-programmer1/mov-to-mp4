"use client";
// Patio UI · piezas simples de React 19. Ponen las clases, los atributos de accesibilidad y nada más.
import { useId, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export type ButtonVariant = "primary" | "secondary" | "outline" | "neutral" | "ghost" | "ink" | "danger" | "danger-soft" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "xl";
/** Clases de botón para un <a> o el Link de tu router: <Link className={btn("primary", "lg")}>. */
export const btn = (variant: ButtonVariant = "neutral", size: ButtonSize = "md", extra?: string) =>
  cx("pui-btn", `pui-btn--${variant}`, size !== "md" && `pui-btn--${size}`, extra);

export function Button({ variant = "neutral", size = "md", block, busy, className, type = "button", onClick, ...p }: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize; block?: boolean; busy?: boolean }) {
  return <button type={type} aria-busy={busy || undefined} aria-disabled={busy || undefined} className={btn(variant, size, cx(block && "pui-btn--block", busy && "pui-btn--busy", className))} onClick={busy ? (e) => e.preventDefault() : onClick} {...p} />;
}

/** Botón de ícono. `label` es obligatorio: es lo que lee el lector de pantalla. */
export function IconButton({ label, variant, size = "md", dot, className, children, type = "button", ...p }: ComponentProps<"button"> & { label: string; variant?: "neutral" | "mist" | "accent" | "outline"; size?: "sm" | "md" | "lg"; dot?: number | boolean }) {
  return (
    <button type={type} aria-label={label} title={label} className={cx("pui-iconbtn", variant && `pui-iconbtn--${variant}`, size !== "md" && `pui-iconbtn--${size}`, className)} {...p}>
      {children}
      {dot ? <span className="pui-dot">{typeof dot === "number" ? (dot > 99 ? "99+" : dot) : null}</span> : null}
    </button>
  );
}

/** Rótulo, ayuda y error atados al control. <Field label="Nombre" error={e}>{(a) => <input className="pui-input" {...a} />}</Field> */
export function Field({ label, optional, hint, error, className, children }: { label: ReactNode; optional?: boolean; hint?: ReactNode; error?: ReactNode; className?: string; children: (a: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={cx("pui-field", className)}>
      <label className="pui-field__label" htmlFor={id}>{label}{optional && <span className="pui-field__opt">Opcional</span>}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-n` : undefined })}
      {error ? <p className="pui-field__error" id={`${id}-n`} role="alert"><Icon d="M12 8v5M12 16h.01" circle />{error}</p> : hint ? <p className="pui-field__hint" id={`${id}-n`}>{hint}</p> : null}
    </div>
  );
}

export function Choice({ type = "checkbox", hint, card, end, className, children, ...p }: Omit<ComponentProps<"input">, "type"> & { type?: "checkbox" | "radio" | "switch"; hint?: ReactNode; card?: boolean; end?: boolean }) {
  const last = end ?? type === "switch";
  const input = <input type={type === "radio" ? "radio" : "checkbox"} role={type === "switch" ? "switch" : undefined} className={type === "switch" ? "pui-switch" : type === "radio" ? "pui-radio" : "pui-check"} {...p} />;
  return (
    <label className={cx("pui-choice", last && "pui-choice--end", card && "pui-choice--card", className)}>
      {!last && input}
      <span className="pui-choice__body">{children}{hint && <span className="pui-choice__hint">{hint}</span>}</span>
      {last && input}
    </label>
  );
}

export type Tone = "ok" | "warn" | "danger" | "info" | "ink" | "accent" | "outline";
export function Badge({ tone, dot, tint, small, className, ...p }: ComponentProps<"span"> & { tone?: Tone; dot?: boolean; tint?: number; small?: boolean }) {
  return <span data-tint={tint} className={cx("pui-badge", tone && `pui-badge--${tone}`, dot && "pui-badge--dot", small && "pui-badge--sm", className)} {...p} />;
}

export function Alert({ tone = "info", title, icon, end, children, className }: { tone?: "info" | "ok" | "warn" | "danger" | "neutral"; title?: ReactNode; icon?: ReactNode; end?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("pui-alert", tone !== "info" && `pui-alert--${tone}`, className)}>
      {icon ?? <Icon circle d={tone === "ok" ? "m8 12.5 2.7 2.7L16 9.5" : tone === "info" || tone === "neutral" ? "M12 11v5M12 8h.01" : "M12 8v5M12 16h.01"} />}
      <div className="pui-alert__body">{title && <span className="pui-alert__title">{title}</span>}{children}</div>
      {end && <div className="pui-alert__end">{end}</div>}
    </div>
  );
}

/** Vacío, error o sin permiso. Una sola acción principal. */
export function Empty({ icon, title, children, actions, error, small, className }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; actions?: ReactNode; error?: boolean; small?: boolean; className?: string }) {
  return (
    <div role={error ? "alert" : undefined} className={cx("pui-empty", error && "pui-empty--error", small && "pui-empty--sm", className)}>
      {icon && <span className="pui-empty__icon" aria-hidden>{icon}</span>}
      <h2 className="pui-empty__title">{title}</h2>
      {children && <p>{children}</p>}
      {actions && <div className="pui-empty__actions">{actions}</div>}
    </div>
  );
}

/** Filas en carga, con la misma altura que las de verdad. */
export function SkeletonRows({ rows = 4, avatar = true }: { rows?: number; avatar?: boolean }) {
  return (
    <div className="pui-list" role="status" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <div className="pui-row" key={i} aria-hidden>
          {avatar && <span className="pui-skel pui-skel--circle" />}
          <div className="pui-row__body" style={{ gap: ".5rem" }}><span className="pui-skel" style={{ width: `${62 - (i % 3) * 11}%` }} /><span className="pui-skel" style={{ width: `${38 - (i % 2) * 9}%`, height: ".75rem" }} /></div>
          <span className="pui-skel" style={{ width: "4rem" }} />
        </div>
      ))}
    </div>
  );
}

export function Progress({ value, label, tone, thin }: { value: number; label: string; tone?: "accent" | "warn" | "over"; thin?: boolean }) {
  const p = Math.max(0, Math.min(100, value));
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} className={cx("pui-progress", tone && `pui-progress--${tone}`, thin && "pui-progress--thin")} style={{ "--p": `${p}%` } as CSSProperties}><i /></div>;
}

export const formatMoney = (n: number, currency = "ARS", decimals: number = Number.isInteger(n) ? 0 : 2) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n).replace("-", "−");

/** Monto. kind="in" lo pone en verde y con +; los negativos salen en rojo y con −. */
export function Money({ value, currency = "ARS", decimals, kind, size, className }: { value: number; currency?: string; decimals?: number; kind?: "in" | "out"; size?: "lg" | "hero"; className?: string }) {
  const d = decimals ?? (Number.isInteger(value) ? 0 : 2);
  const cls = cx("pui-money", kind === "in" && "pui-money--in", !kind && value < 0 && "pui-money--neg", size && `pui-money--${size}`, className);
  if (size !== "hero") return <span className={cls}>{kind === "in" && value > 0 ? "+" : ""}{formatMoney(kind ? Math.abs(value) : value, currency, d)}</span>;
  const parts = new Intl.NumberFormat("es-AR", { style: "currency", currency, minimumFractionDigits: d, maximumFractionDigits: d }).formatToParts(Math.abs(value));
  const pick = (...t: string[]) => parts.filter((x) => t.includes(x.type)).map((x) => x.value).join("");
  return <span className={cls}>{value < 0 && "−"}<span className="pui-money__sym">{pick("currency")}</span>{pick("integer", "group")}{d > 0 && <span className="pui-money__dec">{pick("decimal", "fraction")}</span>}</span>;
}

/** Ícono mínimo, para que el kit no dependa de ninguna librería. En la app usá Lucide. */
export function Icon({ d, circle }: { d: string; circle?: boolean }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{circle && <circle cx="12" cy="12" r="9" />}<path d={d} /></svg>;
}

"use client";

import React, { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Icon } from "./icons";
export type Tone = "neutral" | "success" | "warning" | "danger" | "info";
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "icon";
export const buttonClass = (variant: ButtonVariant = "secondary") => `ui-button ui-button--${variant}`;
export function Button({ variant = "secondary", busy = false, children, className = "", disabled, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }): React.JSX.Element {
  return <button className={`${buttonClass(variant)} ${className}`} type={type} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>{children}</button>;
}
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) { return <span className={`ui-badge ui-badge--${tone}`}>{children}</span>; }
export function Panel({ title, action, children, className = "", description }: { title: string; action?: ReactNode; children: ReactNode; className?: string; description?: string }) {
  const id = useId();
  return <section className={`ui-panel ${className}`} aria-labelledby={id}><header className="ui-panel__header"><div><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div>{action}</header><div className="ui-panel__body">{children}</div></section>;
}
export function TextField({ label, hint, error, id: givenId, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const generated = useId(); const id = givenId ?? generated;
  return <div className="ui-field"><label htmlFor={id}>{label}</label><input {...props} id={id} aria-invalid={error ? true : undefined} aria-describedby={[props["aria-describedby"], hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined} />{hint && <small id={`${id}-hint`}>{hint}</small>}{error && <small id={`${id}-error`} className="ui-field__error">{error}</small>}</div>;
}
export function SelectField({ label, id: givenId, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const generated = useId(); const id = givenId ?? generated;
  return <div className="ui-field"><label htmlFor={id}>{label}</label><select {...props} id={id}>{children}</select></div>;
}
export function FilterBar({ children, label = "Filtreler" }: { children: ReactNode; label?: string }) { return <div className="ui-filter-bar" role="group" aria-label={label}>{children}</div>; }
export function FilterChip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) { return <button className="ui-filter-chip" onClick={onRemove} type="button" aria-label={`${children} filtresini kaldır`}>{children}<Icon name="close" size={14} /></button>; }
export type TableColumn<Row> = { id: string; title: string; cell: (row: Row) => ReactNode; numeric?: boolean; sort?: "ascending" | "descending" | "none"; onSort?: () => void };
export function DataTable<Row>({ caption, rows, columns, rowKey }: { caption: string; rows: readonly Row[]; columns: readonly TableColumn<Row>[]; rowKey: (row: Row) => string }) {
  return <div className="ui-table-scroll" role="region" aria-label={caption} tabIndex={0}><table className="ui-table"><caption className="ui-sr-only">{caption}</caption><thead><tr>{columns.map((column) => <th scope="col" key={column.id} className={column.numeric ? "ui-numeric" : undefined} aria-sort={column.sort}>{column.onSort ? <button type="button" onClick={column.onSort}>{column.title}<Icon name="down" size={14} /></button> : column.title}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={rowKey(row)}>{columns.map((column) => <td key={column.id} className={column.numeric ? "ui-numeric" : undefined}>{column.cell(row)}</td>)}</tr>)}</tbody></table></div>;
}
export function DataState({ kind = "empty", title, children, action }: { kind?: "empty" | "error" | "denied" | "loading"; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className={`ui-data-state ui-data-state--${kind}`} role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined} aria-busy={kind === "loading" || undefined}><span className="ui-data-state__icon"><Icon name={kind === "denied" ? "lock" : kind === "error" ? "alert" : "products"} size={28} /></span><h3>{title}</h3>{children && <div>{children}</div>}{action}</div>;
}
export function Skeleton({ rows = 3, label = "İçerik yükleniyor" }: { rows?: number; label?: string }) {
  return <div className="ui-skeleton" role="status" aria-label={label} aria-busy="true">{Array.from({ length: rows }, (_, i) => <span key={i} aria-hidden="true" />)}</div>;
}

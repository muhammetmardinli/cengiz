import React from "react";
/** Deliberately small formatting language: bold text, paragraphs and unordered lists. Never HTML. */
export function ProductDescription({ text }: { text: string }) {
  const inline = (line: string) => line.split(/(\*\*[^*\n]+\*\*)/g).map((part, index) => part.startsWith("**") && part.endsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
  return <div className="catalog-description">{text.split(/\n\s*\n/).map((block, index) => {
    const lines = block.split("\n"); return lines.every((line) => line.startsWith("- ")) ? <ul key={index}>{lines.map((line, i) => <li key={i}>{inline(line.slice(2))}</li>)}</ul> : <p key={index}>{inline(block)}</p>;
  })}</div>;
}

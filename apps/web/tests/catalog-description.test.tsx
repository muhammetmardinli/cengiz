import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProductDescription } from "../src/components/catalog/description";
test("product formatting supports bold and lists without interpreting stored HTML", () => {
  const html = renderToStaticMarkup(<ProductDescription text={'**Cotton**\n\n- First\n- Second\n\n<script>alert(1)</script><img src=x onerror=alert(1)>'} />);
  assert.ok(html.includes("<strong>Cotton</strong>")); assert.ok(html.includes("<li>First</li>")); assert.ok(!html.includes("<script>")); assert.ok(!html.includes("<img")); assert.ok(html.includes("&lt;script&gt;"));
});

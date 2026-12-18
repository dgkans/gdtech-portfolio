import test from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { roboticsProjects } from "../../src/robotics/data/roboticsProjects.js";

// Case studies render equations as MathML (no KaTeX CSS/fonts). Browsers lay
// out MathML Core strictly, so a script/fraction element with the wrong number
// of children renders as plain inline text. KaTeX produces exactly that for
// some inputs (e.g. `\min` inside a subscript), so guard every formula.
const ARITY = { msub: 2, msup: 2, msubsup: 3, munder: 2, mover: 2, munderover: 3, mfrac: 2, mroot: 2 };

function arityErrors(xml) {
  const errors = [];
  const stack = [];
  for (const [, close, tag, selfClose] of xml.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
    if (close) {
      const node = stack.pop();
      if (ARITY[node.tag] && node.children !== ARITY[node.tag]) errors.push(`<${node.tag}> has ${node.children} children`);
    } else {
      if (stack.length) stack[stack.length - 1].children++;
      if (!selfClose) stack.push({ tag, children: 0 });
    }
  }
  return errors;
}

const formulas = roboticsProjects.flatMap((p) =>
  (p.sections || []).flatMap((s) => (s.math || []).map((f) => ({ where: `${p.slug} › ${s.id} › ${f.label}`, tex: f.tex })))
);

test("case studies define equations", () => {
  assert.ok(formulas.length >= 8, `found ${formulas.length}`);
});

for (const { where, tex } of formulas) {
  test(`renders to valid MathML: ${where}`, () => {
    const xml = katex.renderToString(tex, { output: "mathml", displayMode: true, throwOnError: true });
    assert.deepEqual(arityErrors(xml), []);
  });
}

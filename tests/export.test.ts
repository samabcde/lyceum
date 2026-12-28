import { describe, expect, test } from "bun:test";
import { toMarkdown } from "../src/export";
import { initialCase } from "../src/model";

describe("toMarkdown", () => {
  test("exports only methods selected in the case", () => {
    const problemCase = structuredClone(initialCase);
    problemCase.selectedMethods = {
      frame: ["scqh"],
      investigate: [],
      decide: [],
      act: [],
    };
    problemCase.scqh.situation = "A team has a growing backlog.";

    const markdown = toMarkdown(problemCase);

    expect(markdown).toContain("## SCQH framing");
    expect(markdown).toContain("A team has a growing backlog.");
    expect(markdown).not.toContain("## 5W2H");
    expect(markdown).not.toContain("## Current state");
    expect(problemCase.frame.current).toBe(initialCase.frame.current);
  });

  test("includes framing fields when the framing method is selected", () => {
    const problemCase = structuredClone(initialCase);

    expect(toMarkdown(problemCase)).toContain("## 5W2H");
    expect(toMarkdown(problemCase)).toContain("## Current state");
    expect(toMarkdown(problemCase)).toContain(problemCase.frame.current);
  });
});

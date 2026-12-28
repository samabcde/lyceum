import { describe, expect, test } from "bun:test";
import { optionScore, type Criterion, type Option } from "../src/model";

describe("optionScore", () => {
  test("returns the weighted average of an option's criterion scores", () => {
    const criteria: Criterion[] = [
      { id: "impact", name: "Impact", weight: 3 },
      { id: "effort", name: "Effort", weight: 1 },
    ];
    const option: Option = {
      id: "guided-tour",
      name: "Guided tour",
      scores: { impact: 5, effort: 1 },
      pros: "",
      cons: "",
    };

    expect(optionScore(option, criteria)).toBe(4);
  });

  test("uses the default score for a missing criterion score", () => {
    const criteria: Criterion[] = [
      { id: "impact", name: "Impact", weight: 2 },
    ];
    const option: Option = {
      id: "checklist",
      name: "Checklist",
      scores: {},
      pros: "",
      cons: "",
    };

    expect(optionScore(option, criteria)).toBe(3);
  });

  test("returns zero when no criteria are available", () => {
    const option: Option = { id: "option", name: "Option", scores: {}, pros: "", cons: "" };

    expect(optionScore(option, [])).toBe(0);
  });
});

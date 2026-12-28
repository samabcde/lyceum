export type Stage = "frame" | "investigate" | "decide" | "act";
export type MethodId =
  | "framing"
  | "scqh"
  | "evidence"
  | "issue-tree"
  | "causality"
  | "decision-matrix"
  | "pros-cons"
  | "priority-matrix"
  | "risk-matrix"
  | "action-plan"
  | "raci"
  | "constraints";
export type EvidenceKind = "Fact" | "Assumption";
export type HypothesisStatus = "Untested" | "Supported" | "Weakened";

export const methodsByStage: Record<
  Stage,
  { id: MethodId; label: string; description: string }[]
> = {
  frame: [
    { id: "framing", label: "Problem framing + 5W2H", description: "Define the gap and map the situation." },
    { id: "scqh", label: "SCQH", description: "Frame situation, complication, question, and hypothesis." },
  ],
  investigate: [
    { id: "evidence", label: "Evidence + hypotheses", description: "Separate facts from assumptions and track explanations." },
    { id: "issue-tree", label: "MECE issue tree", description: "Break a question into distinct branches." },
    { id: "causality", label: "Causality check", description: "Examine confounders and how to test cause and effect." },
  ],
  decide: [
    { id: "decision-matrix", label: "Weighted decision matrix", description: "Score options against weighted criteria." },
    { id: "pros-cons", label: "Pros and cons", description: "Compare benefits and drawbacks side by side." },
    { id: "priority-matrix", label: "Impact × effort", description: "Prioritize actions by likely impact and effort." },
    { id: "risk-matrix", label: "Impact × probability", description: "Rank risks or opportunities by impact and likelihood." },
  ],
  act: [
    { id: "action-plan", label: "Action plan", description: "Capture actions, owners, and due dates." },
    { id: "raci", label: "RACI", description: "Clarify who is responsible, accountable, consulted, or informed." },
    { id: "constraints", label: "Constraints prompt", description: "Use limits to explore resourceful approaches." },
  ],
};

export const defaultSelectedMethods: Record<Stage, MethodId[]> = {
  frame: ["framing"],
  investigate: ["evidence"],
  decide: ["decision-matrix"],
  act: ["action-plan"],
};

export interface Evidence {
  id: string;
  statement: string;
  kind: EvidenceKind;
  source: string;
}

export interface Hypothesis {
  id: string;
  statement: string;
  status: HypothesisStatus;
}

export interface Criterion {
  id: string;
  name: string;
  weight: number;
}

export interface Option {
  id: string;
  name: string;
  scores: Record<string, number>;
  pros: string;
  cons: string;
}

export interface ActionItem {
  id: string;
  description: string;
  owner: string;
  dueDate: string;
  done: boolean;
  responsible: string;
  accountable: string;
  consulted: string;
  informed: string;
}

export interface PriorityItem {
  id: string;
  name: string;
  impact: number;
  effort: number;
}

export interface RiskItem {
  id: string;
  name: string;
  probability: number;
  impact: number;
}

export interface ProblemCase {
  title: string;
  updatedAt: string;
  selectedMethods: Record<Stage, MethodId[]>;
  frame: {
    problem: string;
    current: string;
    desired: string;
    who: string;
    where: string;
    when: string;
    why: string;
    how: string;
    howMuch: string;
  };
  scqh: {
    situation: string;
    complication: string;
    question: string;
    hypothesis: string;
  };
  issueTree: {
    question: string;
    branches: string[];
  };
  causalAnalysis: {
    claim: string;
    confounders: string;
    direction: string;
    test: string;
  };
  constraints: {
    resources: string;
    constraint: string;
    reframe: string;
  };
  evidence: Evidence[];
  hypotheses: Hypothesis[];
  criteria: Criterion[];
  options: Option[];
  priorityItems: PriorityItem[];
  riskItems: RiskItem[];
  actions: ActionItem[];
}

export const initialCase: ProblemCase = {
  title: "Help new users reach their first success",
  updatedAt: new Date().toISOString(),
  selectedMethods: defaultSelectedMethods,
  frame: {
    problem:
      "New users are getting stuck before they experience the product's core value.",
    current: "People sign up, but some do not complete the first key task.",
    desired: "New users can complete the key task with confidence.",
    who: "New users and the team responsible for onboarding",
    where: "During the first-run product experience",
    when: "The first session after signup",
    why: "If users do not reach value, they may not return.",
    how: "",
    howMuch: "We do not yet know how many users are affected.",
  },
  scqh: {
    situation: "",
    complication: "",
    question: "",
    hypothesis: "",
  },
  issueTree: {
    question: "",
    branches: [],
  },
  causalAnalysis: {
    claim: "",
    confounders: "",
    direction: "",
    test: "",
  },
  constraints: {
    resources: "",
    constraint: "",
    reframe: "",
  },
  evidence: [
    {
      id: "sample-assumption",
      statement: "The first-run flow may ask for too much before showing value.",
      kind: "Assumption",
      source: "",
    },
  ],
  hypotheses: [
    {
      id: "sample-hypothesis",
      statement:
        "Reducing setup steps before the first key task will help more users succeed.",
      status: "Untested",
    },
  ],
  criteria: [
    { id: "impact", name: "User impact", weight: 5 },
    { id: "effort", name: "Effort", weight: 3 },
    { id: "confidence", name: "Confidence", weight: 2 },
  ],
  options: [
    {
      id: "checklist",
      name: "Add a short getting-started checklist",
      scores: { impact: 4, effort: 5, confidence: 3 },
      pros: "",
      cons: "",
    },
    {
      id: "walkthrough",
      name: "Guide users through the first key task",
      scores: { impact: 5, effort: 3, confidence: 4 },
      pros: "",
      cons: "",
    },
  ],
  priorityItems: [],
  riskItems: [],
  actions: [],
};

const storageKey = "lyceum.problem-case.v1";

export function loadCase(): ProblemCase {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return initialCase;
    const parsed: unknown = JSON.parse(stored);
    if (isProblemCase(parsed)) return normalizeCase(parsed);
  } catch {
    // A corrupt or unavailable local save should not prevent the workspace opening.
  }
  return initialCase;
}

function normalizeCase(value: Partial<ProblemCase>): ProblemCase {
  const selectedMethods = Object.fromEntries(
    (Object.keys(methodsByStage) as Stage[]).map((stage) => {
      const saved = value.selectedMethods?.[stage];
      const available = new Set(methodsByStage[stage].map((method) => method.id));
      const selected = Array.isArray(saved)
        ? saved.filter(
            (id): id is MethodId => typeof id === "string" && available.has(id as MethodId),
          )
        : defaultSelectedMethods[stage];
      return [stage, selected];
    }),
  ) as Record<Stage, MethodId[]>;

  return {
    ...initialCase,
    ...value,
    frame: { ...initialCase.frame, ...value.frame },
    selectedMethods,
    scqh: { ...initialCase.scqh, ...value.scqh },
    issueTree: {
      ...initialCase.issueTree,
      ...value.issueTree,
      branches: Array.isArray(value.issueTree?.branches)
        ? value.issueTree.branches
        : [],
    },
    causalAnalysis: { ...initialCase.causalAnalysis, ...value.causalAnalysis },
    constraints: { ...initialCase.constraints, ...value.constraints },
    options: (value.options ?? initialCase.options).map((option) => ({
      ...option,
      pros: typeof option.pros === "string" ? option.pros : "",
      cons: typeof option.cons === "string" ? option.cons : "",
    })),
    priorityItems: Array.isArray(value.priorityItems) ? value.priorityItems : [],
    riskItems: Array.isArray(value.riskItems) ? value.riskItems : [],
    actions: (value.actions ?? []).map((action) => ({
      ...action,
      responsible: action.responsible ?? "",
      accountable: action.accountable ?? "",
      consulted: action.consulted ?? "",
      informed: action.informed ?? "",
    })),
  };
}

export function saveCase(problemCase: ProblemCase): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(problemCase));
    return true;
  } catch {
    return false;
  }
}

function isProblemCase(value: unknown): value is ProblemCase {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ProblemCase>;
  return (
    typeof candidate.title === "string" &&
    typeof candidate.updatedAt === "string" &&
    !!candidate.frame &&
    Array.isArray(candidate.evidence) &&
    Array.isArray(candidate.hypotheses) &&
    Array.isArray(candidate.criteria) &&
    Array.isArray(candidate.options) &&
    Array.isArray(candidate.actions)
  );
}

export function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export function optionScore(option: Option, criteria: Criterion[]): number {
  const weightTotal = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (weightTotal === 0) return 0;
  const weighted = criteria.reduce(
    (sum, criterion) =>
      sum + (option.scores[criterion.id] ?? 3) * criterion.weight,
    0,
  );
  return weighted / weightTotal;
}

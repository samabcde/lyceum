import { optionScore, type MethodId, type ProblemCase, type Stage } from "./model";

export function toMarkdown(problemCase: ProblemCase): string {
  const enabled = (stage: Stage, method: MethodId) =>
    problemCase.selectedMethods[stage]?.includes(method) ?? false;
  const sections = [
    `# ${problemCase.title || "Untitled problem"}`,
    `_Exported from Lyceum on ${new Date().toLocaleDateString()}_`,
  ];
  const { frame } = problemCase;

  if (enabled("frame", "framing")) {
    sections.push(
      `## Problem\n\n${frame.problem || "_Not defined yet._"}`,
      `## Current state\n\n${frame.current || "_Not described yet._"}`,
      `## Desired state\n\n${frame.desired || "_Not described yet._"}`,
      `## 5W2H\n\n${[
        ["Who", frame.who],
        ["Where", frame.where],
        ["When", frame.when],
        ["Why", frame.why],
        ["How", frame.how],
        ["How much", frame.howMuch],
      ].map(([label, value]) => `- **${label}:** ${value || "_Not answered yet._"}`).join("\n")}`,
    );
  }

  if (enabled("frame", "scqh")) {
    sections.push(
      `## SCQH framing\n\n- **Situation:** ${problemCase.scqh.situation || "_Not written._"}\n- **Complication:** ${problemCase.scqh.complication || "_Not written._"}\n- **Question:** ${problemCase.scqh.question || "_Not written._"}\n- **Hypothesis:** ${problemCase.scqh.hypothesis || "_Not written._"}`,
    );
  }

  if (enabled("investigate", "evidence")) {
    const evidence = problemCase.evidence.length
      ? problemCase.evidence
          .map((item) => `- **${item.kind}:** ${item.statement}${item.source ? ` (Source: ${item.source})` : ""}`)
          .join("\n")
      : "- No evidence or assumptions recorded yet.";
    const hypotheses = problemCase.hypotheses.length
      ? problemCase.hypotheses
          .map((item) => `- **${item.status}:** ${item.statement}`)
          .join("\n")
      : "- No hypotheses recorded yet.";
    sections.push(`## Evidence and assumptions\n\n${evidence}\n\n## Hypotheses\n\n${hypotheses}`);
  }

  if (enabled("investigate", "issue-tree")) {
    const branches = problemCase.issueTree.branches.length
      ? problemCase.issueTree.branches.map((branch) => `- ${branch}`).join("\n")
      : "_No branches added._";
    sections.push(`## MECE issue tree\n\n**${problemCase.issueTree.question || "Root question not defined"}**\n\n${branches}`);
  }

  if (enabled("investigate", "causality")) {
    const analysis = problemCase.causalAnalysis;
    sections.push(
      `## Causality check\n\n- **Claim:** ${analysis.claim || "_Not written._"}\n- **Potential confounders:** ${analysis.confounders || "_Not written._"}\n- **Directionality:** ${analysis.direction || "_Not written._"}\n- **Possible test:** ${analysis.test || "_Not written._"}`,
    );
  }

  if (enabled("decide", "decision-matrix")) {
    const options = problemCase.options.length
      ? [...problemCase.options]
          .sort((a, b) => optionScore(b, problemCase.criteria) - optionScore(a, problemCase.criteria))
          .map((option) => {
            const scores = problemCase.criteria
              .map((criterion) => `${criterion.name}: ${option.scores[criterion.id] ?? 3}/5 (weight ${criterion.weight})`)
              .join("; ");
            return `- **${option.name}** — weighted score ${optionScore(option, problemCase.criteria).toFixed(1)}/5${scores ? ` (${scores})` : ""}`;
          })
          .join("\n")
      : "- No options compared yet.";
    sections.push(`## Weighted decision matrix\n\n${options}`);
  }

  if (enabled("decide", "pros-cons")) {
    const comparisons = problemCase.options.length
      ? problemCase.options
          .map((option) => `### ${option.name}\n\n**Pros:** ${option.pros || "_None recorded._"}\n\n**Cons:** ${option.cons || "_None recorded._"}`)
          .join("\n\n")
      : "_No options compared yet._";
    sections.push(`## Pros and cons\n\n${comparisons}`);
  }

  if (enabled("decide", "priority-matrix")) {
    const priorities = problemCase.priorityItems.length
      ? problemCase.priorityItems
          .map((item) => `- ${item.name} — impact ${item.impact}/5, effort ${item.effort}/5 (${priorityLabel(item.impact, item.effort)})`)
          .join("\n")
      : "- No priority items recorded.";
    sections.push(`## Impact × effort priorities\n\n${priorities}`);
  }

  if (enabled("decide", "risk-matrix")) {
    const risks = problemCase.riskItems.length
      ? problemCase.riskItems
          .map((item) => `- ${item.name} — likelihood ${item.probability}/5, impact ${item.impact}/5, exposure ${item.probability * item.impact}/25`)
          .join("\n")
      : "- No risks or opportunities recorded.";
    sections.push(`## Impact × probability\n\n${risks}`);
  }

  if (enabled("act", "action-plan")) {
    const actions = problemCase.actions.length
      ? problemCase.actions
          .map((item) => `- [${item.done ? "x" : " "}] ${item.description}${item.owner ? ` — Owner: ${item.owner}` : ""}${item.dueDate ? ` — Due: ${item.dueDate}` : ""}`)
          .join("\n")
      : "- No actions recorded yet.";
    sections.push(`## Action plan\n\n${actions}`);
  }

  if (enabled("act", "raci")) {
    const assignments = problemCase.actions.length
      ? problemCase.actions
          .map((item) => `- **${item.description}**\n  - Responsible: ${item.responsible || "_Unassigned_"}\n  - Accountable: ${item.accountable || "_Unassigned_"}\n  - Consulted: ${item.consulted || "_None_"}\n  - Informed: ${item.informed || "_None_"}`)
          .join("\n")
      : "- No actions to assign yet.";
    sections.push(`## RACI assignments\n\n${assignments}`);
  }

  if (enabled("act", "constraints")) {
    const constraints = problemCase.constraints;
    sections.push(
      `## Constraints prompt\n\n- **Available resources:** ${constraints.resources || "_Not written._"}\n- **Constraint:** ${constraints.constraint || "_Not written._"}\n- **Reframe:** ${constraints.reframe || "_Not written._"}`,
    );
  }

  if (sections.length === 2) sections.push("_No methods are selected for export._");
  return `${sections.join("\n\n")}\n`;
}

function priorityLabel(impact: number, effort: number): string {
  if (impact >= 4 && effort <= 2) return "Quick win";
  if (impact >= 4) return "Plan it";
  if (effort <= 2) return "Fill-in";
  return "Reconsider";
}

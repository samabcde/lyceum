import { useState } from "react";
import type { FormEvent } from "react";
import { makeId, type ProblemCase } from "./model";

type Props = {
  problemCase: ProblemCase;
  updateCase: (updater: (current: ProblemCase) => ProblemCase) => void;
};

function ToolHeader({
  step,
  name,
  title,
  description,
}: {
  step: string;
  name: string;
  title: string;
  description: string;
}) {
  return (
    <div className="panel-heading">
      <div className="panel-step">STEP {step} <span>·</span> {name.toUpperCase()}</div>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function TextAreaField({
  label,
  value,
  placeholder,
  onChange,
  rows = 2,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="tool-field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function ScqhMethod({ problemCase, updateCase }: Props) {
  const fields: {
    key: keyof ProblemCase["scqh"];
    label: string;
    prompt: string;
  }[] = [
    { key: "situation", label: "Situation", prompt: "What is the current context?" },
    { key: "complication", label: "Complication", prompt: "What changed or is getting in the way?" },
    { key: "question", label: "Question", prompt: "What needs to be answered?" },
    { key: "hypothesis", label: "Hypothesis", prompt: "What is a plausible, testable answer?" },
  ];

  return (
    <>
      <ToolHeader
        step="01"
        name="SCQH"
        title="Frame the problem before solving it."
        description="Move from context to a focused question. Treat the hypothesis as something to test, not the final answer."
      />
      <div className="scqh-grid">
        {fields.map((field, index) => (
          <TextAreaField
            key={field.key}
            label={`${String(index + 1).padStart(2, "0")}  ${field.label}`}
            value={problemCase.scqh[field.key]}
            placeholder={field.prompt}
            onChange={(value) => updateCase((current) => ({
              ...current,
              scqh: { ...current.scqh, [field.key]: value },
            }))}
          />
        ))}
      </div>
      <div className="tool-note"><span>↳</span> Keep the hypothesis precise enough that new evidence could support or weaken it.</div>
    </>
  );
}

export function IssueTreeMethod({ problemCase, updateCase }: Props) {
  const [branch, setBranch] = useState("");

  function addBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branch.trim()) return;
    updateCase((current) => ({
      ...current,
      issueTree: {
        ...current.issueTree,
        branches: [...current.issueTree.branches, branch.trim()],
      },
    }));
    setBranch("");
  }

  return (
    <>
      <ToolHeader
        step="02"
        name="MECE ISSUE TREE"
        title="Break the question into useful parts."
        description="Add branches that help explain or answer the root question. Then check for overlap and missing areas."
      />
      <TextAreaField
        label="ROOT QUESTION"
        value={problemCase.issueTree.question}
        placeholder="What are we trying to understand or solve?"
        onChange={(value) => updateCase((current) => ({
          ...current,
          issueTree: { ...current.issueTree, question: value },
        }))}
      />
      <div className="tree-branches">
        <div className="tree-root">
          <span className="tree-marker">?</span>
          <span>{problemCase.issueTree.question || "Your root question will appear here"}</span>
        </div>
        {problemCase.issueTree.branches.map((item, index) => (
          <div className="tree-branch" key={`${index}-${item}`}>
            <span className="tree-stem" />
            <span className="tree-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="tree-branch-name">{item}</span>
            <button type="button" className="remove-button" aria-label={`Remove branch ${item}`} onClick={() => updateCase((current) => ({
              ...current,
              issueTree: {
                ...current.issueTree,
                branches: current.issueTree.branches.filter((_, branchIndex) => branchIndex !== index),
              },
            }))}>×</button>
          </div>
        ))}
      </div>
      <form className="inline-form tool-add-row" onSubmit={addBranch}>
        <input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="Add a cause, component, or option…" />
        <button className="add-button" type="submit" disabled={!branch.trim()}>Add branch</button>
      </form>
      <div className="mece-check">
        <strong>MECE check</strong>
        <span>Are branches distinct from each other?</span>
        <span>Do they cover the important possibilities?</span>
      </div>
    </>
  );
}

export function CausalityMethod({ problemCase, updateCase }: Props) {
  const fields: {
    key: keyof ProblemCase["causalAnalysis"];
    label: string;
    placeholder: string;
  }[] = [
    { key: "claim", label: "The relationship you suspect", placeholder: "When X changes, Y changes…" },
    { key: "confounders", label: "Other things that could affect both", placeholder: "What third factors might explain this pattern?" },
    { key: "direction", label: "Direction of influence", placeholder: "Could Y affect X, or could influence run both ways?" },
    { key: "test", label: "A useful test", placeholder: "What evidence or experiment could distinguish the explanations?" },
  ];

  return (
    <>
      <ToolHeader
        step="02"
        name="CAUSALITY CHECK"
        title="A pattern is a clue, not proof."
        description="Explore confounders and directionality before treating a correlation as cause and effect."
      />
      <div className="causal-grid">
        {fields.map((field) => (
          <TextAreaField
            key={field.key}
            label={field.label}
            value={problemCase.causalAnalysis[field.key]}
            placeholder={field.placeholder}
            onChange={(value) => updateCase((current) => ({
              ...current,
              causalAnalysis: { ...current.causalAnalysis, [field.key]: value },
            }))}
          />
        ))}
      </div>
      <div className="tool-note"><span>!</span> Observational data can show that variables move together. It usually cannot establish why.</div>
    </>
  );
}

export function ProsConsMethod({ problemCase, updateCase }: Props) {
  const [newOption, setNewOption] = useState("");

  function addOption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newOption.trim()) return;
    updateCase((current) => ({
      ...current,
      options: [...current.options, {
        id: makeId(),
        name: newOption.trim(),
        scores: Object.fromEntries(current.criteria.map((criterion) => [criterion.id, 3])),
        pros: "",
        cons: "",
      }],
    }));
    setNewOption("");
  }

  function updateOption(id: string, field: "pros" | "cons", value: string) {
    updateCase((current) => ({
      ...current,
      options: current.options.map((option) => option.id === id ? { ...option, [field]: value } : option),
    }));
  }

  return (
    <>
      <ToolHeader
        step="03"
        name="PROS AND CONS"
        title="See the upside and the tradeoffs."
        description="List what each option makes better and what it might cost. Consider the same questions for every option."
      />
      {problemCase.options.length === 0 ? (
        <div className="empty-note">Add options here to start comparing them.</div>
      ) : (
        <div className="pros-cons-list">
          {problemCase.options.map((option, index) => (
            <section className="pros-cons-card" key={option.id}>
              <div className="pros-cons-heading"><span>{String(index + 1).padStart(2, "0")}</span><strong>{option.name}</strong></div>
              <div className="pros-cons-grid">
                <TextAreaField
                  label="PROS"
                  value={option.pros}
                  placeholder="What improves? What value does this create?"
                  onChange={(value) => updateOption(option.id, "pros", value)}
                />
                <TextAreaField
                  label="CONS"
                  value={option.cons}
                  placeholder="What could go wrong? What does it cost or rule out?"
                  onChange={(value) => updateOption(option.id, "cons", value)}
                />
              </div>
            </section>
          ))}
        </div>
      )}
      <form className="inline-form tool-add-row" onSubmit={addOption}>
        <input value={newOption} onChange={(event) => setNewOption(event.target.value)} placeholder="Add an option to compare…" />
        <button className="add-button" type="submit" disabled={!newOption.trim()}>Add option</button>
      </form>
      <div className="tool-note"><span>✳</span> A long list is not automatically better. Consider which tradeoffs matter most to the people affected.</div>
    </>
  );
}

export function PriorityMatrixMethod({ problemCase, updateCase }: Props) {
  const [name, setName] = useState("");

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    updateCase((current) => ({
      ...current,
      priorityItems: [...current.priorityItems, {
        id: makeId(),
        name: name.trim(),
        impact: 3,
        effort: 3,
      }],
    }));
    setName("");
  }

  function updateItem(id: string, field: "impact" | "effort", value: number) {
    updateCase((current) => ({
      ...current,
      priorityItems: current.priorityItems.map((item) => item.id === id ? { ...item, [field]: clamp(value, 1, 5) } : item),
    }));
  }

  const ranked = [...problemCase.priorityItems].sort((a, b) => (b.impact - b.effort) - (a.impact - a.effort));

  return (
    <>
      <ToolHeader
        step="03"
        name="IMPACT × EFFORT"
        title="Find the high-impact, low-effort moves."
        description="Rate each action from 1 to 5. This quick matrix helps identify good first moves—not the only moves worth doing."
      />
      {ranked.length === 0 ? (
        <div className="empty-note">Add actions or options you want to prioritize.</div>
      ) : (
        <div className="priority-list">
          <div className="priority-head"><span>ITEM</span><span>IMPACT</span><span>EFFORT</span><span>READ</span><span /></div>
          {ranked.map((item) => (
            <div className="priority-row" key={item.id}>
              <strong>{item.name}</strong>
              <NumberSelect label={`${item.name} impact`} value={item.impact} onChange={(value) => updateItem(item.id, "impact", value)} />
              <NumberSelect label={`${item.name} effort`} value={item.effort} onChange={(value) => updateItem(item.id, "effort", value)} />
              <span className={`priority-result ${item.impact >= 4 && item.effort <= 2 ? "quick-win" : ""}`}>{priorityLabel(item.impact, item.effort)}</span>
              <button type="button" className="remove-button" aria-label={`Remove ${item.name}`} onClick={() => updateCase((current) => ({ ...current, priorityItems: current.priorityItems.filter((entry) => entry.id !== item.id) }))}>×</button>
            </div>
          ))}
        </div>
      )}
      <form className="inline-form tool-add-row" onSubmit={addItem}>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Add an action or option…" />
        <button className="add-button" type="submit" disabled={!name.trim()}>Add item</button>
      </form>
      <div className="matrix-legend"><span>LOW EFFORT · HIGH IMPACT</span><strong>Often a useful place to start ↗</strong></div>
    </>
  );
}

export function RiskMatrixMethod({ problemCase, updateCase }: Props) {
  const [name, setName] = useState("");

  function addRisk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    updateCase((current) => ({
      ...current,
      riskItems: [...current.riskItems, {
        id: makeId(),
        name: name.trim(),
        probability: 3,
        impact: 3,
      }],
    }));
    setName("");
  }

  function updateRisk(id: string, field: "probability" | "impact", value: number) {
    updateCase((current) => ({
      ...current,
      riskItems: current.riskItems.map((item) => item.id === id ? { ...item, [field]: clamp(value, 1, 5) } : item),
    }));
  }

  return (
    <>
      <ToolHeader
        step="03"
        name="IMPACT × PROBABILITY"
        title="Consider what might happen—and how much it matters."
        description="Use this for risks or opportunities. The score is a simple prioritization signal, not a precise forecast."
      />
      {problemCase.riskItems.length === 0 ? (
        <div className="empty-note">Add a risk or opportunity to assess.</div>
      ) : (
        <div className="risk-list">
          <div className="priority-head"><span>RISK OR OPPORTUNITY</span><span>LIKELIHOOD</span><span>IMPACT</span><span>EXPOSURE</span><span /></div>
          {[...problemCase.riskItems].sort((a, b) => b.probability * b.impact - a.probability * a.impact).map((item) => (
            <div className="priority-row" key={item.id}>
              <strong>{item.name}</strong>
              <NumberSelect label={`${item.name} likelihood`} value={item.probability} onChange={(value) => updateRisk(item.id, "probability", value)} />
              <NumberSelect label={`${item.name} impact`} value={item.impact} onChange={(value) => updateRisk(item.id, "impact", value)} />
              <span className="exposure-score">{item.probability * item.impact}<small>/ 25</small></span>
              <button type="button" className="remove-button" aria-label={`Remove ${item.name}`} onClick={() => updateCase((current) => ({ ...current, riskItems: current.riskItems.filter((entry) => entry.id !== item.id) }))}>×</button>
            </div>
          ))}
        </div>
      )}
      <form className="inline-form tool-add-row" onSubmit={addRisk}>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Add a risk or opportunity…" />
        <button className="add-button" type="submit" disabled={!name.trim()}>Add item</button>
      </form>
      <div className="tool-note"><span>↗</span> Decide whether to reduce, accept, transfer, or actively pursue each high-priority item.</div>
    </>
  );
}

export function RacIMethod({ problemCase, updateCase }: Props) {
  const roles: { key: "responsible" | "accountable" | "consulted" | "informed"; label: string }[] = [
    { key: "responsible", label: "R · Responsible" },
    { key: "accountable", label: "A · Accountable" },
    { key: "consulted", label: "C · Consulted" },
    { key: "informed", label: "I · Informed" },
  ];

  return (
    <>
      <ToolHeader
        step="04"
        name="RACI"
        title="Make ownership clear before work begins."
        description="RACI assigns roles to each action. Aim for at least one Responsible and exactly one Accountable person per task."
      />
      {problemCase.actions.length === 0 ? (
        <div className="empty-note">Add at least one task in the Action plan method first. Your tasks will appear here.</div>
      ) : (
        <div className="raci-list">
          {problemCase.actions.map((action) => (
            <section className="raci-action" key={action.id}>
              <strong>{action.description}</strong>
              <div className="raci-grid">
                {roles.map((role) => (
                  <label key={role.key}>
                    <span>{role.label}</span>
                    <input
                      value={action[role.key]}
                      placeholder="Name or team"
                      onChange={(event) => updateCase((current) => ({
                        ...current,
                        actions: current.actions.map((item) => item.id === action.id
                          ? { ...item, [role.key]: event.target.value }
                          : item),
                      }))}
                    />
                  </label>
                ))}
              </div>
              {!action.accountable.trim() && <small className="raci-warning">Choose one accountable owner for this task.</small>}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export function ConstraintsMethod({ problemCase, updateCase }: Props) {
  const fields: {
    key: keyof ProblemCase["constraints"];
    label: string;
    placeholder: string;
  }[] = [
    { key: "resources", label: "What resources do you already have?", placeholder: "People, tools, time, knowledge, relationships…" },
    { key: "constraint", label: "What constraint should you work within?", placeholder: "Budget, time, access, scope, or another real limit…" },
    { key: "reframe", label: "What could you try because of that constraint?", placeholder: "How might you use what is available in a different way?" },
  ];

  return (
    <>
      <ToolHeader
        step="04"
        name="CONSTRAINTS"
        title="Use limits to make room for a different idea."
        description="A real constraint can help focus creative effort on what is possible with the resources at hand."
      />
      <div className="causal-grid">
        {fields.map((field) => (
          <TextAreaField
            key={field.key}
            label={field.label}
            value={problemCase.constraints[field.key]}
            placeholder={field.placeholder}
            onChange={(value) => updateCase((current) => ({
              ...current,
              constraints: { ...current.constraints, [field.key]: value },
            }))}
          />
        ))}
      </div>
    </>
  );
}

function NumberSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <select aria-label={label} className="number-select" value={value} onChange={(event) => onChange(Number(event.target.value))}>
      {[1, 2, 3, 4, 5].map((score) => <option value={score} key={score}>{score}</option>)}
    </select>
  );
}

function priorityLabel(impact: number, effort: number): string {
  if (impact >= 4 && effort <= 2) return "Quick win";
  if (impact >= 4) return "Plan it";
  if (effort <= 2) return "Fill-in";
  return "Reconsider";
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

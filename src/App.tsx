import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  initialCase,
  loadCase,
  makeId,
  methodsByStage,
  optionScore,
  saveCase,
  type ActionItem,
  type EvidenceKind,
  type HypothesisStatus,
  type MethodId,
  type ProblemCase,
  type Stage,
} from "./model";
import { toMarkdown } from "./export";
import {
  CausalityMethod,
  ConstraintsMethod,
  IssueTreeMethod,
  PriorityMatrixMethod,
  ProsConsMethod,
  RacIMethod,
  RiskMatrixMethod,
  ScqhMethod,
} from "./ExtraMethods";

const stages: { id: Stage; number: string; label: string; hint: string }[] = [
  { id: "frame", number: "01", label: "Frame", hint: "Get clear on the problem" },
  { id: "investigate", number: "02", label: "Investigate", hint: "Examine what you know" },
  { id: "decide", number: "03", label: "Decide", hint: "Compare possible paths" },
  { id: "act", number: "04", label: "Act", hint: "Turn a choice into action" },
];

const questionFields: {
  key: keyof ProblemCase["frame"];
  label: string;
  prompt: string;
}[] = [
  { key: "who", label: "Who", prompt: "Who is affected or involved?" },
  { key: "where", label: "Where", prompt: "Where does it happen?" },
  { key: "when", label: "When", prompt: "When did it start? How often?" },
  { key: "why", label: "Why", prompt: "Why does it matter?" },
  { key: "how", label: "How", prompt: "What might help solve it?" },
  { key: "howMuch", label: "How much", prompt: "What is the scale or cost?" },
];

function App() {
  const [problemCase, setProblemCase] = useState<ProblemCase>(loadCase);
  const [stage, setStage] = useState<Stage>("frame");
  const [activeMethods, setActiveMethods] = useState<Record<Stage, MethodId>>({
    frame: "framing",
    investigate: "evidence",
    decide: "decision-matrix",
    act: "action-plan",
  });
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");

  useEffect(() => {
    setSaveState("saving");
    const timeout = window.setTimeout(() => {
      setSaveState(saveCase(problemCase) ? "saved" : "error");
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [problemCase]);

  const progress = useMemo(() => {
    const checks = [
      Boolean(problemCase.frame.problem.trim()),
      Boolean(problemCase.frame.current.trim()),
      Boolean(problemCase.frame.desired.trim()),
      problemCase.evidence.length > 0,
      problemCase.hypotheses.length > 0,
      problemCase.options.length > 0,
      problemCase.actions.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [problemCase]);

  function updateCase(updater: (current: ProblemCase) => ProblemCase) {
    setProblemCase((current) => ({
      ...updater(current),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateFrame(
    key: keyof ProblemCase["frame"],
    value: string,
  ) {
    updateCase((current) => ({
      ...current,
      frame: { ...current.frame, [key]: value },
    }));
  }

  function setActiveMethod(forStage: Stage, method: MethodId) {
    setActiveMethods((current) => ({ ...current, [forStage]: method }));
  }

  function advance() {
    const index = stages.findIndex((item) => item.id === stage);
    if (index < stages.length - 1) setStage(stages[index + 1].id);
  }

  function goBack() {
    const index = stages.findIndex((item) => item.id === stage);
    if (index > 0) setStage(stages[index - 1].id);
  }

  function startFresh() {
    if (
      window.confirm(
        "Start a fresh problem? This replaces the current case saved in this browser.",
      )
    ) {
      updateCase(() => ({
        ...initialCase,
        title: "Untitled problem",
        updatedAt: new Date().toISOString(),
        frame: {
          problem: "",
          current: "",
          desired: "",
          who: "",
          where: "",
          when: "",
          why: "",
          how: "",
          howMuch: "",
        },
        evidence: [],
        hypotheses: [],
        options: [],
        actions: [],
      }));
      setStage("frame");
    }
  }

  function exportMarkdown() {
    const blob = new Blob([toMarkdown(problemCase)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename =
      problemCase.title
        .trim()
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || "lyceum-problem";
    link.href = url;
    link.download = `${filename}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Lyceum home">
          <span className="brand-mark">L</span>
          <span className="brand-name">lyceum</span>
        </a>

        <div className="sidebar-label">YOUR SPACE</div>
        <button className="side-link selected" type="button">
          <span className="side-icon">◈</span>
          <span>Thinking room</span>
        </button>
        <button className="side-link" type="button" onClick={startFresh}>
          <span className="side-icon">＋</span>
          <span>New problem</span>
        </button>

        <div className="sidebar-divider" />
        <div className="sidebar-label">IN THIS CASE</div>
        <div className="case-mini">
          <span className="mini-dot" />
          <span>{problemCase.title}</span>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <span className="privacy-icon">⌂</span>
            <div>
              <strong>Your thinking stays yours</strong>
              <p>This case is saved only in this browser.</p>
            </div>
          </div>
          <div className="profile-row">
            <span className="avatar">Y</span>
            <span className="profile-name">Your workspace</span>
            <span className="profile-more">···</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>THINKING ROOM</span>
            <span className="crumb-slash">/</span>
            <span className="crumb-current">ACTIVE PROBLEM</span>
          </div>
          <div className="save-state">
            <span className={`save-dot ${saveState === "saved" ? "is-saved" : saveState === "error" ? "has-error" : ""}`} />
            {saveState === "saved" ? "Saved locally" : saveState === "error" ? "Local save unavailable" : "Saving…"}
            <button type="button" className="export-button" title="Export only methods currently selected in this case" onClick={exportMarkdown}>Export .md <span>↓</span></button>
          </div>
        </header>

        <div className="content-wrap">
          <section className="page-intro">
            <div className="eyebrow"><span className="eyebrow-line" /> A LITTLE MORE CLARITY, STEP BY STEP</div>
            <div className="intro-row">
              <div>
                <h1>Think it through.</h1>
                <p className="intro-copy">
                  A quiet place to untangle a problem, weigh your options, and choose a next step.
                </p>
              </div>
              <div className="progress-card">
                <div className="progress-top"><span>CASE PROGRESS</span><strong>{progress}%</strong></div>
                <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
                <div className="progress-caption">A useful thought is a work in progress.</div>
              </div>
            </div>
          </section>

          <section className="case-heading">
            <div className="case-title-wrap">
              <span className="case-kicker">WORKING THROUGH</span>
              <input
                className="case-title"
                aria-label="Problem title"
                value={problemCase.title}
                onChange={(event) =>
                  updateCase((current) => ({ ...current, title: event.target.value }))
                }
              />
            </div>
            <div className="case-actions">
              <span className="draft-badge"><span /> IN PROGRESS</span>
              <button className="quiet-button" type="button" onClick={startFresh}>Start fresh <span>↗</span></button>
            </div>
          </section>

          <nav className="stepper" aria-label="Problem-solving steps">
            {stages.map((item, index) => {
              const active = item.id === stage;
              const complete = stages.findIndex((step) => step.id === stage) > index;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`step-tab ${active ? "active" : ""} ${complete ? "complete" : ""}`}
                  onClick={() => setStage(item.id)}
                  aria-current={active ? "step" : undefined}
                >
                  <span className="step-number">{complete ? "✓" : item.number}</span>
                  <span className="step-text">
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </span>
                  {index < stages.length - 1 && <span className="step-connector" />}
                </button>
              );
            })}
          </nav>

          <div className="work-area">
            <section className="stage-panel">
                      <StageWorkspace
                        stage={stage}
                        problemCase={problemCase}
                        activeMethod={activeMethods[stage]}
                        updateCase={updateCase}
                        updateFrame={updateFrame}
                        onSelectMethod={(method) => setActiveMethod(stage, method)}
                      />
              <div className="stage-footer">
                <span className="footer-note"><span className="footer-spark">✳</span> You don’t need perfect answers. Just honest ones.</span>
                <div className="footer-buttons">
                  {stage !== "frame" && <button className="back-button" type="button" onClick={goBack}>← Back</button>}
                  {stage !== "act" && <button className="next-button" type="button" onClick={advance}>Continue <span>→</span></button>}
                </div>
              </div>
            </section>

            <aside className="prompt-rail">
              <div className="rail-card thought-card">
                <div className="rail-heading"><span className="rail-star">✳</span><span>A THOUGHT TO KEEP</span></div>
                <p>{stage === "frame"
                  ? "A problem is a gap between where things are and where you want them to be."
                  : stage === "investigate"
                    ? "An assumption is a starting point for inquiry—not a fact. Keep the two separate."
                    : stage === "decide"
                      ? "A score can make tradeoffs visible. It can’t make your values disappear."
                      : "A decision becomes real when someone owns the next step."}</p>
                <span className="thought-source">A useful question, not a rule.</span>
              </div>
              <div className="rail-card method-card">
                <div className="rail-heading"><span className="method-symbol">↗</span><span>THE METHOD</span></div>
                <p>Make your thinking visible. Then give it room to change.</p>
                <div className="method-pills">
                  <span>Curiosity</span><span>Evidence</span><span>Reflection</span>
                </div>
              </div>
              <div className="rail-quote">
                <span className="quote-mark">“</span>
                <p>The important thing is not to stop questioning.</p>
                <span>KEEP THE QUESTION OPEN</span>
              </div>
            </aside>
          </div>
          <footer className="page-footer">
            <span>LYCEUM <i>·</i> THINKING, MADE VISIBLE</span>
            <span>NO ACCOUNT. NO CLOUD. JUST YOUR WORK.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function StageWorkspace({
  stage,
  problemCase,
  activeMethod,
  updateCase,
  updateFrame,
  onSelectMethod,
}: {
  stage: Stage;
  problemCase: ProblemCase;
  activeMethod: MethodId;
  updateCase: (updater: (current: ProblemCase) => ProblemCase) => void;
  updateFrame: (key: keyof ProblemCase["frame"], value: string) => void;
  onSelectMethod: (method: MethodId) => void;
}) {
  const methods = methodsByStage[stage];
  const selected = problemCase.selectedMethods[stage];
  const currentMethod = selected.includes(activeMethod)
    ? activeMethod
    : selected[0];
  const available = methods.filter((method) => !selected.includes(method.id));

  function addMethod(id: string) {
    const method = available.find((item) => item.id === id);
    if (!method) return;
    updateCase((current) => ({
      ...current,
      selectedMethods: {
        ...current.selectedMethods,
        [stage]: [...current.selectedMethods[stage], method.id],
      },
    }));
    onSelectMethod(method.id);
  }

  function removeMethod(id: MethodId) {
    const next = selected.filter((method) => method !== id);
    updateCase((current) => ({
      ...current,
      selectedMethods: {
        ...current.selectedMethods,
        [stage]: next,
      },
    }));
    if (currentMethod === id && next[0]) onSelectMethod(next[0]);
  }

  return (
    <>
      <div className="method-toolbar">
        <div className="method-toolbar-title">METHODS FOR THIS STEP</div>
        <div className="method-picker-row">
          <div className="method-tabs">
            {selected.map((id) => {
              const method = methods.find((item) => item.id === id);
              if (!method) return null;
              return (
                <div className={`method-tab-wrap ${currentMethod === id ? "active" : ""}`} key={id}>
                  <button
                    className="method-tab"
                    type="button"
                    aria-pressed={currentMethod === id}
                    onClick={() => onSelectMethod(id)}
                  >
                    {method.label}
                  </button>
                  <button
                    className="method-remove"
                    type="button"
                    aria-label={`Remove ${method.label}`}
                    title={`Remove ${method.label} from this step`}
                    onClick={() => removeMethod(id)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
          <select
            className="method-add-select"
            aria-label="Add a method to this step"
            value=""
            onChange={(event) => addMethod(event.target.value)}
          >
            <option value="">+ Add a method</option>
            {available.map((method) => (
              <option key={method.id} value={method.id}>{method.label}</option>
            ))}
          </select>
        </div>
      </div>
      {currentMethod === "framing" && <FrameStage problemCase={problemCase} updateFrame={updateFrame} />}
      {currentMethod === "scqh" && <ScqhMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "evidence" && <InvestigateStage problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "issue-tree" && <IssueTreeMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "causality" && <CausalityMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "decision-matrix" && <DecideStage problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "pros-cons" && <ProsConsMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "priority-matrix" && <PriorityMatrixMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "risk-matrix" && <RiskMatrixMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "action-plan" && <ActStage problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "raci" && <RacIMethod problemCase={problemCase} updateCase={updateCase} />}
      {currentMethod === "constraints" && <ConstraintsMethod problemCase={problemCase} updateCase={updateCase} />}
      {!currentMethod && (
        <div className="method-empty">
          <span>✳</span>
          <h2>Choose how you want to work this step.</h2>
          <p>Add one or more methods. Your notes stay saved if you remove a method and add it again later.</p>
        </div>
      )}
    </>
  );
}

function FrameStage({
  problemCase,
  updateFrame,
}: {
  problemCase: ProblemCase;
  updateFrame: (key: keyof ProblemCase["frame"], value: string) => void;
}) {
  return (
    <>
      <div className="panel-heading">
        <div className="panel-step">STEP 01 <span>·</span> FRAME</div>
        <h2>Start with what’s actually happening.</h2>
        <p>Before fixing anything, make the current situation and the one you want easier to see.</p>
      </div>
      <div className="form-section">
        <label className="field-label" htmlFor="problem">What problem are you trying to solve?</label>
        <textarea
          id="problem"
          className="large-input"
          rows={2}
          placeholder="Describe the issue in a sentence or two…"
          value={problemCase.frame.problem}
          onChange={(event) => updateFrame("problem", event.target.value)}
        />
        <div className="field-hint">Try to describe the issue, not your preferred solution.</div>
      </div>
      <div className="state-section-heading">
        <div>
          <h3>The gap between today and better</h3>
          <p>These two fields are editable and define the change you want to make.</p>
        </div>
        <span>PROBLEM GAP</span>
      </div>
      <div className="state-grid">
        <label className="state-card current" htmlFor="current-state">
          <span className="state-label"><span className="state-dot" /> Current state</span>
          <span className="state-field-hint">What is happening today?</span>
          <textarea
            id="current-state"
            aria-label="Current state"
            rows={3}
            placeholder="Describe what is true now…"
            value={problemCase.frame.current}
            onChange={(event) => updateFrame("current", event.target.value)}
          />
        </label>
        <div className="gap-arrow">→</div>
        <label className="state-card desired" htmlFor="desired-state">
          <span className="state-label"><span className="state-dot" /> Desired state</span>
          <span className="state-field-hint">What would better look like?</span>
          <textarea
            id="desired-state"
            aria-label="Desired state"
            rows={3}
            placeholder="Describe the outcome you want…"
            value={problemCase.frame.desired}
            onChange={(event) => updateFrame("desired", event.target.value)}
          />
        </label>
      </div>
      <div className="section-rule"><span>ZOOM OUT WITH 5W2H</span></div>
      <div className="question-grid">
        {questionFields.map((field) => (
          <label className="question-field" key={field.key}>
            <span>{field.label}</span>
            <input
              placeholder={field.prompt}
              value={problemCase.frame[field.key]}
              onChange={(event) => updateFrame(field.key, event.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="scqh-callout">
        <span className="callout-icon">↳</span>
        <div><strong>One more framing thought</strong><p>What question, if answered, would move this problem forward?</p></div>
      </div>
    </>
  );
}

function InvestigateStage({
  problemCase,
  updateCase,
}: {
  problemCase: ProblemCase;
  updateCase: (updater: (current: ProblemCase) => ProblemCase) => void;
}) {
  const [newEvidence, setNewEvidence] = useState("");
  const [newEvidenceSource, setNewEvidenceSource] = useState("");
  const [evidenceKind, setEvidenceKind] = useState<EvidenceKind>("Fact");
  const [newHypothesis, setNewHypothesis] = useState("");

  function addEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newEvidence.trim()) return;
    updateCase((current) => ({
      ...current,
      evidence: [...current.evidence, {
        id: makeId(),
        statement: newEvidence.trim(),
        kind: evidenceKind,
        source: newEvidenceSource.trim(),
      }],
    }));
    setNewEvidence("");
    setNewEvidenceSource("");
  }

  function addHypothesis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newHypothesis.trim()) return;
    updateCase((current) => ({
      ...current,
      hypotheses: [...current.hypotheses, {
        id: makeId(),
        statement: newHypothesis.trim(),
        status: "Untested",
      }],
    }));
    setNewHypothesis("");
  }

  return (
    <>
      <div className="panel-heading">
        <div className="panel-step">STEP 02 <span>·</span> INVESTIGATE</div>
        <h2>Separate what you know from what you think.</h2>
        <p>Write down the evidence, then make your explanations testable. It’s okay not to know yet.</p>
      </div>
      <div className="investigate-summary">
        <div><strong>{problemCase.evidence.filter((item) => item.kind === "Fact").length}</strong><span>facts</span></div>
        <div><strong>{problemCase.evidence.filter((item) => item.kind === "Assumption").length}</strong><span>assumptions</span></div>
        <div><strong>{problemCase.hypotheses.length}</strong><span>hypotheses</span></div>
      </div>
      <div className="subsection-title"><span className="subsection-number">A</span><div><h3>Evidence and assumptions</h3><p>What do you have that supports—or challenges—your view?</p></div></div>
      <div className="evidence-list">
        {problemCase.evidence.length === 0 ? (
          <div className="empty-note">Nothing recorded yet. Start with one thing you have observed or assumed.</div>
        ) : problemCase.evidence.map((item) => (
          <article className="evidence-item" key={item.id}>
            <span className={`kind-chip ${item.kind === "Fact" ? "fact" : "assumption"}`}>{item.kind}</span>
            <div className="evidence-copy"><p>{item.statement}</p>{item.source && <small>Source: {item.source}</small>}</div>
            <button type="button" className="remove-button" aria-label="Remove evidence" onClick={() => updateCase((current) => ({ ...current, evidence: current.evidence.filter((evidence) => evidence.id !== item.id) }))}>×</button>
          </article>
        ))}
      </div>
      <form className="inline-form evidence-form" onSubmit={addEvidence}>
        <div className="inline-form-row">
          <select aria-label="Evidence type" value={evidenceKind} onChange={(event) => setEvidenceKind(event.target.value as EvidenceKind)}>
            <option>Fact</option><option>Assumption</option>
          </select>
          <input value={newEvidence} onChange={(event) => setNewEvidence(event.target.value)} placeholder="Add an observation, data point, or assumption…" />
          <button type="submit" className="add-button" disabled={!newEvidence.trim()}>Add</button>
        </div>
        <input className="source-input" value={newEvidenceSource} onChange={(event) => setNewEvidenceSource(event.target.value)} placeholder="Source or where this came from (optional)" />
      </form>

      <div className="section-rule"><span>FROM EVIDENCE TO EXPLANATION</span></div>
      <div className="subsection-title"><span className="subsection-number">B</span><div><h3>What might be causing it?</h3><p>Hypotheses are possibilities to test, not conclusions.</p></div></div>
      <div className="hypothesis-list">
        {problemCase.hypotheses.length === 0 ? (
          <div className="empty-note">No hypotheses yet. What could explain the gap between the current and desired states?</div>
        ) : problemCase.hypotheses.map((item) => (
          <article className="hypothesis-item" key={item.id}>
            <span className="hypothesis-mark">?</span>
            <p>{item.statement}</p>
            <select aria-label="Hypothesis status" value={item.status} onChange={(event) => updateCase((current) => ({ ...current, hypotheses: current.hypotheses.map((hypothesis) => hypothesis.id === item.id ? { ...hypothesis, status: event.target.value as HypothesisStatus } : hypothesis) }))}>
              <option>Untested</option><option>Supported</option><option>Weakened</option>
            </select>
            <button type="button" className="remove-button" aria-label="Remove hypothesis" onClick={() => updateCase((current) => ({ ...current, hypotheses: current.hypotheses.filter((hypothesis) => hypothesis.id !== item.id) }))}>×</button>
          </article>
        ))}
      </div>
      <form className="inline-form hypothesis-form" onSubmit={addHypothesis}>
        <input value={newHypothesis} onChange={(event) => setNewHypothesis(event.target.value)} placeholder="I think this might be happening because…" />
        <button type="submit" className="add-button" disabled={!newHypothesis.trim()}>Add hypothesis</button>
      </form>
    </>
  );
}

function DecideStage({
  problemCase,
  updateCase,
}: {
  problemCase: ProblemCase;
  updateCase: (updater: (current: ProblemCase) => ProblemCase) => void;
}) {
  const [newOption, setNewOption] = useState("");
  const [newCriterion, setNewCriterion] = useState("");
  const rankedOptions = [...problemCase.options].sort((a, b) => optionScore(b, problemCase.criteria) - optionScore(a, problemCase.criteria));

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

  function addCriterion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newCriterion.trim()) return;
    const id = makeId();
    updateCase((current) => ({
      ...current,
      criteria: [...current.criteria, { id, name: newCriterion.trim(), weight: 3 }],
      options: current.options.map((option) => ({ ...option, scores: { ...option.scores, [id]: 3 } })),
    }));
    setNewCriterion("");
  }

  return (
    <>
      <div className="panel-heading">
        <div className="panel-step">STEP 03 <span>·</span> DECIDE</div>
        <h2>Make the tradeoffs visible.</h2>
        <p>Compare a few real options against what matters to you. The scores are a prompt for judgment, not a verdict.</p>
      </div>
      <div className="decision-note"><span>✳</span><p>Choose criteria that reflect your priorities. Increase the weight for what matters more. Score each option from 1 (low) to 5 (high).</p></div>
      {problemCase.options.length > 0 ? (
        <div className="matrix-wrap">
          <table className="decision-matrix">
            <thead>
              <tr>
                <th className="option-head">OPTION</th>
                {problemCase.criteria.map((criterion) => (
                  <th key={criterion.id}>
                    <span>{criterion.name}</span>
                    <label className="weight-label">WEIGHT <input aria-label={`${criterion.name} weight`} type="number" min="1" max="5" value={criterion.weight} onChange={(event) => updateCase((current) => ({ ...current, criteria: current.criteria.map((item) => item.id === criterion.id ? { ...item, weight: clamp(Number(event.target.value), 1, 5) } : item) }))} /></label>
                  </th>
                ))}
                <th className="total-head">WEIGHTED<br />SCORE</th>
                <th aria-label="Remove option" />
              </tr>
            </thead>
            <tbody>
              {rankedOptions.map((option, index) => (
                <tr key={option.id}>
                  <td className="option-name"><span className="rank-number">0{index + 1}</span>{option.name}{index === 0 && <span className="leading-tag">LEADING</span>}</td>
                  {problemCase.criteria.map((criterion) => (
                    <td key={criterion.id}>
                      <input className="score-input" aria-label={`${option.name}, ${criterion.name} score`} type="number" min="1" max="5" value={option.scores[criterion.id] ?? 3} onChange={(event) => updateCase((current) => ({ ...current, options: current.options.map((item) => item.id === option.id ? { ...item, scores: { ...item.scores, [criterion.id]: clamp(Number(event.target.value), 1, 5) } } : item) }))} />
                    </td>
                  ))}
                  <td className="weighted-score">{optionScore(option, problemCase.criteria).toFixed(1)}<small>/ 5</small></td>
                  <td><button className="remove-button" type="button" aria-label="Remove option" onClick={() => updateCase((current) => ({ ...current, options: current.options.filter((item) => item.id !== option.id) }))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-note matrix-empty">Add a couple of possible paths to compare them against what matters.</div>
      )}
      <form className="inline-form option-form" onSubmit={addOption}>
        <input value={newOption} onChange={(event) => setNewOption(event.target.value)} placeholder="Add a possible option…" />
        <button className="add-button" type="submit" disabled={!newOption.trim()}>Add option</button>
      </form>
      <div className="criteria-row">
        <span className="criteria-caption">YOUR CRITERIA</span>
        <div className="criteria-chips">{problemCase.criteria.map((criterion) => <span key={criterion.id}>{criterion.name}<button type="button" aria-label={`Remove ${criterion.name} criterion`} onClick={() => updateCase((current) => ({ ...current, criteria: current.criteria.filter((item) => item.id !== criterion.id), options: current.options.map((option) => { const scores = { ...option.scores }; delete scores[criterion.id]; return { ...option, scores }; }) }))}>×</button></span>)}</div>
        <form className="criterion-form" onSubmit={addCriterion}>
          <input value={newCriterion} onChange={(event) => setNewCriterion(event.target.value)} placeholder="Add a criterion…" />
          <button type="submit" aria-label="Add criterion" disabled={!newCriterion.trim()}>+</button>
        </form>
      </div>
      {rankedOptions[0] && (
        <div className="recommendation-card">
          <div className="recommendation-icon">↗</div>
          <div><span>HIGHEST SCORE RIGHT NOW</span><strong>{rankedOptions[0].name}</strong><p>Pause here: does this fit your judgment, and what might the scores be missing?</p></div>
          <span className="recommendation-score">{optionScore(rankedOptions[0], problemCase.criteria).toFixed(1)}<small>/ 5</small></span>
        </div>
      )}
    </>
  );
}

function ActStage({
  problemCase,
  updateCase,
}: {
  problemCase: ProblemCase;
  updateCase: (updater: (current: ProblemCase) => ProblemCase) => void;
}) {
  const [description, setDescription] = useState("");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState("");
  const leading = [...problemCase.options].sort((a, b) => optionScore(b, problemCase.criteria) - optionScore(a, problemCase.criteria))[0];

  function addAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim()) return;
    const action: ActionItem = {
      id: makeId(),
      description: description.trim(),
      owner: owner.trim(),
      dueDate,
      done: false,
      responsible: owner.trim(),
      accountable: "",
      consulted: "",
      informed: "",
    };
    updateCase((current) => ({ ...current, actions: [...current.actions, action] }));
    setDescription("");
    setOwner("");
    setDueDate("");
  }

  return (
    <>
      <div className="panel-heading">
        <div className="panel-step">STEP 04 <span>·</span> ACT</div>
        <h2>Give your decision a next step.</h2>
        <p>A small, owned action beats a perfect plan that never starts. Decide what you’ll learn as you go.</p>
      </div>
      <div className="action-overview">
        <div className="action-decision">
          <span className="state-label"><span className="state-dot" /> CURRENT LEADING OPTION</span>
          <strong>{leading?.name ?? "No option chosen yet"}</strong>
          <p>{leading ? "The matrix points here based on your current scores. It’s still your call." : "Add and compare options in the Decide step, or write your own next move below."}</p>
        </div>
        <div className="action-meter"><strong>{problemCase.actions.filter((action) => action.done).length}<span> / </span>{problemCase.actions.length}</strong><small>STEPS COMPLETE</small></div>
      </div>
      <div className="subsection-title"><span className="subsection-number">→</span><div><h3>First actions</h3><p>Make the next move clear: who, what, and by when.</p></div></div>
      <div className="action-list">
        {problemCase.actions.length === 0 ? (
          <div className="empty-note">Your action plan is empty. What is one small step that would test your thinking?</div>
        ) : problemCase.actions.map((action) => (
          <article className={`action-item ${action.done ? "done" : ""}`} key={action.id}>
            <button className="check-button" type="button" aria-label={action.done ? "Mark incomplete" : "Mark complete"} onClick={() => updateCase((current) => ({ ...current, actions: current.actions.map((item) => item.id === action.id ? { ...item, done: !item.done } : item) }))}>{action.done ? "✓" : ""}</button>
            <div className="action-copy"><strong>{action.description}</strong><span>{action.owner || "Owner not set"}{action.dueDate && ` · Due ${formatDate(action.dueDate)}`}</span></div>
            <button className="remove-button" type="button" aria-label="Remove action" onClick={() => updateCase((current) => ({ ...current, actions: current.actions.filter((item) => item.id !== action.id) }))}>×</button>
          </article>
        ))}
      </div>
      <form className="action-form" onSubmit={addAction}>
        <label className="field-label" htmlFor="next-action">Add an action</label>
        <input id="next-action" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is the next concrete step?" />
        <div className="action-form-bottom">
          <input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder="Who owns it?" />
          <label className="date-field"><span>DUE</span><input aria-label="Due date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
          <button className="add-button" type="submit" disabled={!description.trim()}>Add to plan</button>
        </div>
      </form>
      <div className="review-callout"><span>↻</span><div><strong>Leave room to learn.</strong><p>After the first step, check what changed. Did it move you closer to the desired state? Update your thinking if the evidence points somewhere new.</p></div></div>
    </>
  );
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

export default App;

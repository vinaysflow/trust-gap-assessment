import { useState, useRef, useEffect } from "react";

const LAYERS = [
  { id: "model", label: "Model", color: "#818cf8", gradient: "linear-gradient(135deg, #818cf8, #6366f1)" },
  { id: "system", label: "System", color: "#22d3ee", gradient: "linear-gradient(135deg, #22d3ee, #0891b2)" },
  { id: "product", label: "Product", color: "#f472b6", gradient: "linear-gradient(135deg, #f472b6, #db2777)" },
];

const ROLES = [
  {
    id: "ml", title: "ML Engineer", layer: "model", icon: "M",
    oneLiner: "You build models. Who verifies they haven't been tampered with after they ship?",
    gap: "Model Provenance",
    scenario: "Your fine-tuned model enters a multi-agent pipeline. A downstream agent uses it to process financial data. Three weeks later, a security audit reveals the model was silently replaced during a CI/CD deployment. Nobody noticed because there was no cryptographic signature binding the model artifact to your training run. The agent processed 40,000 transactions with an unverified model.",
    whatExists: "Sigstore/Cosign can sign model artifacts. SLSA defines supply chain integrity levels. ML model cards document provenance — but as metadata, not enforceable attestation.",
    whatDoesnt: "No standard for a downstream agent to verify, at runtime, that the model it's calling was produced by a specific team, from specific data, with specific safety evaluations passed. Model provenance is documentation. It should be cryptographic proof.",
    question: "If your model is swapped in the pipeline tonight, what breaks?",
    learn: ["Sigstore — sign your model like you sign your code", "SLSA framework — supply chain integrity for ML", "W3C Verifiable Credentials — attestation that travels with the artifact"],
    score: null,
  },
  {
    id: "ai-eng", title: "AI Engineer", layer: "system", icon: "A",
    oneLiner: "You deploy agents. Can you tell your agent apart from an attacker using its credentials?",
    gap: "Agent Identity",
    scenario: "Your customer-service agent connects to Salesforce, Zendesk, and Stripe via OAuth tokens. An attacker steals the Salesforce token. For the next 10 days, the attacker queries customer records using your agent's valid credentials. Every request looks legitimate — same IP range (your cloud provider), same API patterns, same token. Your monitoring sees normal traffic. This is not a hypothetical. This is the Drift breach. 700+ organizations. No malware. Just stolen tokens nobody could distinguish from real agent behavior.",
    whatExists: "OAuth 2.1, MCP authorization spec (Nov 2025), resource indicators (RFC 8707) to bind tokens to specific servers.",
    whatDoesnt: "Agent-specific identity that distinguishes the agent instance from the application. Delegation context that travels with the token. Behavioral baselines that flag when a valid token is being used in an abnormal pattern.",
    question: "Right now — how many AI agents are running in your environment, and what can each one access?",
    learn: ["W3C Decentralized Identifiers (DIDs) — agent-native identity", "SPIFFE/SPIRE — workload attestation without secrets", "The Drift breach post-mortem — CSA, Silverfort, FINRA analyses"],
    score: null,
  },
  {
    id: "platform", title: "AI Platform Engineer", layer: "system", icon: "P",
    oneLiner: "You run the infrastructure. Machine identities outnumber your engineers 82 to 1.",
    gap: "Workload Identity at Scale",
    scenario: "You manage 200 agent workloads across three clouds. Each workload has service accounts, API keys, certificates, and OAuth tokens. A certificate expires on a Friday night. 67% of organizations experience monthly certificate outages — and yours just joined them. But the real problem isn't the outage. It's that when you investigate, you discover 14 service accounts with admin-level access that nobody owns, created by agents that spawned sub-agents during a workflow six months ago. The agents are gone. The credentials are still live.",
    whatExists: "SPIFFE/SPIRE for workload attestation. Short-lived SVIDs. OpenTelemetry for observability.",
    whatDoesnt: "Lifecycle governance for agent-created credentials. Automatic expiration of orphaned identities. Cross-cloud revocation that propagates when an agent is decommissioned.",
    question: "How many orphaned credentials exist in your infrastructure right now from agents that no longer run?",
    learn: ["SPIFFE/SPIRE — the CNCF graduated project for workload identity", "CyberArk 2025 Machine Identity Report — the 82:1 ratio", "OpenTelemetry for agent behavior baselines"],
    score: null,
  },
  {
    id: "data", title: "Data & Retrieval Engineer", layer: "model", icon: "D",
    oneLiner: "Your RAG pipeline doesn't know whose data it's returning. Neither does the agent.",
    gap: "Agent-Level Data Access",
    scenario: "Your vector database holds documents from every department. The RAG pipeline retrieves context and feeds it to an agent responding to a user query. But the pipeline authenticates as a single service account with read access to everything. User A asks about Project X and gets relevant results. User B asks a cleverly worded question and gets fragments of Project X too — a project they have no business seeing. The agent didn't leak data maliciously. Your pipeline never enforced that access boundaries apply per-user, not per-service.",
    whatExists: "Row-level security in Postgres and some vector DBs. OAuth token exchange for downstream scoping.",
    whatDoesnt: "Per-user credential propagation through RAG pipelines. Vector database access controls that respect the querying agent's delegation scope, not just the pipeline's service account.",
    question: "If you changed your pipeline's service account password right now, how many agents would break?",
    learn: ["Row-level security for vector stores", "OAuth 2.0 Token Exchange (RFC 8693)", "OpenLineage — data lineage tracking across pipeline stages"],
    score: null,
  },
  {
    id: "product", title: "AI Product Engineer", layer: "product", icon: "X",
    oneLiner: "Your user clicked 'Authorize' once. The agent has been acting on their behalf for 90 days.",
    gap: "Authorization UX",
    scenario: "A user sets up an AI assistant to manage their email and calendar. The consent dialog says 'Allow access to Gmail and Google Calendar.' The user clicks yes. Ninety days later, the agent is still reading every email, accessing every calendar event, and has been granted additional scopes through a tool integration the user never explicitly approved. The user has no dashboard showing what the agent is currently authorized to do. No expiration was set. No usage summary was ever shown. The agent is operating on a 90-day-old blanket consent that the user has long forgotten.",
    whatExists: "OAuth consent screens. Basic permission dialogs.",
    whatDoesnt: "Operational envelopes as a UX pattern — user-defined boundaries that specify what, how long, and under what conditions. Agent activity dashboards. Expiring authorization with renewal prompts. Progressive consent that asks for additional scope only when needed.",
    question: "Can your user see, right now, what their agent did today and whether it stayed within bounds?",
    learn: ["Operational envelope design patterns", "Progressive authorization (ask-as-needed, not all-upfront)", "The Anthropic/DoD dispute — the UX of constraint at the policy layer"],
    score: null,
  },
  {
    id: "research", title: "Research Engineer", layer: "model", icon: "R",
    oneLiner: "Your safety evals are rigorous. They also stop existing the moment the model deploys.",
    gap: "Portable Safety Constraints",
    scenario: "You spend three months red-teaming a model. You document 47 failure modes, define 12 use-case restrictions, and write a comprehensive model card. The model ships. A customer fine-tunes it, removing several safety behaviors. Another customer deploys it in a context your restrictions explicitly prohibit. A third customer's agent uses it as a sub-component in a chain where your model's outputs are fed to another model that has no restrictions at all. Your safety work exists as a PDF that nobody downstream has read. Anthropic defined two constraints for Claude's Pentagon deployment — no autonomous weapons, no mass surveillance. The DoD designated them a supply chain risk for insisting those constraints be enforceable. Today, there is no infrastructure for model-level safety constraints to be verified at runtime.",
    whatExists: "Model cards. Safety evaluations. Usage policies as legal documents.",
    whatDoesnt: "Cryptographically bound safety constraints that travel with the model and can be verified at every deployment point. Runtime enforcement that a downstream deployer cannot silently override without detection.",
    question: "After your model ships, who enforces your safety constraints? If the answer is 'the deployer' — that's the gap.",
    learn: ["W3C Verifiable Credentials for model attestation", "EU AI Act model obligations (August 2026 deadline)", "The Anthropic v. DoD case — the definitive example of this gap"],
    score: null,
  },
];

const ASSESSMENT_QS = [
  { q: "Can you inventory every AI agent in your environment and what each can access?", weight: "system" },
  { q: "Do your agents have their own identity — separate from the human who deployed them?", weight: "system" },
  { q: "Are agent credentials short-lived (hours, not months)?", weight: "system" },
  { q: "Can you verify the provenance of models in your agent pipelines?", weight: "model" },
  { q: "Does your RAG pipeline enforce per-user access controls?", weight: "model" },
  { q: "Can your users see what their agent is authorized to do right now?", weight: "product" },
  { q: "If you revoke an agent's credentials, does revocation propagate to every system it accessed?", weight: "system" },
  { q: "Do your agents' safety constraints survive deployment and fine-tuning?", weight: "model" },
];

export default function TrustGapAssessment() {
  const [view, setView] = useState("home"); // home | role | assess | result
  const [selectedRole, setSelectedRole] = useState(null);
  const [answers, setAnswers] = useState({});
  const [assessDone, setAssessDone] = useState(false);
  const detailRef = useRef(null);

  const role = ROLES.find(r => r.id === selectedRole);
  const layer = role ? LAYERS.find(l => l.id === role.layer) : null;

  const yesCount = Object.values(answers).filter(v => v === "yes").length;
  const noCount = Object.values(answers).filter(v => v === "no").length;
  const totalAnswered = yesCount + noCount;
  const exposureScore = totalAnswered > 0 ? Math.round((noCount / totalAnswered) * 100) : 0;
  const grade = exposureScore <= 25 ? "LOW" : exposureScore <= 50 ? "MODERATE" : exposureScore <= 75 ? "HIGH" : "CRITICAL";
  const gradeColor = exposureScore <= 25 ? "#22c55e" : exposureScore <= 50 ? "#eab308" : exposureScore <= 75 ? "#f97316" : "#ef4444";

  useEffect(() => {
    if (view === "role" && detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [selectedRole, view]);

  const Section = ({ label, color, children }) => (
    <div style={{ marginBottom: 28 }}>
      <div style={{ fontFamily: "'JetBrains Mono', 'SF Mono', monospace", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: color || "#4a4e68", marginBottom: 10 }}>
        {label}
      </div>
      {children}
    </div>
  );

  return (
    <div style={{
      fontFamily: "'Instrument Sans', 'SF Pro Display', system-ui, sans-serif",
      background: "#08080c",
      minHeight: "100vh",
      color: "#b8bdd0",
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Newsreader:ital,wght@0,400;0,600;1,400&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1a1c2e; border-radius: 2px; }

        .btn {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.06em;
          padding: 10px 20px;
          border-radius: 6px;
          border: 1px solid #1e2035;
          background: #0e0f18;
          color: #8b90a8;
          cursor: pointer;
          transition: all 0.15s;
        }
        .btn:hover { border-color: #3a3f5c; color: #c4c9d4; background: #12131f; }
        .btn.primary { background: #6366f1; border-color: #6366f1; color: #fff; }
        .btn.primary:hover { background: #5558e6; }

        .role-row {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px 16px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid transparent;
        }
        .role-row:hover { background: #0e0f18; border-color: #1a1c2e; }
        .role-row.active { background: #0e0f1a; border-color: var(--rc); }

        .assess-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 0;
          border-bottom: 1px solid #111320;
        }
        .assess-btn {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          padding: 6px 14px;
          border-radius: 4px;
          border: 1px solid #1e2035;
          background: transparent;
          cursor: pointer;
          transition: all 0.15s;
          color: #5a5f78;
        }
        .assess-btn:hover { border-color: #3a3f5c; }
        .assess-btn.yes { border-color: #22c55e40; color: #22c55e; background: #22c55e08; }
        .assess-btn.no { border-color: #ef444440; color: #ef4444; background: #ef444408; }

        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .fade { animation: fadeIn 0.3s ease; }

        @keyframes countUp { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }

        .scenario-box {
          background: #0c0d16;
          border-left: 2px solid var(--rc, #6366f1);
          padding: 16px 18px;
          border-radius: 0 8px 8px 0;
          font-family: 'Newsreader', Georgia, serif;
          font-size: 14px;
          line-height: 1.65;
          color: #9a9fb8;
          font-style: italic;
        }

        .q-box {
          background: linear-gradient(135deg, rgba(99,102,241,0.04), rgba(244,114,182,0.04));
          border: 1px solid rgba(99,102,241,0.12);
          border-radius: 10px;
          padding: 18px 20px;
        }

        .share-card {
          background: linear-gradient(160deg, #0c0d18, #101225);
          border: 1px solid #1e2035;
          border-radius: 12px;
          padding: 28px;
          position: relative;
          overflow: hidden;
        }
        .share-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: var(--gc, #ef4444);
        }
      `}</style>

      {/* ─── TOP BAR ─── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 24px", borderBottom: "1px solid #111320" }}>
        <div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: "0.15em", color: "#6366f1", textTransform: "uppercase" }}>
            The Trust Stack
          </div>
          <div style={{ fontFamily: "'Instrument Sans', sans-serif", fontSize: 15, fontWeight: 600, color: "#e0e3ef", marginTop: 2 }}>
            The Six Trust Gaps
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className={`btn ${view === "home" || view === "role" ? "primary" : ""}`} onClick={() => { setView("home"); setSelectedRole(null); }}>
            Explore Roles
          </button>
          <button className={`btn ${view === "assess" || view === "result" ? "primary" : ""}`} onClick={() => setView("assess")}>
            Assess Your Stack
          </button>
        </div>
      </div>

      {/* ─── HOME / ROLE VIEW ─── */}
      {(view === "home" || view === "role") && (
        <div style={{ display: "flex", height: "calc(100vh - 58px)" }}>
          {/* Left: role list */}
          <div style={{ width: 300, borderRight: "1px solid #111320", padding: "16px 12px", overflowY: "auto", flexShrink: 0 }}>
            {LAYERS.map(l => (
              <div key={l.id}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.15em", color: l.color, textTransform: "uppercase", padding: "12px 8px 6px", opacity: 0.7 }}>
                  {l.label} Layer
                </div>
                {ROLES.filter(r => r.layer === l.id).map(r => (
                  <div
                    key={r.id}
                    className={`role-row ${selectedRole === r.id ? "active" : ""}`}
                    style={{ "--rc": LAYERS.find(x => x.id === r.layer).color }}
                    onClick={() => { setSelectedRole(r.id); setView("role"); }}
                  >
                    <div style={{
                      width: 32, height: 32, borderRadius: 6,
                      background: LAYERS.find(x => x.id === r.layer).gradient,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, color: "#fff",
                      flexShrink: 0,
                    }}>
                      {r.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#d4d8e8" }}>{r.title}</div>
                      <div style={{ fontSize: 11, color: "#4a4e68", marginTop: 1 }}>{r.gap}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Right: detail */}
          <div ref={detailRef} style={{ flex: 1, overflowY: "auto", padding: "24px 32px" }}>
            {!role ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center", gap: 16 }}>
                <div style={{ fontFamily: "'Newsreader', serif", fontSize: 22, color: "#e0e3ef", fontWeight: 600, maxWidth: 400, lineHeight: 1.4 }}>
                  Every AI role has a governance blind spot.
                </div>
                <div style={{ fontSize: 13, color: "#4a4e68", maxWidth: 380, lineHeight: 1.6 }}>
                  Select your role to find yours — the trust problem that lives in your layer, whether you've noticed it or not.
                </div>
                <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
                  {LAYERS.map(l => (
                    <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: l.color }}></div>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "#4a4e68" }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="fade" key={role.id} style={{ maxWidth: 640, "--rc": layer.color }}>
                {/* Header */}
                <div style={{ marginBottom: 28 }}>
                  <div style={{
                    display: "inline-block", padding: "4px 12px", borderRadius: 20,
                    background: `${layer.color}12`, border: `1px solid ${layer.color}25`,
                    fontFamily: "'JetBrains Mono', monospace", fontSize: 10, fontWeight: 600,
                    color: layer.color, letterSpacing: "0.08em", textTransform: "uppercase",
                  }}>
                    {layer.label} Layer · {role.gap}
                  </div>
                  <h2 style={{ fontFamily: "'Instrument Sans', sans-serif", fontSize: 24, fontWeight: 700, color: "#e8eaf0", marginTop: 12, letterSpacing: "-0.01em" }}>
                    {role.title}
                  </h2>
                  <p style={{ fontFamily: "'Newsreader', serif", fontSize: 16, color: "#8b90a8", marginTop: 6, lineHeight: 1.5, fontStyle: "italic" }}>
                    {role.oneLiner}
                  </p>
                </div>

                {/* Scenario */}
                <Section label="What goes wrong" color={layer.color}>
                  <div className="scenario-box" style={{ "--rc": layer.color }}>
                    {role.scenario}
                  </div>
                </Section>

                {/* What exists / doesn't */}
                <Section label="The current state">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div style={{ padding: "14px 16px", background: "#22c55e08", border: "1px solid #22c55e15", borderRadius: 8 }}>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "#22c55e", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>Exists today</div>
                      <div style={{ fontSize: 12.5, color: "#8b90a8", lineHeight: 1.55 }}>{role.whatExists}</div>
                    </div>
                    <div style={{ padding: "14px 16px", background: "#ef444408", border: "1px solid #ef444415", borderRadius: 8 }}>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "#ef4444", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>Missing</div>
                      <div style={{ fontSize: 12.5, color: "#8b90a8", lineHeight: 1.55 }}>{role.whatDoesnt}</div>
                    </div>
                  </div>
                </Section>

                {/* The question */}
                <Section label="The question you should be asking" color={layer.color}>
                  <div className="q-box">
                    <p style={{ fontFamily: "'Newsreader', serif", fontSize: 17, color: "#e8eaf0", lineHeight: 1.5 }}>
                      "{role.question}"
                    </p>
                  </div>
                </Section>

                {/* Learn */}
                <Section label="Start here">
                  {role.learn.map((item, i) => (
                    <div key={i} style={{
                      padding: "10px 14px", marginBottom: 6,
                      background: "#0c0d16", borderLeft: `2px solid ${layer.color}30`,
                      borderRadius: "0 6px 6px 0",
                      fontSize: 13, color: "#8b90a8", lineHeight: 1.4,
                      transition: "border-color 0.2s",
                    }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: layer.color, marginRight: 8, fontWeight: 600 }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {item}
                    </div>
                  ))}
                </Section>

                {/* Series callout */}
                <div style={{ padding: "14px 18px", background: "#0a0b14", border: "1px solid #151828", borderRadius: 8, fontSize: 12, color: "#4a4e68", lineHeight: 1.6, marginTop: 8 }}>
                  <span style={{ color: "#6366f1", fontWeight: 600 }}>The Trust Stack →</span>{" "}
                  This gap is explored in depth in <span style={{ color: "#b8bdd0" }}>Part 3: Identity as Infrastructure</span> and{" "}
                  <span style={{ color: "#b8bdd0" }}>Part 4: When the User Is an AI Agent</span> on Substack.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── ASSESSMENT VIEW ─── */}
      {view === "assess" && (
        <div className="fade" style={{ maxWidth: 640, margin: "0 auto", padding: "32px 24px" }}>
          <h2 style={{ fontFamily: "'Instrument Sans', sans-serif", fontSize: 22, fontWeight: 700, color: "#e8eaf0", marginBottom: 4 }}>
            How Exposed Is Your AI Stack?
          </h2>
          <p style={{ fontSize: 13, color: "#4a4e68", marginBottom: 28, lineHeight: 1.5 }}>
            Eight questions. Be honest. The score tells you where your governance gaps are — not where you think they are.
          </p>

          {ASSESSMENT_QS.map((item, i) => {
            const layerObj = LAYERS.find(l => l.id === item.weight);
            return (
              <div key={i} className="assess-row">
                <div style={{ flex: 1, paddingRight: 16 }}>
                  <div style={{ fontSize: 13.5, color: "#b8bdd0", lineHeight: 1.5 }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: layerObj.color, marginRight: 6 }}>
                      {layerObj.label.toUpperCase().slice(0, 3)}
                    </span>
                    {item.q}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button
                    className={`assess-btn ${answers[i] === "yes" ? "yes" : ""}`}
                    onClick={() => setAnswers(p => ({ ...p, [i]: "yes" }))}
                  >Yes</button>
                  <button
                    className={`assess-btn ${answers[i] === "no" ? "no" : ""}`}
                    onClick={() => setAnswers(p => ({ ...p, [i]: "no" }))}
                  >No</button>
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 28, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#3a3f5c" }}>
              {totalAnswered}/8 answered
            </span>
            <button
              className="btn primary"
              style={{ opacity: totalAnswered < 6 ? 0.4 : 1, pointerEvents: totalAnswered < 6 ? "none" : "auto" }}
              onClick={() => { setView("result"); setAssessDone(true); }}
            >
              See Your Exposure Score →
            </button>
          </div>
        </div>
      )}

      {/* ─── RESULT VIEW (shareable card) ─── */}
      {view === "result" && (
        <div className="fade" style={{ maxWidth: 520, margin: "0 auto", padding: "40px 24px" }}>
          <div className="share-card" style={{ "--gc": gradeColor }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, letterSpacing: "0.15em", color: "#4a4e68", textTransform: "uppercase", marginBottom: 20 }}>
              The Trust Stack · Exposure Assessment
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 6 }}>
              <div style={{ fontFamily: "'Instrument Sans', sans-serif", fontSize: 64, fontWeight: 700, color: gradeColor, lineHeight: 1 }}>
                {exposureScore}%
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 600, color: gradeColor, letterSpacing: "0.08em" }}>
                {grade}
              </div>
            </div>

            <p style={{ fontSize: 13, color: "#6b7084", lineHeight: 1.5, marginBottom: 20 }}>
              {exposureScore <= 25
                ? "Your stack has foundational governance controls in place. Focus on cross-organizational trust — that's where the next gaps emerge."
                : exposureScore <= 50
                ? "You have partial coverage. The gaps are in agent-specific identity and lifecycle governance — the areas most organizations haven't addressed yet."
                : exposureScore <= 75
                ? "Significant exposure. Your agents likely operate with inherited credentials, blanket permissions, and no delegation tracking. Start with agent identity separation."
                : "Critical exposure. Your AI stack has the same structural vulnerabilities that led to the Drift breach. Agent identity, credential lifecycle, and access governance need immediate attention."}
            </p>

            <div style={{ borderTop: "1px solid #1e2035", paddingTop: 16, marginTop: 8 }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: "#3a3f5c", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                Your gaps by layer
              </div>
              {LAYERS.map(l => {
                const layerQs = ASSESSMENT_QS.map((q, i) => ({ ...q, idx: i })).filter(q => q.weight === l.id);
                const layerNos = layerQs.filter(q => answers[q.idx] === "no").length;
                const layerTotal = layerQs.filter(q => answers[q.idx]).length;
                const pct = layerTotal > 0 ? Math.round((layerNos / layerTotal) * 100) : 0;
                return (
                  <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: l.color, width: 55, flexShrink: 0 }}>
                      {l.label}
                    </div>
                    <div style={{ flex: 1, height: 4, background: "#151828", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: l.color, borderRadius: 2, transition: "width 0.5s ease" }}></div>
                    </div>
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: "#4a4e68", width: 32, textAlign: "right" }}>
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 20, padding: "12px 16px", background: "#08080c", borderRadius: 6, fontSize: 11, color: "#4a4e68", lineHeight: 1.5 }}>
              <span style={{ color: "#6366f1", fontWeight: 600 }}>Go deeper →</span>{" "}
              <span style={{ color: "#8b90a8" }}>The Trust Stack</span> on Substack: identity infrastructure, agent authorization, and the governance gaps hiding in every AI stack.
            </div>
            <div style={{ marginTop: 8, fontSize: 10, color: "#2a2e40", textAlign: "center" }}>
              Directional self-assessment. Not a security audit. Explore each gap in detail via "Explore Roles."
            </div>
          </div>

          <div style={{ marginTop: 20, display: "flex", gap: 8, justifyContent: "center" }}>
            <button className="btn" onClick={() => { setView("home"); setSelectedRole(null); }}>
              Explore Roles
            </button>
            <button className="btn" onClick={() => { setAnswers({}); setView("assess"); }}>
              Retake
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

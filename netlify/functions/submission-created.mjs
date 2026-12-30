/**
 * Netlify event function — fires automatically on every Netlify Form submission.
 *
 * A single file is emailed to the buyer at once and the admin is told to check
 * the payment (see "Instant delivery" below). Everything else turns each
 * "I've paid" submission into a one-click action email to the admin:
 * you glance at your UPI app, click "Confirm & deliver", and /api/confirm does
 * the rest (emails the file / activates the subscription). UPI itself can't be
 * auto-verified, so this keeps the human "did the money arrive?" check while
 * removing all manual steps.
 *
 * Env: ADMIN_KEY, STATUS_ALERT_EMAIL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, URL,
 *      INSTANT_DELIVERY (optional; "on" turns automatic delivery on)
 */
import crypto from "node:crypto";
import { rateLimit, looksLikeJunk } from "../lib/guard.mjs";

const SITE = (process.env.URL || "https://www.impactmojo.in").replace(/\/$/, "");
const SUPABASE_URL = (process.env.SUPABASE_URL || "https://ddyszmfffyedolkcugld.supabase.co").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const ADMIN_EMAIL = process.env.STATUS_ALERT_EMAIL || "hello@impactmojo.in";

// product title (without the " (₹…)" suffix) -> file in the private bucket
const FILES = {
  "Is this a job for AI? Group pack": "ImpactMojo-Group-Pack-is-this-a-job-for-ai.zip",
  "Is it worth the money? Group pack": "ImpactMojo-Group-Pack-is-it-worth-the-money.zip",
  "What else could explain it? Group pack": "ImpactMojo-Group-Pack-what-else-could-explain-it.zip",
  "Will it work here? Group pack": "ImpactMojo-Group-Pack-will-it-work-here.zip",
  "ToR Template": "ImpactMojo-ToR-Template.docx",
  "Logframe Template": "ImpactMojo-Logframe-Template.zip",
  "Activity Budget & Costing Template": "ImpactMojo-Budget-Template.zip",
  "MEL Plan Template": "ImpactMojo-MEL-Plan-Template.docx",
  "Proposal Scoring Rubric": "ImpactMojo-Proposal-Scoring-Rubric.zip",
  "Survey Instrument Template": "ImpactMojo-Survey-Instrument-Template.docx",
  "FGD Facilitator's Guide": "ImpactMojo-FGD-Facilitator-Guide.docx",
  "Donor Report Template": "ImpactMojo-Donor-Report-Template.docx",
  "Stakeholder Mapping Template": "ImpactMojo-Stakeholder-Map-Template.zip",
  "Theory of Change Canvas": "ImpactMojo-Theory-of-Change-Canvas.docx",
  "Results Framework & Indicator Bank": "ImpactMojo-Results-Framework-Indicator-Bank.zip",
  "Data Management & Consent Pack": "ImpactMojo-Data-Management-Consent-Pack.docx",
  "Commissioning Research: Workbook": "ImpactMojo-Commissioning-Workbook.docx",
  "Introduction to MEL: Trainer Deck": "ImpactMojo-Intro-to-MEL-Deck.pptx",
  "Theory of Change: Trainer Deck": "ImpactMojo-Theory-of-Change-Trainer-Deck.pptx",
  "MEL from Scratch: 90-Day Workbook": "ImpactMojo-MEL-from-Scratch-Workbook.docx",
  "Theory of Change: Workshop Workbook": "ImpactMojo-Theory-of-Change-Workshop-Workbook.docx",
  "Survey Design Workbook": "ImpactMojo-Survey-Design-Workbook.docx",
  "Sampling & Sample Size: Refresher": "ImpactMojo-Refresher-Sampling.pdf",
  "Causal Designs: Refresher": "ImpactMojo-Refresher-Causal-Designs.pdf",
  "OECD-DAC Criteria: Refresher": "ImpactMojo-Refresher-OECD-DAC.pdf",
  "Quant vs Qual vs Mixed: Refresher": "ImpactMojo-Refresher-Quant-Qual-Mixed.pdf",
  "MEL & Statistics Formulae Poster": "ImpactMojo-Poster-MEL-Statistics-Formulae.pdf",
  "Econometrics Formulae Poster": "ImpactMojo-Poster-Econometrics-Formulae.pdf",
  "Field Data-Collection Readiness Checklist": "ImpactMojo-Checklist-Field-Readiness.pdf",
  "Ethics & DPDP Consent Checklist": "ImpactMojo-Checklist-Ethics-DPDP.pdf",
  "Proposal Review Checklist": "ImpactMojo-Checklist-Proposal-Review.pdf",
  "Evaluation & Research Costing Calculator": "ImpactMojo-Calculator-Evaluation-Costing.zip",
  "Programme Unit Economics & Pricing Calculator": "ImpactMojo-Calculator-Unit-Economics-Pricing.zip",
  "Evaluation Essentials Kit": "ImpactMojo-Evaluation-Essentials-Kit.zip",
  "ToR Clarification Letter Builder": "ImpactMojo-ToR-Clarification-Letter-Template.docx",
  "Three-Option Offer Template": "ImpactMojo-Three-Option-Offer-Template.docx",
  "Engagement Charter & Independence Declaration": "ImpactMojo-Engagement-Charter-Template.docx",
  "Weekly Status Note & Escalation Template": "ImpactMojo-Weekly-Status-Note-Template.docx",
  "Evidence Strength Rating Guide": "ImpactMojo-Evidence-Strength-Rating-Guide.docx",
  "Findings Storyline Template": "ImpactMojo-Findings-Storyline-Template.docx",
  "Validation Workshop Plan": "ImpactMojo-Validation-Workshop-Plan-Template.docx",
  "After-Action Review Template": "ImpactMojo-After-Action-Review-Template.docx",
  "Client Feedback Survey & Debrief": "ImpactMojo-Client-Feedback-Template.docx",
  "Case Study Template with Consent": "ImpactMojo-Case-Study-Consent-Template.docx",
  "Invoice Pack: GST and TDS": "ImpactMojo-Invoice-GST-TDS-Pack.zip",
  "Kick-off Checklist and Workplan": "ImpactMojo-Kickoff-Workplan.zip",
  "RAID Log": "ImpactMojo-RAID-Log.zip",
  "Impact and Ease Prioritisation": "ImpactMojo-Impact-Ease-Prioritisation.zip",
  "Management Response Tracker": "ImpactMojo-Management-Response-Tracker.zip",
  "Bid or No-Bid Scorecard": "ImpactMojo-Bid-No-Bid-Scorecard.zip",
  "Statement of Work & Change Request Template": "ImpactMojo-SOW-Change-Request-Template.docx",
  "Inception Report & Evaluation Matrix Template": "ImpactMojo-Inception-Report-Template.docx",
  // Flagship Course Notes (PDF) — ₹350 each
  "Gandhi's Political Thought: Philosophy for Praxis, Course Notes": "ImpactMojo-Notes-gandhi.pdf",
  "Understanding Development: An Economics Perspective, Course Notes": "ImpactMojo-Notes-devecon.pdf",
  "Seeing Data: Visualization for Impact, Course Notes": "ImpactMojo-Notes-dataviz.pdf",
  "AI for Impact: Data Monitoring & Evaluation, Course Notes": "ImpactMojo-Notes-devai.pdf",
  "MEL for Development: Monitoring, Evaluation & Learning, Course Notes": "ImpactMojo-Notes-mel.pdf",
  "Politics of Aspiration: Rights, Insurance & Social Mobility, Course Notes": "ImpactMojo-Notes-poa.pdf",
  "Media for Development: Communication, Power & Practice, Course Notes": "ImpactMojo-Notes-media.pdf",
  "Social-Emotional Learning for Development: Course Notes": "ImpactMojo-Notes-sel.pdf",
  "Constitution & Law for Development Practice: Course Notes": "ImpactMojo-Notes-law.pdf",
  "Public Policy: Process, Design & Governance, Course Notes": "ImpactMojo-Notes-pubpol.pdf",
  "Gender Studies: Feminisms, Power & Social Change, Course Notes": "ImpactMojo-Notes-gender.pdf",
  "Public Choice: Decisions, Incentives & Institutions, Course Notes": "ImpactMojo-Notes-pubchoice.pdf",
  "Livelihoods in India: Rural, Urban & Skills, Course Notes": "ImpactMojo-Notes-livelihoods.pdf",
  "Power BI for Practitioners: Course Notes": "ImpactMojo-Notes-powerBI.pdf",
  "Causal Inference for Development: Course Notes": "ImpactMojo-Notes-causal.pdf",
  "Designing What Works: Development Interventions from Model to Scale, Course Notes": "ImpactMojo-Notes-intervention.pdf",
  "Nonviolence in Practice: NVC, NVR & Restorative Justice, Course Notes": "ImpactMojo-Notes-nvc-rj.pdf",
  "Nothing About Us Without Us: Disability, Justice & Development, Course Notes": "ImpactMojo-Notes-nothing-about-us.pdf",
  "Sustainability, ESG & Corporate Responsibility for Development Practice, Course Notes": "ImpactMojo-Notes-esg.pdf",
  "Gender-Sensitive Monitoring, Evaluation & Learning, Course Notes": "ImpactMojo-Notes-gender-mel.pdf",
  "Social Movements & Protests: Theory and South Asian Practice, Course Notes": "ImpactMojo-Notes-social-movements.pdf",
  "Social Protection and Welfare Delivery in India, Course Notes": "ImpactMojo-Notes-social-protection.pdf",
  "Language Models for Development Research, Course Notes": "ImpactMojo-Notes-llms.pdf",
  // 101-notes:start (written by build-101-shop.py)
  "Academic Writing & Publishing 101, Course Notes": "ImpactMojo-101-Notes-academic-writing.pdf",
  "Advocacy Basics 101, Course Notes": "ImpactMojo-101-Notes-advocacy-basics.pdf",
  "Agriculture and Food Systems 101, Course Notes": "ImpactMojo-101-Notes-agri-food.pdf",
  "Aid & Philanthropy 101, Course Notes": "ImpactMojo-101-Notes-aid-philanthropy.pdf",
  "Behaviour Change Communication 101, Course Notes": "ImpactMojo-101-Notes-bcc-comms.pdf",
  "Bivariate Analysis 101, Course Notes": "ImpactMojo-101-Notes-bi-analysis.pdf",
  "BRSR & Sustainability Reporting 101, Course Notes": "ImpactMojo-101-Notes-brsr-reporting.pdf",
  "Care Economy 101, Course Notes": "ImpactMojo-101-Notes-care-economy-101.pdf",
  "Caste Studies 101, Course Notes": "ImpactMojo-101-Notes-caste-studies.pdf",
  "Causal Inference 101, Course Notes": "ImpactMojo-101-Notes-causal-inference.pdf",
  "Child Development 101, Course Notes": "ImpactMojo-101-Notes-child-development.pdf",
  "Child Rights 101, Course Notes": "ImpactMojo-101-Notes-child-rights.pdf",
  "Climate Essentials 101, Course Notes": "ImpactMojo-101-Notes-climate-essentials.pdf",
  "Community Development 101, Course Notes": "ImpactMojo-101-Notes-community-dev.pdf",
  "Cost Effectiveness 101, Course Notes": "ImpactMojo-101-Notes-cost-effectiveness.pdf",
  "CSR & ESG 101, Course Notes": "ImpactMojo-101-Notes-csr-esg.pdf",
  "Data Feminism 101, Course Notes": "ImpactMojo-101-Notes-data-feminism.pdf",
  "Data Literacy 101, Course Notes": "ImpactMojo-101-Notes-data-lit.pdf",
  "Data Protection & the DPDP Act 101, Course Notes": "ImpactMojo-101-Notes-data-protection-dpdp.pdf",
  "Data Visualization 101, Course Notes": "ImpactMojo-101-Notes-data-viz.pdf",
  "Decolonial Development 101, Course Notes": "ImpactMojo-101-Notes-decolonize-dev.pdf",
  "Development Economics 101, Course Notes": "ImpactMojo-101-Notes-dev-economics.pdf",
  "Development Finance 101, Course Notes": "ImpactMojo-101-Notes-development-finance.pdf",
  "Digital Ethics 101, Course Notes": "ImpactMojo-101-Notes-digital-ethics.pdf",
  "Digital Rights & AI 101, Course Notes": "ImpactMojo-101-Notes-digital-rights-ai.pdf",
  "Disability Inclusion 101, Course Notes": "ImpactMojo-101-Notes-disability-inclusion.pdf",
  "Disaster Risk and Heat Resilience 101, Course Notes": "ImpactMojo-101-Notes-disaster-heat.pdf",
  "Econometrics 101, Course Notes": "ImpactMojo-101-Notes-econometrics-101.pdf",
  "Education and Pedagogy 101, Course Notes": "ImpactMojo-101-Notes-edu-pedagogy.pdf",
  "Education Policy 101, Course Notes": "ImpactMojo-101-Notes-education-policy.pdf",
  "English for Development 101, Course Notes": "ImpactMojo-101-Notes-eng-dev.pdf",
  "Environmental Justice 101, Course Notes": "ImpactMojo-101-Notes-env-justice.pdf",
  "Exploratory Data Analysis 101, Course Notes": "ImpactMojo-101-Notes-eda-hhs.pdf",
  "Feminist Research 101, Course Notes": "ImpactMojo-101-Notes-feminist-research.pdf",
  "Foundational Literacy & Numeracy 101, Course Notes": "ImpactMojo-101-Notes-fln.pdf",
  "Fundraising Basics 101, Course Notes": "ImpactMojo-101-Notes-fundraising-basics.pdf",
  "GenAI for Practitioners 101, Course Notes": "ImpactMojo-101-Notes-genai-practitioners.pdf",
  "Gender & Development 101, Course Notes": "ImpactMojo-101-Notes-gender-dev.pdf",
  "Gender Mainstreaming 101, Course Notes": "ImpactMojo-101-Notes-gender-mainstreaming.pdf",
  "Global Development Governance 101, Course Notes": "ImpactMojo-101-Notes-dev-architecture.pdf",
  "Governance & Accountability 101, Course Notes": "ImpactMojo-101-Notes-governance-accountability.pdf",
  "Human Rights 101, Course Notes": "ImpactMojo-101-Notes-human-rights.pdf",
  "Impact Evaluation 101, Course Notes": "ImpactMojo-101-Notes-impact-eval.pdf",
  "Inclusive Education 101, Course Notes": "ImpactMojo-101-Notes-inclusive-education.pdf",
  "Indian Constitution 101, Course Notes": "ImpactMojo-101-Notes-ind-constitution.pdf",
  "Inequality Basics 101, Course Notes": "ImpactMojo-101-Notes-inequality-basics.pdf",
  "Item Response Theory 101, Course Notes": "ImpactMojo-101-Notes-irt-basics.pdf",
  "Logframe 101, Course Notes": "ImpactMojo-101-Notes-logframe-101.pdf",
  "Maternal Health 101, Course Notes": "ImpactMojo-101-Notes-maternal-health.pdf",
  "Media & Communications 101, Course Notes": "ImpactMojo-101-Notes-media-comms.pdf",
  "MEL Basics 101, Course Notes": "ImpactMojo-101-Notes-mel-basics.pdf",
  "Mental Health 101, Course Notes": "ImpactMojo-101-Notes-mental-health.pdf",
  "Migration and Development 101, Course Notes": "ImpactMojo-101-Notes-migration-basics.pdf",
  "Mixed Methods 101, Course Notes": "ImpactMojo-101-Notes-mixed-methods.pdf",
  "Multivariate Analysis 101, Course Notes": "ImpactMojo-101-Notes-multivariate-basics.pdf",
  "Nutrition 101, Course Notes": "ImpactMojo-101-Notes-nutrition.pdf",
  "Observation to Insight 101, Course Notes": "ImpactMojo-101-Notes-obs2insight.pdf",
  "Participatory Methods 101, Course Notes": "ImpactMojo-101-Notes-participatory-methods.pdf",
  "Political Economy 101, Course Notes": "ImpactMojo-101-Notes-pol-economy.pdf",
  "Post Truth Politics 101, Course Notes": "ImpactMojo-101-Notes-post-truth-101.pdf",
  "Programme Design 101, Course Notes": "ImpactMojo-101-Notes-programme-design.pdf",
  "Public Finance & Budgeting 101, Course Notes": "ImpactMojo-101-Notes-public-finance-budgeting.pdf",
  "Public Health 101, Course Notes": "ImpactMojo-101-Notes-pub-health-basics.pdf",
  "Public Policy 101, Course Notes": "ImpactMojo-101-Notes-public-policy-101.pdf",
  "Qualitative Analysis Software 101, Course Notes": "ImpactMojo-101-Notes-qda-software.pdf",
  "Qualitative Methods 101, Course Notes": "ImpactMojo-101-Notes-qual-methods.pdf",
  "Quantitative Methods 101, Course Notes": "ImpactMojo-101-Notes-quant-methods.pdf",
  "Research Ethics 101, Course Notes": "ImpactMojo-101-Notes-research-ethics.pdf",
  "Research Methods 101, Course Notes": "ImpactMojo-101-Notes-research-methods.pdf",
  "Safeguarding & PSEA 101, Course Notes": "ImpactMojo-101-Notes-safeguarding-psea.pdf",
  "SEL Basics 101, Course Notes": "ImpactMojo-101-Notes-sel-basics.pdf",
  "Sexual Health 101, Course Notes": "ImpactMojo-101-Notes-SRHR-basics.pdf",
  "Social Determinants of Health 101, Course Notes": "ImpactMojo-101-Notes-social-determinants-health.pdf",
  "Social Margins 101, Course Notes": "ImpactMojo-101-Notes-social-margins.pdf",
  "Statistics Without Code 101, Course Notes": "ImpactMojo-101-Notes-stats-without-code.pdf",
  "Structural Equation Modelling 101, Course Notes": "ImpactMojo-101-Notes-sem.pdf",
  "Survey Design 101, Course Notes": "ImpactMojo-101-Notes-survey-design.pdf",
  "Systematic Reviews & Evidence Synthesis 101, Course Notes": "ImpactMojo-101-Notes-systematic-reviews.pdf",
  "Theory of Change 101, Course Notes": "ImpactMojo-101-Notes-toc-workbench.pdf",
  "Time Series Analysis 101, Course Notes": "ImpactMojo-101-Notes-time-series.pdf",
  "Urban Development and Municipal Governance 101, Course Notes": "ImpactMojo-101-Notes-urban-governance.pdf",
  "Visual Ethnography 101, Course Notes": "ImpactMojo-101-Notes-visual-eth.pdf",
  "Water, Sanitation and Hygiene 101, Course Notes": "ImpactMojo-101-Notes-wash.pdf",
  "Women’s Economic Empowerment 101, Course Notes": "ImpactMojo-101-Notes-wee-studies.pdf",
  "Work, Labour & Livelihoods 101, Course Notes": "ImpactMojo-101-Notes-work-labour-livelihoods.pdf",
  // 101-notes:end
  // Assessment Series — 500-MCQ question banks with answer keys (PDF)
  "MEL Assessment: 500-Question Bank": "assessments/mel-500-assessment.pdf",
  "Data & Technology Assessment: 500-Question Bank": "assessments/data-tech-500-assessment.pdf",
  "Policy & Economics Assessment: 500-Question Bank": "assessments/policy-econ-500-assessment.pdf",
  "AI for M&E Assessment: 500-Question Bank": "assessments/ai-for-me-500-assessment.pdf",
  // Annotated Bare Acts (PDF) — ₹350 each
  "The DPDP Act 2023, Annotated for the Development Sector": "ImpactMojo-DPDP-Act-Annotated.pdf",
  "The RTI Act 2005, Annotated for the Development Sector": "ImpactMojo-RTI-Act-Annotated.pdf",
  "How Your NGO Exists: Trusts, Societies & Section 8, Annotated": "ImpactMojo-NGO-Formation-Annotated.pdf",
  "12A, 12AB & 80G, Tax Exemption for NGOs, Annotated": "ImpactMojo-Tax-Exemption-12A-12AB-80G.pdf",
  "Labour Laws for NGOs, Annotated": "ImpactMojo-Labour-Laws-NGOs-Digest.pdf",
};

// Bundles named for the job a buyer is finishing. A bundle title resolves to
// every file of the items listed under it, so an order for a bundle delivers
// all of them. Each item name must be a key in FILES above, and
// scripts/check-product-orders.py fails if one is not.
const BUNDLES = {
  "Write a Proposal for a Donor: Bundle": [
    "Theory of Change Canvas",
    "Logframe Template",
    "Activity Budget & Costing Template",
    "Stakeholder Mapping Template",
  ],
  "Set Up MEL for a New Programme: Bundle": [
    "MEL Plan Template",
    "Results Framework & Indicator Bank",
    "Donor Report Template",
    "OECD-DAC Criteria: Refresher",
    "Quant vs Qual vs Mixed: Refresher",
    "MEL & Statistics Formulae Poster",
  ],
  "Prepare for Field Data Collection: Bundle": [
    "Survey Instrument Template",
    "FGD Facilitator's Guide",
    "Data Management & Consent Pack",
    "Field Data-Collection Readiness Checklist",
    "Ethics & DPDP Consent Checklist",
    "Sampling & Sample Size: Refresher",
  ],
  "Commission an Evaluation: Bundle": [
    "ToR Template",
    "Proposal Scoring Rubric",
    "Proposal Review Checklist",
    "Causal Designs: Refresher",
  ],
};

// Titles are matched with case and punctuation ignored. On 2026-10-05 the
// em-dash sweep rewrote these keys ("…Learning, Course Notes") but not the
// titles the buy pages send ("…Learning — Course Notes"), so every order for
// 41 of 62 products fell through to "deliver manually". A dash, colon or
// comma must never decide whether a paying buyer gets their file.
const norm = (t) => String(t || "").toLowerCase().replace(/&(?:amp|#x?[0-9a-f]+|[a-z]+);/g, "").replace(/[^a-z0-9]+/g, "");
const FILES_NORM = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [norm(k), v]));
const BUNDLES_NORM = Object.fromEntries(Object.entries(BUNDLES).map(([k, v]) => [norm(k), v]));
const single = (title) => FILES[title] || FILES_NORM[norm(title)];
// A single product resolves to one file. A bundle resolves to all of its
// files joined by commas, which /api/confirm splits and delivers one by one.
// If any item of a bundle has no file the whole bundle is reported as
// unknown, so a buyer is never sent part of what they paid for in silence.
const fileFor = (title) => {
  const items = BUNDLES[title] || BUNDLES_NORM[norm(title)];
  if (!items) return single(title);
  const files = items.map(single);
  return files.every(Boolean) ? files.join(",") : undefined;
};

const looksLikeEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

// ---- Instant delivery ----------------------------------------------------
// UPI cannot be verified from here, so until 2026-11-15 every order waited for
// the owner to open an email and click "Confirm & deliver". A buyer who paid
// at night waited until morning, and one whose order hit a bug got nothing.
// A single file is now sent the moment the buyer gives a payment reference,
// and the owner checks the reference against the bank statement afterwards.
// What stays behind the owner's click: bundles, the Kit, subscriptions, and
// anything this function cannot resolve to one file. Eligibility is decided
// from the title this function resolves, never from the price the page sent,
// because a caller can write any price it likes into the form.
const HELD_FOR_OWNER = new Set(["evaluationessentialskit"]);
// Automatic delivery is OFF unless INSTANT_DELIVERY=on. The owner looks at each
// file before it goes to a buyer (decided 2026-11-20), so every order waits for
// the "Confirm & deliver" click. The code below is kept for if that changes.
// Until 2026-11-20 this path could not run at all: see connectBlobs().
const instantOn = () => process.env.INSTANT_DELIVERY === "on";
const instantEligible = (title) =>
  !(BUNDLES[title] || BUNDLES_NORM[norm(title)]) && !HELD_FOR_OWNER.has(norm(title)) && Boolean(single(title));
// PhonePe, Google Pay and bank UTRs all differ; every one seen so far is 10
// to 35 letters and digits. A sentence or a blank is not a reference.
const looksLikeUpiRef = (v) => /^[A-Za-z0-9]{10,35}$/.test(v);
// A reference pays for one order. Three orders a day to one address, four an
// hour from one connection and 25 a day in all are far above real demand and
// stop a script from walking the catalogue with invented references. If the
// counter store is down nothing is sent automatically and the owner's
// one-click email goes out as before.
async function instantAllowed(upiRef, email, ip) {
  const gates = [
    { bucket: "instant-ref", id: upiRef.toLowerCase(), limit: 1, windowSec: 90 * 86400 },
    { bucket: "instant-to", id: email.toLowerCase(), limit: 3, windowSec: 86400 },
    ip ? { bucket: "instant-ip", id: ip, limit: 4, windowSec: 3600 } : null,
    { bucket: "instant-all", id: "all", limit: 25, windowSec: 86400 },
  ].filter(Boolean);
  for (const g of gates) {
    const r = await rateLimit({ ...g, failClosed: true });
    if (!r.ok) return { ok: false, why: `${g.bucket}: ${r.reason}` };
  }
  return { ok: true };
}

const esc = (v) => String(v == null ? "" : v)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const sign = (parts) => crypto.createHmac("sha256", ADMIN_KEY).update(parts.join("|")).digest("hex").slice(0, 32);

// One row per mail, sent or not, so "did it go out" is a query and not a guess.
// Best effort: a failure to log never changes what the buyer or owner sees.
async function logMail(to, subject, ok, attempts, detail) {
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/order_mail_log`, {
      method: "POST",
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ kind: "order", to_email: String(to).slice(0, 200), subject: String(subject).slice(0, 200), status: ok ? "sent" : "failed", attempts, detail: detail ? String(detail).slice(0, 400) : null }),
    });
  } catch (e) { console.log("[submission] mail log failed", e.message); }
}

// True only when the provider accepted the message ({sent:true} from
// status-alert). Tried twice and every failure is logged with its status, so a
// refused "Confirm payment" mail leaves a trace instead of looking like an
// order that never happened.
async function sendMail(to, subject, html, attachments) {
  if (!SERVICE_KEY) { console.log("[submission] mail skipped: no service key"); return false; }
  let lastDetail = "";
  const tries = attachments && attachments.length ? 1 : 2;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/status-alert`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, html, ...(attachments && attachments.length ? { attachments } : {}) }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.sent === true) { await logMail(to, subject, true, attempt); return true; }
      lastDetail = r.status + " " + JSON.stringify(j).slice(0, 150);
      console.log("[submission] mail not sent, attempt", attempt, "status", r.status, JSON.stringify(j).slice(0, 200), "subject:", subject);
    } catch (e) { lastDetail = e.message; console.log("[submission] mail failed, attempt", attempt, e.message, "subject:", subject); }
    if (attempt === 1 && tries > 1) await new Promise((res) => setTimeout(res, 1500));
  }
  await logMail(to, subject, false, tries, lastDetail);
  return false;
}

// Enquiry forms carry no payment, so there is nothing to confirm. Each one is
// a person asking the owner to reply, and before this branch existed the only
// trace was a Netlify notification nobody is obliged to read. The owner gets
// the submitted fields as an email from the usual sender, and nothing goes
// back to the address the visitor typed.
const ENQUIRIES = {
  "quote-request": {
    subject: (d) => `Quote request: ${d.kit || "(kit not given)"}${d.organisation ? ", " + d.organisation : ""}`,
    fields: [["name", "Name"], ["email", "Email"], ["organisation", "Organisation"], ["kit", "Kit"], ["learners", "Number of learners"], ["use", "How they will use it"]],
  },
  "demo-request": {
    subject: (d) => `Demo request: ${d.calculator || "(calculator not given)"}${d.organisation ? ", " + d.organisation : ""}`,
    fields: [["name", "Name"], ["email", "Email"], ["organisation", "Organisation"], ["calculator", "Calculator"], ["purpose", "What they want to price or cost"]],
  },
  "paper-request": {
    subject: (d) => `Paper request: ${d.paper || "(paper not given)"}`,
    fields: [["name", "Name"], ["email", "Email"], ["paper", "Paper"], ["course", "Course"], ["institution", "Institution"], ["note", "Note"]],
  },
};

function enquiryHtml(spec, data) {
  const rows = spec.fields.map(([k, label]) => {
    const v = String(data[k] == null ? "" : data[k]).trim();
    return `<tr><td style="padding:4px 12px 4px 0;vertical-align:top;color:#475569"><strong>${esc(label)}</strong></td><td style="padding:4px 0">${v ? esc(v).replace(/\n/g, "<br>") : "(not given)"}</td></tr>`;
  }).join("");
  return `<table style="font-family:Inter,Arial;font-size:14px;border-collapse:collapse">${rows}</table>
    <p style="font-size:12px;color:#94A3B8">Reply to the address above. No acknowledgement has been sent to the requester.</p>`;
}

// Most pages save a copy of a submission to form_submissions from the browser
// (js imxSubmitBoth). Seven do not, the grievance form among them, so a
// grievance filed on 2026-10-26 existed only in Netlify and appeared in no
// list the owner reads. Every submission Netlify accepts is now copied here
// unless the browser already stored it. Best effort: it never changes what
// the rest of this function does.
const NOT_FORM_FIELDS = new Set(["ip", "user_agent", "referrer", "bot-field", "form-name", "g-recaptcha-response"]);
async function storeCopy(form, raw) {
  if (!SERVICE_KEY || !form) return;
  try {
    const data = {};
    for (const [k, v] of Object.entries(raw || {})) {
      if (NOT_FORM_FIELDS.has(k) || v == null || typeof v === "object") continue;
      data[String(k).slice(0, 120)] = String(v).slice(0, 20000);
    }
    if (!Object.keys(data).length) return;
    const email = looksLikeEmail(data.email) ? data.email.trim() : null;
    const head = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" };
    const since = new Date(Date.now() - 20 * 60 * 1000).toISOString();
    const q = `form_name=eq.${encodeURIComponent(form)}&submitted_at=gte.${since}&select=id&limit=1` + (email ? `&email=eq.${encodeURIComponent(email)}` : "&email=is.null");
    const seen = await fetch(`${SUPABASE_URL}/rest/v1/form_submissions?${q}`, { headers: head });
    if (seen.ok && (await seen.json()).length) return;
    const status = looksLikeJunk(data) ? "spam" : (form === "product-order" && !String(data.upi_ref || "").trim()) ? "lead" : "new";
    await fetch(`${SUPABASE_URL}/rest/v1/form_submissions`, {
      method: "POST", headers: { ...head, Prefer: "return=minimal" },
      body: JSON.stringify({ form_name: String(form).slice(0, 80), data, email, source: "netlify", status }),
    });
  } catch (e) { console.log("[submission] stored copy failed", e.message); }
}


// ---- Blobs ---------------------------------------------------------------
// This function is written in Netlify's Lambda-compatible style, and in that
// style @netlify/blobs works only after connectLambda(event). Nothing called
// it, so every rate-limit counter threw MissingBlobsEnvironmentError, the guard
// failed closed, and no automatic delivery or kit receipt could ever go out
// (found 2026-11-20 from an order that said "instant-ref: unavailable"). The
// tests swap in an in-memory store, which is why they never saw it.
async function connectBlobs(event) {
  if (!event || !event.blobs) return;
  try {
    const { connectLambda } = await import("@netlify/blobs");
    connectLambda(event);
  } catch (e) { console.log("[submission] blobs not connected:", e && e.message); }
}

// ---- The files, for the owner to look at before clicking -------------------
// The owner checks each file before it goes to a buyer, so every product order
// is followed by a second email carrying the file or files that "Confirm &
// deliver" would send. It goes after the confirm email, never instead of it: a
// big upload must not be able to cost the owner the order. Files that would
// make the message too heavy come as a three-day link, and a file the bucket
// does not hold is named, which tells the owner before the buyer finds out.
const ATTACH_MAX_BYTES = 12 * 1024 * 1024;
const PREVIEW_BUDGET_MS = 5000;
const LINK_TTL_SEC = 3 * 86400;
const fmtSize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
const storageHeaders = () => ({ apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` });
const objectUrl = (kind, name) => `${SUPABASE_URL}/storage/v1/object/${kind}/products/${encodeURIComponent(name)}`;

async function inspectFile(name, signal) {
  const r = await fetch(objectUrl("info", name), { headers: storageHeaders(), signal });
  if (!r.ok) return { name, missing: true };
  const j = await r.json().catch(() => ({}));
  const size = Number(j.size != null ? j.size : j.metadata && j.metadata.size);
  return { name, size: Number.isFinite(size) ? size : null };
}
async function downloadBase64(name, signal) {
  const r = await fetch(objectUrl("authenticated", name), { headers: storageHeaders(), signal });
  if (!r.ok) throw new Error("download " + r.status);
  return Buffer.from(await r.arrayBuffer()).toString("base64");
}
async function signedLink(name, signal) {
  const r = await fetch(objectUrl("sign", name), {
    method: "POST", signal,
    headers: { ...storageHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: LINK_TTL_SEC }),
  });
  const j = r.ok ? await r.json().catch(() => ({})) : {};
  return j.signedURL ? `${SUPABASE_URL}/storage/v1${j.signedURL}` : null;
}

async function sendFilePreview(label, fileKey) {
  try {
    const names = String(fileKey || "").split(",").map((n) => n.trim()).filter(Boolean);
    if (!names.length || !SERVICE_KEY) return;
    const signal = AbortSignal.timeout(PREVIEW_BUDGET_MS);
    const info = await Promise.all(names.map((n) => inspectFile(n, signal).catch(() => ({ name: n, unreadable: true }))));

    let used = 0;
    const toAttach = [], toLink = [], lines = [];
    for (const f of info) {
      if (f.missing) lines.push(`${esc(f.name)}: <strong>not found in the products bucket</strong>. The buyer would get nothing for this file.`);
      else if (f.unreadable) lines.push(`${esc(f.name)}: could not be checked just now.`);
      else if (f.size != null && used + f.size <= ATTACH_MAX_BYTES) { used += f.size; toAttach.push(f); }
      else toLink.push(f);
    }
    const loaded = await Promise.all(toAttach.map(async (f) => {
      try { return { ...f, content: await downloadBase64(f.name, signal) }; } catch { return { ...f, failed: true }; }
    }));
    const attachments = [];
    for (const f of loaded) {
      if (f.failed) toLink.push(f);
      else { attachments.push({ filename: f.name, content: f.content }); lines.push(`${esc(f.name)} (${fmtSize(f.size)}): attached.`); }
    }
    for (const f of toLink) {
      const u = await signedLink(f.name, signal).catch(() => null);
      lines.push(u
        ? `<a href="${esc(u)}">${esc(f.name)}</a>${f.size != null ? " (" + fmtSize(f.size) + ")" : ""}: too large to attach, so this is a link that works for 3 days.`
        : `${esc(f.name)}: could not be attached or linked just now.`);
    }
    const many = names.length > 1;
    const html = `<p><strong>${esc(label)}</strong></p>
      <p>${many ? "These are the files" : "This is the file"} that <em>Confirm &amp; deliver</em> in the other email will send to the buyer. Look at ${many ? "them" : "it"} first, then click.</p>
      <ul>${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`;
    await sendMail(ADMIN_EMAIL, `Check before you click: ${label}`, html, attachments);
  } catch (e) { console.log("[submission] file preview failed", e && e.message); }
}

export const handler = async (event) => {
  await connectBlobs(event);
  let data, form, ip;
  try { const b = JSON.parse(event.body); data = b.payload.data || {}; form = b.payload.form_name; ip = String(data.ip || b.payload.ip || ""); }
  catch { return { statusCode: 200 }; }
  await storeCopy(form, data);

  if (Object.prototype.hasOwnProperty.call(ENQUIRIES, form)) {
    const spec = ENQUIRIES[form];
    const clean = (v) => String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim().slice(0, 120);
    const d = Object.fromEntries(spec.fields.map(([k]) => [k, clean(data[k])]));
    await sendMail(ADMIN_EMAIL, spec.subject(d), enquiryHtml(spec, data));
    return { statusCode: 200 };
  }
  if (!ADMIN_KEY) { console.log("[submission] ADMIN_KEY unset"); return { statusCode: 200 }; }

  const email = (data.email || "").trim();
  const upiRef = (data.upi_ref || "").trim();

  // Email-first gate: a product-order with no UPI reference is a pre-payment
  // lead (the buyer entered their email before paying). It's recorded in
  // Netlify so we can reach them, but there is nothing to confirm or deliver
  // yet — skip the action email. The real "I've paid" submission carries a
  // upi_ref and flows through normally below.
  if (form === "product-order" && !upiRef) {
    return { statusCode: 200 };
  }

  // Instructor-kit requests are not payments; they are a promise. The page
  // says we reply within five working days, and before this the requester got
  // nothing at all — no acknowledgement, no expectation set, just silence
  // until someone happened to read the Netlify notification. Send a receipt
  // to them and a workable brief to us, then stop.
  if (form === "instructor-kit") {
    const name = (data.name || "").trim();
    const course = (data.course_name || "").trim();
    const level = (data.level || "").trim();
    const institution = (data.institution || "").trim();
    const description = (data.course_description || "").trim();

    // The receipt goes to an address the submitter typed, from the ImpactMojo
    // sender, so it is limited per address and per caller. If the counter
    // store is unavailable no receipt is sent. The brief below still is.
    let receiptOk = looksLikeEmail(email) && !/[<>"']/.test(email);
    if (receiptOk) {
      const perTo = await rateLimit({ bucket: "kit-receipt-to", id: email.toLowerCase(), limit: 2, windowSec: 86400, failClosed: true });
      const perIp = perTo.ok && ip
        ? await rateLimit({ bucket: "kit-receipt-ip", id: ip, limit: 5, windowSec: 3600, failClosed: true })
        : perTo;
      receiptOk = perTo.ok && perIp.ok;
      if (!receiptOk) console.log("[submission] instructor-kit receipt skipped:", perTo.reason || perIp.reason);
    }
    if (receiptOk) {
      await sendMail(email, "Your ImpactMojo instructor kit: on its way",
        `<p>${name ? "Hi " + esc(name) + "," : "Hello,"}</p>
         <p>Thanks for asking for an instructor kit${course ? ` for <strong>${esc(course)}</strong>` : ""}. This is an automatic receipt so you know it arrived.</p>
         <p>We map these by hand against your syllabus rather than sending a standard pack, so it takes <strong>up to five working days</strong>. It will come from hello@impactmojo.in: worth checking your spam folder.</p>
         <p>Nothing is gated in the meantime. Everything is already free to browse:</p>
         <ul>
           <li><a href="${SITE}/catalog.html">The full catalog</a> (every course, lab, game and handout</li>
           <li><a href="${SITE}/courses/">Flagship courses</a>) ~13 modules each, with auto-graded self-checks</li>
           <li><a href="${SITE}/Labs/">Studios</a>, browser workbenches whose outputs work as gradeable assignments</li>
           <li><a href="${SITE}/teach.html">Teaching with ImpactMojo</a>, licensing in plain language</li>
         </ul>
         <p>All of it is CC BY-NC-ND 4.0: use it in your classroom with a credit line. You can charge for your facilitation, not for the materials.</p>
         <p>: ImpactMojo</p>`);
    }

    await sendMail(ADMIN_EMAIL, `Instructor kit request: ${course || "(course not given)"}`,
      `<p><strong>${esc(name) || "(no name)"}</strong>${institution ? ", " + esc(institution) : ""}<br>
       ${esc(email)}</p>
       <p><strong>Course:</strong> ${esc(course) || ", "}<br>
       <strong>Level:</strong> ${esc(level) || " ("}</p>
       <p><strong>Describes it as:</strong><br>${esc(description).replace(/\n/g, "<br>") || ") "}</p>
       <p style="font-size:12px;color:#94A3B8">An acknowledgement has already gone to the requester promising a mapped kit within five working days.</p>`);
    return { statusCode: 200 };
  }

  let type, key, label, instant = false;
  if (form === "product-order") {
    const title = (data.product || "").replace(/\s*\(₹.*$/, "").trim();
    instant = instantOn() && instantEligible(title);
    const file = fileFor(title);
    if (!file) { await sendMail(ADMIN_EMAIL, `Order needs manual handling: ${data.product}`, `<p>Unknown product "${esc(data.product)}" from ${esc(email)} (UPI ref ${esc(upiRef)}). Deliver manually.</p>`); return { statusCode: 200 }; }
    type = "product"; key = file; label = data.product;
  } else if (form === "subscription-payment") {
    type = "sub"; key = (data.reference || "").trim(); label = `${data.plan || "Subscription"} (${key})`;
  } else {
    return { statusCode: 200 }; // not a payment form
  }

  // A one-click link is only built for an address we can safely put in a page.
  if (!looksLikeEmail(email) || /[<>"']/.test(email)) {
    await sendMail(ADMIN_EMAIL, `Order needs manual handling: ${label}`, `<p>${esc(label)}: the buyer's email "${esc(email)}" is not valid (UPI ref ${esc(upiRef)}). Check the payment and deliver by hand.</p>`);
    return { statusCode: 200 };
  }
  const ts = String(Date.now());
  const sig = sign([type, email, key, ts]);
  const url = `${SITE}/api/confirm?type=${type}&email=${encodeURIComponent(email)}&key=${encodeURIComponent(key)}&ts=${ts}&sig=${sig}`;
  const html = `<p><strong>${esc(label)}</strong></p>
    <p>From: ${esc(email)}<br>UPI reference quoted: <strong>${esc(upiRef) || ", "}</strong></p>
    <p>Check this payment landed in your UPI app, then:</p>
    <p style="margin:22px 0"><a href="${esc(url)}" style="display:inline-block;background:#16A34A;color:#fff;text-decoration:none;padding:14px 26px;border-radius:8px;font-weight:700;font-family:Inter,Arial;font-size:15px">✓ Confirm &amp; deliver</a></p>
    <p style="font-size:12px;color:#94A3B8">Clicking ${type === "product" ? "emails the file to the buyer" : "activates the subscription"}. Ignore if the payment didn't arrive.</p>
    <p style="font-size:12px;color:#94A3B8">Button not showing? Copy this link into your browser:<br><span style="word-break:break-all;color:#64748B">${esc(url)}</span></p>`;
  // Instant delivery: open our own signed link, which signs the file, emails
  // the buyer and marks the link used. The owner is told what went out and to
  // whom. Anything short of a "Delivered" page falls through to the one-click
  // email below, so a failure here never loses an order.
  let heldWhy = "";
  if (type === "product" && instant) {
    if (!looksLikeUpiRef(upiRef)) heldWhy = "the payment reference does not look like one";
    else {
      const gate = await instantAllowed(upiRef, email, ip);
      if (!gate.ok) heldWhy = `a delivery limit was reached (${gate.why})`;
      else {
        let delivered = false;
        try {
          const r = await fetch(url, { headers: { Accept: "text/html" } });
          delivered = r.ok && /Delivered/.test(await r.text());
        } catch (e) { console.log("[submission] instant delivery failed", e.message); }
        if (delivered) {
          await sendMail(ADMIN_EMAIL, `Delivered, please check payment: ${label}`,
            `<p><strong>${esc(label)}</strong> was emailed to ${esc(email)} as soon as the order came in.</p>
             <p>UPI reference quoted: <strong>${esc(upiRef)}</strong></p>
             <p>Check that this payment is in your bank statement. If it is not there, write to the buyer; nothing else needs doing.</p>
             <p style="font-size:12px;color:#94A3B8">Single files are sent at once. Bundles, the Kit and subscriptions still wait for your click.</p>`);
          return { statusCode: 200 };
        }
        heldWhy = "the automatic delivery did not complete";
      }
    }
  }
  const note = heldWhy ? `<p style="font-size:12px;color:#94A3B8">Not sent automatically because ${esc(heldWhy)}.</p>` : "";
  await sendMail(ADMIN_EMAIL, `Confirm payment: ${label}`, html + note);
  if (type === "product") await sendFilePreview(label, key);
  return { statusCode: 200 };
};

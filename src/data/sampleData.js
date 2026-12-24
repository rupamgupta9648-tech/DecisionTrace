export const SAMPLE_WORKSPACE_NAME = 'Northstar Product (Sample)';

export const SAMPLE_MEETINGS = [
  {
    id: 'mtg-db-arch',
    title: 'Backend Database Architecture Review',
    date: '2026-12-08',
    duration: '42 min',
    participants: ['Ananya Rao', 'David Chen', 'Maya Patel', 'Samir Kulkarni'],
    status: 'Reviewed',
    summary:
      'Evaluated PostgreSQL vs. MongoDB for core workspace data, decision version graphs, and audit searchability.',
    transcript: `[00:02:14] Ananya Rao: Thanks everyone for joining. Main agenda today is locking our primary database before sprint four starts.
[00:04:08] David Chen: We benchmarked PostgreSQL 16 and MongoDB Atlas against our decision history queries. Since every decision links to meeting quotes, versions, and owners, relational joins stay predictable and strongly consistent.
[00:08:32] Maya Patel: What about full-text search across transcripts? Do we need a separate cluster right now?
[00:10:15] David Chen: PostgreSQL tsvector plus pgvector handles our first 100k meetings comfortably without adding another vendor or ops surface.
[00:14:40] Samir Kulkarni: On MongoDB, schema flexibility was tempting for variable AI drafts, but JSONB columns in PostgreSQL give us that flexibility without sacrificing transactions or foreign keys.
[00:19:05] Ananya Rao: Any objections to adopting PostgreSQL as our primary database?
[00:21:18] David Chen: None from backend. It also cuts our projected monthly infra cost by roughly 30% because we avoid running two managed clusters.
[00:23:44] Ananya Rao: Agreed — we are choosing PostgreSQL 16 with JSONB and pgvector as our primary database. MongoDB and DynamoDB were considered and ruled out for now. I approve this decision.
[00:26:12] Maya Patel: Action item for me: draft the migration checklist and schema diagram by Friday, Dec 11.
[00:28:50] David Chen: I'll provision the staging RDS instance and configure automated backups by Dec 14.`,
    isSample: true,
  },
  {
    id: 'mtg-pricing-v2',
    title: 'Q1 Packaging & Team Pricing Sync',
    date: '2026-12-12',
    duration: '35 min',
    participants: ['Ananya Rao', 'Elena Brooks', 'Samir Kulkarni'],
    status: 'Reviewed',
    summary:
      'Reviewed pilot customer feedback and moved away from strict per-seat gating toward workspace-based tiers with viewer seats included.',
    transcript: `[00:03:05] Elena Brooks: Three design partners told us they hesitate to invite stakeholders if every read-only viewer counts as a paid seat.
[00:07:22] Samir Kulkarni: Agreed. DecisionTrace loses value if only managers can look up why a decision was made.
[00:11:48] Ananya Rao: We previously planned strict per-seat billing at $18/user. Instead, let's revise pricing so read-only viewers are free and only editors who analyze meetings are billed.
[00:16:10] Elena Brooks: Let's cap the Starter workspace at 15 meetings per month so our LLM extraction costs remain predictable.
[00:19:55] Ananya Rao: Approved. Free read-only viewers on all paid plans, editor-based billing starting at $24/editor/month.
[00:24:30] Elena Brooks: I'll update the pricing page draft and share it with pilot customers before Dec 20.
[00:27:15] Samir Kulkarni: I'll add role-based viewer vs. editor permissions to the January backlog.`,
    isSample: true,
  },
  {
    id: 'mtg-onboarding',
    title: 'Design Critique: Evidence & Citations UX',
    date: '2026-12-17',
    duration: '29 min',
    participants: ['Maya Patel', 'Ananya Rao', 'David Chen'],
    status: 'Reviewed',
    summary:
      'Aligned on always separating explicitly stated transcript quotes from AI-generated summaries, and showing an honest empty state when reasoning is missing.',
    transcript: `[00:01:50] Maya Patel: Testers kept asking which sentences came directly from the meeting versus what the model inferred.
[00:05:14] David Chen: We can store exact character offsets or verbatim lines from the transcript and tag inferred summaries separately.
[00:09:42] Ananya Rao: Yes — let's make it a strict product rule: never display an AI summary as a direct quote, and if no rationale was recorded, explicitly tell the user.
[00:14:28] Maya Patel: Also, users should edit extracted decisions before saving them to the Decision Library. No auto-publishing AI drafts as verified facts.
[00:18:03] Ananya Rao: Decided. Draft review step is mandatory after meeting analysis.
[00:21:40] Maya Patel: I'll finalize the citation badge and empty-state copy by Dec 22.
[00:24:05] David Chen: I'll implement timestamp anchoring for uploaded TXT transcripts by Dec 28.`,
    isSample: true,
  },
  {
    id: 'mtg-mobile-nav',
    title: 'Mobile Navigation & Offline Notes Check-in',
    date: '2026-12-20',
    duration: '18 min',
    participants: ['Maya Patel', 'Samir Kulkarni'],
    status: 'Needs review',
    summary:
      'Quick sync on tablet/mobile drawer navigation and deferring offline transcript recording until Q2.',
    transcript: `[00:02:10] Samir Kulkarni: For mobile viewports, the collapsible sidebar should convert into a slide-over drawer so the Decision Library stays readable.
[00:06:35] Maya Patel: Agreed on the drawer layout. What about offline audio recording on mobile?
[00:09:12] Samir Kulkarni: Let's defer offline audio recording to Q2 so we ship the core web workspace cleanly first.
[00:12:40] Maya Patel: Sounds good. I'll QA the mobile drawer and stacked tables before our demo.`,
    isSample: true,
  },
];

export const SAMPLE_DECISIONS = [
  {
    id: 'dec-postgres',
    title: 'Adopt PostgreSQL 16 as primary database',
    summary:
      'Standardize on PostgreSQL 16 with JSONB and pgvector for structured decision records, flexible AI drafts, and transcript search.',
    reasoning:
      'Relational joins keep decision-to-evidence links strongly consistent, JSONB accommodates variable draft payloads, built-in search/pgvector avoids running a second cluster, and projected infra cost drops by roughly 30%.',
    alternatives: [
      'MongoDB Atlas — rejected because cross-entity decision history requires predictable transactions and foreign keys.',
      'Amazon DynamoDB — considered early on, ruled out due to rigid ad-hoc search query patterns.',
    ],
    evidenceQuote:
      'Agreed — we are choosing PostgreSQL 16 with JSONB and pgvector as our primary database. MongoDB and DynamoDB were considered and ruled out for now. I approve this decision.',
    evidenceSpeaker: 'Ananya Rao',
    evidenceTimestamp: '00:23:44',
    supportingQuotes: [
      {
        speaker: 'David Chen',
        timestamp: '00:10:15',
        text: 'PostgreSQL tsvector plus pgvector handles our first 100k meetings comfortably without adding another vendor or ops surface.',
      },
      {
        speaker: 'David Chen',
        timestamp: '00:21:18',
        text: 'It also cuts our projected monthly infra cost by roughly 30% because we avoid running two managed clusters.',
      },
    ],
    meetingId: 'mtg-db-arch',
    meetingTitle: 'Backend Database Architecture Review',
    date: '2026-12-08',
    owner: 'David Chen',
    approvedBy: 'Ananya Rao',
    relatedTaskId: 'act-rds',
    status: 'Approved',
    confidence: 'High',
    sourceType: 'explicit',
    versions: [
      {
        version: 'v1.0',
        date: '2026-12-08',
        author: 'Ananya Rao',
        note: 'Initial decision approved during Backend Database Architecture Review.',
        status: 'Approved',
      },
    ],
    isSample: true,
  },
  {
    id: 'dec-viewer-pricing',
    title: 'Include free read-only viewers on paid plans',
    summary:
      'Charge only for editor seats ($24/editor/month) while allowing unlimited read-only stakeholders to browse decision history at no extra cost.',
    reasoning:
      'Pilot customers hesitated to invite cross-functional stakeholders under per-seat pricing. DecisionTrace works best when the whole team can verify why a decision was made.',
    alternatives: [
      'Strict per-seat billing at $18/user/month — superseded after pilot feedback showed it discouraged org-wide adoption.',
    ],
    evidenceQuote:
      "We previously planned strict per-seat billing at $18/user. Instead, let's revise pricing so read-only viewers are free and only editors who analyze meetings are billed.",
    evidenceSpeaker: 'Ananya Rao',
    evidenceTimestamp: '00:11:48',
    supportingQuotes: [
      {
        speaker: 'Elena Brooks',
        timestamp: '00:03:05',
        text: 'Three design partners told us they hesitate to invite stakeholders if every read-only viewer counts as a paid seat.',
      },
      {
        speaker: 'Samir Kulkarni',
        timestamp: '00:07:22',
        text: 'DecisionTrace loses value if only managers can look up why a decision was made.',
      },
    ],
    meetingId: 'mtg-pricing-v2',
    meetingTitle: 'Q1 Packaging & Team Pricing Sync',
    date: '2026-12-12',
    owner: 'Elena Brooks',
    approvedBy: 'Ananya Rao',
    relatedTaskId: 'act-pricing',
    status: 'Revised',
    confidence: 'High',
    sourceType: 'explicit',
    versions: [
      {
        version: 'v1.0',
        date: '2026-11-28',
        author: 'Elena Brooks',
        note: 'Initial proposal: flat $18/user/month across all workspace members.',
        status: 'Superseded',
      },
      {
        version: 'v2.0',
        date: '2026-12-12',
        author: 'Ananya Rao',
        note: 'Revised to free read-only viewers and $24/editor/month after pilot feedback.',
        status: 'Approved',
      },
    ],
    isSample: true,
  },
  {
    id: 'dec-mandatory-review',
    title: 'Require human review before saving AI-extracted decisions',
    summary:
      'Extracted decisions, reasons, and action items always open as editable drafts before entering the permanent Decision Library.',
    reasoning:
      'Prevents unverified AI interpretations from entering the system of record as established organizational facts, building user trust.',
    alternatives: [
      'Auto-publish extracted decisions directly to the library — rejected after usability testing raised accuracy concerns.',
    ],
    evidenceQuote:
      'Also, users should edit extracted decisions before saving them to the Decision Library. No auto-publishing AI drafts as verified facts.',
    evidenceSpeaker: 'Maya Patel',
    evidenceTimestamp: '00:14:28',
    supportingQuotes: [
      {
        speaker: 'Ananya Rao',
        timestamp: '00:18:03',
        text: 'Decided. Draft review step is mandatory after meeting analysis.',
      },
    ],
    meetingId: 'mtg-onboarding',
    meetingTitle: 'Design Critique: Evidence & Citations UX',
    date: '2026-12-17',
    owner: 'Maya Patel',
    approvedBy: 'Ananya Rao',
    relatedTaskId: 'act-citations',
    status: 'Approved',
    confidence: 'High',
    sourceType: 'explicit',
    versions: [
      {
        version: 'v1.0',
        date: '2026-12-17',
        author: 'Ananya Rao',
        note: 'Approved as core product principle during Design Critique.',
        status: 'Approved',
      },
    ],
    isSample: true,
  },
  {
    id: 'dec-flat-pricing-old',
    title: 'Flat $18/user per-seat pricing',
    summary: 'Original pre-pilot pricing draft billing every workspace member identically.',
    reasoning: 'Superseded because pilot teams delayed inviting read-only stakeholders.',
    alternatives: [],
    evidenceQuote:
      'We previously planned strict per-seat billing at $18/user. Instead, let\'s revise pricing so read-only viewers are free and only editors who analyze meetings are billed.',
    evidenceSpeaker: 'Ananya Rao',
    evidenceTimestamp: '00:11:48',
    supportingQuotes: [],
    meetingId: 'mtg-pricing-v2',
    meetingTitle: 'Q1 Packaging & Team Pricing Sync',
    date: '2026-11-28',
    owner: 'Elena Brooks',
    approvedBy: 'Ananya Rao',
    relatedTaskId: null,
    status: 'Superseded',
    confidence: 'Medium',
    sourceType: 'inferred',
    versions: [
      {
        version: 'v1.0',
        date: '2026-11-28',
        author: 'Elena Brooks',
        note: 'Drafted prior to design partner pricing interviews.',
        status: 'Proposed',
      },
      {
        version: 'v1.1',
        date: '2026-12-12',
        author: 'Ananya Rao',
        note: 'Superseded by editor-based billing with free read-only viewers.',
        status: 'Superseded',
      },
    ],
    isSample: true,
  },
  {
    id: 'dec-defer-offline',
    title: 'Defer offline mobile audio recording to Q2',
    summary:
      'Keep the initial release focused on the web workspace and transcript ingestion before building native offline recording.',
    reasoning: 'Protects delivery scope so the core web application ships cleanly first.',
    alternatives: ['Build offline recording in Q1 — deferred due to scope.'],
    evidenceQuote:
      "Let's defer offline audio recording to Q2 so we ship the core web workspace cleanly first.",
    evidenceSpeaker: 'Samir Kulkarni',
    evidenceTimestamp: '00:09:12',
    supportingQuotes: [],
    meetingId: 'mtg-mobile-nav',
    meetingTitle: 'Mobile Navigation & Offline Notes Check-in',
    date: '2026-12-20',
    owner: 'Samir Kulkarni',
    approvedBy: 'Pending confirmation',
    relatedTaskId: 'act-mobile-qa',
    status: 'Proposed',
    confidence: 'Medium',
    sourceType: 'explicit',
    versions: [
      {
        version: 'v1.0',
        date: '2026-12-20',
        author: 'Samir Kulkarni',
        note: 'Proposed during Mobile Navigation Check-in; awaiting broader sign-off.',
        status: 'Proposed',
      },
    ],
    isSample: true,
  },
];

export const SAMPLE_ACTIONS = [
  {
    id: 'act-schema',
    title: 'Draft PostgreSQL migration checklist and schema diagram',
    owner: 'Maya Patel',
    meetingId: 'mtg-db-arch',
    meetingTitle: 'Backend Database Architecture Review',
    decisionId: 'dec-postgres',
    dueDate: '2026-12-11',
    status: 'Completed',
    isSample: true,
  },
  {
    id: 'act-rds',
    title: 'Provision staging PostgreSQL instance with automated backups',
    owner: 'David Chen',
    meetingId: 'mtg-db-arch',
    meetingTitle: 'Backend Database Architecture Review',
    decisionId: 'dec-postgres',
    dueDate: '2026-12-14',
    status: 'In progress',
    isSample: true,
  },
  {
    id: 'act-pricing',
    title: 'Update pricing page draft and share with pilot customers',
    owner: 'Elena Brooks',
    meetingId: 'mtg-pricing-v2',
    meetingTitle: 'Q1 Packaging & Team Pricing Sync',
    decisionId: 'dec-viewer-pricing',
    dueDate: '2026-12-20',
    status: 'In progress',
    isSample: true,
  },
  {
    id: 'act-citations',
    title: 'Finalize citation badge and empty-state copy',
    owner: 'Maya Patel',
    meetingId: 'mtg-onboarding',
    meetingTitle: 'Design Critique: Evidence & Citations UX',
    decisionId: 'dec-mandatory-review',
    dueDate: '2026-12-22',
    status: 'To do',
    isSample: true,
  },
  {
    id: 'act-timestamps',
    title: 'Implement timestamp anchoring for uploaded TXT transcripts',
    owner: 'David Chen',
    meetingId: 'mtg-onboarding',
    meetingTitle: 'Design Critique: Evidence & Citations UX',
    decisionId: 'dec-mandatory-review',
    dueDate: '2026-12-28',
    status: 'To do',
    isSample: true,
  },
  {
    id: 'act-roles',
    title: 'Add viewer vs. editor permissions spec to January backlog',
    owner: 'Samir Kulkarni',
    meetingId: 'mtg-pricing-v2',
    meetingTitle: 'Q1 Packaging & Team Pricing Sync',
    decisionId: 'dec-viewer-pricing',
    dueDate: '2026-12-29',
    status: 'To do',
    isSample: true,
  },
  {
    id: 'act-mobile-qa',
    title: 'QA mobile drawer navigation and responsive stacked tables',
    owner: 'Maya Patel',
    meetingId: 'mtg-mobile-nav',
    meetingTitle: 'Mobile Navigation & Offline Notes Check-in',
    decisionId: 'dec-defer-offline',
    dueDate: '2026-12-26',
    status: 'In progress',
    isSample: true,
  },
];

export const SAMPLE_TIMELINE = [
  {
    id: 'tl-1',
    type: 'created',
    date: '2026-11-28',
    title: 'Flat $18/user pricing draft created',
    description: 'Initial pre-pilot pricing model recorded before stakeholder interviews.',
    decisionId: 'dec-flat-pricing-old',
    actor: 'Elena Brooks',
    isSample: true,
  },
  {
    id: 'tl-2',
    type: 'created',
    date: '2026-12-08',
    title: 'Decision created: Adopt PostgreSQL 16 as primary database',
    description: 'Captured from Backend Database Architecture Review with 3 supporting quotes.',
    decisionId: 'dec-postgres',
    actor: 'David Chen',
    isSample: true,
  },
  {
    id: 'tl-3',
    type: 'approved',
    date: '2026-12-08',
    title: 'Decision approved: Adopt PostgreSQL 16 as primary database',
    description: 'Approved with JSONB and pgvector; MongoDB and DynamoDB ruled out.',
    decisionId: 'dec-postgres',
    actor: 'Ananya Rao',
    isSample: true,
  },
  {
    id: 'tl-4',
    type: 'superseded',
    date: '2026-12-12',
    title: 'Decision superseded: Flat $18/user per-seat pricing',
    description: 'Replaced after pilot partners flagged friction inviting read-only stakeholders.',
    decisionId: 'dec-flat-pricing-old',
    actor: 'Ananya Rao',
    isSample: true,
  },
  {
    id: 'tl-5',
    type: 'revised',
    date: '2026-12-12',
    title: 'Decision revised: Free read-only viewers on paid plans',
    description: 'Switched to editor-based billing ($24/editor/month) with unlimited viewers.',
    decisionId: 'dec-viewer-pricing',
    actor: 'Ananya Rao',
    isSample: true,
  },
  {
    id: 'tl-6',
    type: 'approved',
    date: '2026-12-17',
    title: 'Decision approved: Mandatory human review for AI drafts',
    description: 'All extracted decisions open as editable drafts prior to library publication.',
    decisionId: 'dec-mandatory-review',
    actor: 'Ananya Rao',
    isSample: true,
  },
  {
    id: 'tl-7',
    type: 'created',
    date: '2026-12-20',
    title: 'Decision proposed: Defer offline mobile audio recording to Q2',
    description: 'Logged from Mobile Navigation & Offline Notes Check-in; awaiting confirmation.',
    decisionId: 'dec-defer-offline',
    actor: 'Samir Kulkarni',
    isSample: true,
  },
];

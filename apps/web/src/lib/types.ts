/** What Vitrin's API answers, as far as the pages read it (its handlers return open objects). */
import type { Content, Lang } from "./resume";

export interface Resume {
  id: string;
  title: string;
  kind: "master" | "variant";
  parent_id: string | null;
  parent_title?: string | null;
  target_job: { title?: string | null; company?: string | null } | null;
  languages: Lang[];
  version: number;
  updated_at: string;
  deleted_at: string | null;
}

export interface ResumeDetail extends Resume {
  current_version: { id: string; version_no: number; created_by: string; content: Content };
}

/** One change in the résumé a copy came from, that the copy does not have. */
export interface BaseOffer {
  id: string;
  section: string;
  kind: "add" | "change" | "remove";
  title: string;
  before: unknown;
  after: unknown;
  /** The person also changed this place in the copy; taking the base's text replaces their words. */
  own: boolean;
}

export interface BaseChanges {
  base: { id: string; title: string; version_id: string; version_no: number };
  offers: BaseOffer[];
  content: Content;
  base_content: Content;
}

export interface NextStep {
  key: string;
  kind: "comments" | "link_ends" | "base_changed" | "import_ready" | "milestone" | "not_sent";
  ref: string;
  resume_id: string | null;
  title: string;
  count: number;
  date: string | null;
}

export interface Version {
  id: string;
  version_no: number;
  created_by: string;
  created_at: string;
}

export interface Fact {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  provenance: string;
  /** "masir:milestone:…" when another product said it. */
  evidence_ref: string | null;
  status: "confirmed" | "pending" | "rejected";
  confidence: number | null;
  import_id: string | null;
  created_at: string;
}

export interface Term {
  id: string;
  kind: string;
  fa: string;
  en: string;
  is_system: boolean;
}

export interface Import {
  id: string;
  kind: string;
  status: "parsing" | "scanning" | "ready" | "applied" | "discarded" | "failed";
  error: string | null;
  extraction: { method: "ai" | "basic"; facts: number; basics: Record<string, string> } | null;
  conflicts: { type: string; existing_fact_id: string }[] | null;
  created_at: string;
}

export interface Finding {
  type: string;
  severity: "high" | "medium" | "low";
  field: string;
}

export interface Analysis {
  score: number;
  category_scores: Record<string, number | null>;
  findings: Finding[];
}

export interface Suggestion {
  id: string;
  path: string;
  before: string;
  after: string;
}

export interface Rewrite {
  evidence?: { id: string; label: string; position: number }[];
  rewritten_text: string;
  needs_user_clarification: boolean;
  clarification_question: string | null;
  suggestion_id: string | null;
}

export interface Change {
  path: string;
  change: "reordered" | "suggested";
  before?: string;
  after?: string;
  suggestion_id?: string;
}

export interface Tailoring {
  tailoring_id: string;
  job_title: string | null;
  company: string | null;
  jaryan_job_id: string | null;
  master_id: string;
  variant_id: string;
  mode: "conservative" | "balanced";
  language: Lang;
  coverage: { have: string[]; maybe: string[]; missing: string[] };
  confirmed_from_facts?: string[];
  needs_confirmation: string[];
  changes: Change[];
  created_at: string;
}

/** Longer work for the assistant. A list of them comes without `input` and `result`. */
export interface Task {
  id: string;
  kind: "tailor" | "letter" | "story";
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  step: string | null;
  done: number;
  total: number;
  error: string | null;
  created_at: string;
  input?: {
    user_story?: string;
    language?: Lang;
    job_text?: string;
    job?: { text?: string };
    mode?: string;
  };
  result?: { tailoring_id?: string; letter_id?: string; content?: Content; removed?: string[] } | null;
}

export interface Letter {
  id: string;
  evidence?: Rewrite["evidence"];
  resume_id: string;
  tailoring_id: string | null;
  language: Lang;
  tone: "formal" | "friendly";
  length: "short" | "standard";
  content: string;
  created_at: string;
  job_title?: string | null;
  company?: string | null;
}

export const EXPORT_FORMATS = ["pdf", "docx", "txt", "md", "json", "vitrin", "tex", "png", "zip"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export interface Export {
  id: string;
  resume_id: string;
  version_id?: string | null;
  version_no?: number | null;
  format: ExportFormat;
  language: Lang;
  paper_size: string;
  round_trip_score: number | null;
  status: string;
  created_at: string;
}

export interface Page {
  configured: boolean;
  id?: string;
  username: string;
  url?: string;
  theme: "day" | "night" | "dark-blue";
  status: "draft" | "published" | "unlisted" | "unpublished" | "suspended";
  indexable?: boolean;
  resume_id?: string | null;
  published_at?: string | null;
  suspended_reason?: string | null;
  contact_enabled: boolean;
}

export interface Message {
  id: string;
  sender_name: string;
  sender_contact: string;
  message: string;
  status: "new" | "read" | "archived" | "spam";
  created_at: string;
}

export interface PageBadge {
  id: string;
  source: string;
  kind: string;
  /** Where anyone can check it; not every product gives one. */
  url: string | null;
  shown: boolean;
  /** The month it reached Vitrin. */
  date: string;
}

export interface PublicPage {
  username: string;
  theme: Page["theme"];
  contact_enabled: boolean;
  indexable: boolean;
  profile: {
    full_name: string;
    headline: string;
    summary: string;
    city: string;
    experience: { company: string; position: string; start_date: string; end_date: string; highlights: string[] }[];
    education: { institution: string; degree: string; field_of_study: string; start_date: string; end_date: string }[];
    projects: { name: string; description: string; highlights: string[] }[];
    certificates: { name: string; issuer: string }[];
    skills: string[];
  };
  badges: { source: string; kind: string; url: string }[];
}

export interface ShareLink {
  id: string;
  resume_id: string;
  mode: "latest" | "fixed_version";
  version_no: number | null;
  purpose: string | null;
  allow_download: boolean;
  show_contacts: boolean;
  allow_comments: boolean;
  card: boolean;
  /** Has a password. */
  locked: boolean;
  by_mail: boolean;
  /** Only an address the person chose can be shown again. */
  url: string | null;
  view_count: number;
  download_count: number;
  last_viewed_at: string | null;
  revoked_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface SharedResume {
  title: string;
  languages: Lang[];
  content: Content;
  allow_download: boolean;
  allow_comments: boolean;
  lines: { path: string; text: string }[];
  expires_at: string;
}

export interface ShareComment {
  id: string;
  resume_id: string;
  path: string | null;
  quote: string | null;
  author: string;
  text: string;
  proposal: string | null;
  status: "open" | "accepted" | "closed";
  created_at: string;
}

export interface Sending {
  id: string;
  resume_id: string;
  link_id: string | null;
  version_no: number;
  to: string;
  subject: string;
  status: string;
  created_at: string;
}

export interface Entitlements {
  plan: string;
  org_id: string | null;
  limits: { tailorings_per_month: number | null };
  usage: { tailorings_per_month: number };
}

export interface Ticket {
  id: string;
  email?: string;
  category: string;
  subject: string;
  message: string;
  status: "open" | "answered";
  answer: string | null;
  answered_at: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  page_id: string;
  username: string;
  page_status: Page["status"];
  reason: string;
  details: string;
  created_at: string;
}

/** The other Resana products connected here, with the address of their pages. */
export type Partners = Partial<Record<"jaryan" | "masir" | "jooya", { name: { fa: string; en: string }; url: string }>>;

/** An opening in Jaryan. */
export interface Job {
  id: string;
  title: string;
  company: string | null;
  closed: boolean;
  summary_only: boolean;
}

/** A finished step of the person's plan in Masir. `skills` is null when Masir gives no names. */
export interface Milestone {
  id: string;
  roadmap_id: string;
  milestone_id: string;
  finished_at: string;
  skills: { fa: string; en: string }[] | null;
}

export interface Visits {
  total: number;
  recent: number;
  days: { date: string; visits: number }[];
}

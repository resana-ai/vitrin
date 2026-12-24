/** What readers in one kind of work look for first. Each point is met or not by what the résumé says; nothing is rated. */
import { type Content, highlights, type ListName, NUMBER, own, rows } from "./resume";

export const JOB_TYPES = ["software", "design", "management", "sales", "academic"] as const;
export type JobType = (typeof JOB_TYPES)[number];

const WANTED = {
  software: ["projects", "skills", "portfolio", "numbers"],
  design: ["portfolio", "projects", "summary", "skills"],
  management: ["team", "numbers", "summary", "education"],
  sales: ["numbers", "summary", "team", "skills"],
  academic: ["publications", "education", "teaching", "projects"],
} as const satisfies Record<JobType, readonly string[]>;
export type PointName = (typeof WANTED)[JobType][number];

export interface Point {
  name: PointName;
  met: boolean;
  /** The section where the person can do something about it. */
  at: string;
}

const TEAM = /\b(team|led|managed|mentor|supervis)|تیم|مدیریت|سرپرست|هدایت/i;
const TEACHING = /\b(teach|lectur|instructor|tutor)|تدریس|مدرس|استاد/i;

export function pointsFor(content: Content, type: JobType): Point[] {
  const seen = (list: ListName) => rows(content, list).filter((item) => item.hidden !== true);
  const both = (value: unknown) => `${own(value, "fa")} ${own(value, "en")}`.trim();
  const jobs = seen("experience");
  const lines = jobs.flatMap((item) => highlights(item).filter((line) => !line.hidden).map((line) => both(line.text)));
  const links = content.basics?.contacts?.links?.filter((link) => link?.url) ?? [];
  const all: Record<PointName, [boolean, string]> = {
    projects: [seen("projects").length > 0, "section-projects"],
    portfolio: [links.length > 0 || seen("projects").some((item) => !!item.url), "section-basics"],
    skills: [seen("skills").length >= 5, "section-skills"],
    numbers: [lines.filter((line) => NUMBER.test(line)).length >= 3, "section-experience"],
    team: [lines.some((line) => TEAM.test(line)), "section-experience"],
    publications: [seen("publications").length > 0, "section-more"],
    education: [seen("education").length > 0, "section-education"],
    summary: [!!both(content.basics?.summary), "section-basics"],
    teaching: [[...lines, ...jobs.map((item) => both(item.position))].some((line) => TEACHING.test(line)), "section-experience"],
  };
  return WANTED[type].map((name) => ({ name, met: all[name][0], at: all[name][1] }));
}

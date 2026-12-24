/**
 * All site content lives here so copy and links are easy to update
 * without touching components. Pulled from Sebin's resume, LinkedIn
 * and GitHub (verified repo list, Sep 2026).
 */

import type { Dictionary } from "@/lib/i18n/types";

export const profile = {
  name: "Sebin Mathew",
  firstName: "Sebin",
  role: "Full-stack developer and software engineer",
  location: "Kottayam, Kerala, India",
  email: "Sebinmathew543@gmail.com",
  /** Phone number is deliberately not published on the web page; it stays in the résumé PDF. */
  degree: "B.Tech in Computer Science & Engineering",
  college: "College of Engineering Chengannur",
  collegeShort: "CEC Chengannur",
  cgpa: 8.6,
  classOf: 2028,
  /** Short line shown under the name in the hero. */
  tagline: "Building full-stack web applications, browser extensions, and local security tooling.",
  /** Scannable keyword chips under the tagline. */
  focus: [
    "cybersecurity",
    "backend systems",
    "automation",
    "privacy-first",
    "frontend",
    "full-stack",
  ],
  /** One paragraph for the About section. */
  bio: [
    "I’m a Computer Science student. My recent work spans browser-side prompt compression, an edge incident response dashboard powered by local Ollama models.",
    "I coordinate technical projects for FOCES CEC.",
  ],
} as const;

export const links = {
  github: { label: "GitHub", href: "https://github.com/sebin-gg", handle: "@sebin-gg" },
  linkedin: {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/sebin-gg",
    handle: "/in/sebin-gg",
  },
  x: { label: "X", href: "https://x.com/Sebinmgg", handle: "@Sebinmgg" },
  mastodon: {
    label: "Mastodon",
    href: "https://mastodon.social/@sebinmathew",
    handle: "@sebinmathew",
  },
  leetcode: {
    label: "LeetCode",
    href: "https://leetcode.com/u/sebin_mathew",
    handle: "sebin_mathew",
  },
  devto: {
    label: "DEV Community",
    href: "https://dev.to/sebin_mathew_33808dbc3817",
    handle: "sebin_mathew",
  },
  kaggle: {
    label: "Kaggle",
    href: "https://www.kaggle.com/sebinmathew1",
    handle: "sebinmathew1",
  },
  hackerrank: {
    label: "HackerRank",
    href: "https://www.hackerrank.com/profile/sebinmathew543",
    handle: "sebinmathew543",
  },
  stackoverflow: {
    label: "Stack Overflow",
    href: "https://stackoverflow.com/users/27457042/sebinmathew",
    handle: "sebinmathew",
  },
  medium: {
    label: "Medium",
    href: "https://medium.com/@sebinmathew543",
    handle: "@sebinmathew543",
  },
  hashnode: {
    label: "Hashnode",
    href: "https://hashnode.com/@sebin-gg",
    handle: "@sebin-gg",
  },
  producthunt: {
    label: "Product Hunt",
    href: "https://www.producthunt.com/@sebin_gg",
    handle: "@sebin_gg",
  },
  linktree: {
    label: "Linktree",
    href: "https://linktr.ee/sebinmathew",
    handle: "sebinmathew",
  },
  reddit: {
    label: "Reddit",
    href: "https://www.reddit.com/user/banned_accounts",
    handle: "u/banned_accounts",
  },
  geeksforgeeks: {
    label: "GeeksforGeeks",
    href: "https://www.geeksforgeeks.org/profile/sebinmatxya6",
    handle: "sebinmatxya6",
  },
  hackerearth: {
    label: "HackerEarth",
    href: "https://www.hackerearth.com/@sebinmathew543",
    handle: "@sebinmathew543",
  },
  mulearn: {
    label: "μLearn",
    href: "https://app.mulearn.org/profile/sebinmathew-2@mulearn",
    handle: "sebinmathew-2@mulearn",
  },
  devpost: {
    label: "Devpost",
    href: "https://devpost.com/sebinmathew543",
    handle: "sebinmathew543",
  },
  codechef: {
    label: "CodeChef",
    href: "https://www.codechef.com/users/sebin_mathew",
    handle: "sebin_mathew",
  },
  unstop: {
    label: "Unstop",
    href: "https://unstop.com/u/sebinmat8629",
    handle: "sebinmat8629",
  },
  fossunited: {
    label: "FOSS United",
    href: "https://fossunited.org/u/sebin_mathew",
    handle: "sebin_mathew",
  },
  quora: {
    label: "Quora",
    href: "https://www.quora.com/profile/Sebin-Mathew-74",
    handle: "Sebin-Mathew-74",
  },
  wellfound: {
    label: "Wellfound",
    href: "https://wellfound.com/u/sebin-mathew",
    handle: "sebin-mathew",
  },
  youtube: {
    label: "YouTube",
    href: "https://www.youtube.com/@sebinmathew183",
    handle: "@sebinmathew183",
  },
  hashnodeBlog: {
    label: "Hashnode blog",
    href: "https://sebin-gg.hashnode.dev",
    handle: "sebin-gg",
  },
  wordpress: {
    label: "WordPress",
    href: "https://sebingg.wordpress.com",
    handle: "sebingg",
  },
  email: {
    label: "Email",
    href: `mailto:${profile.email}`,
    handle: profile.email,
  },
} as const;

/**
 * JSON-LD `sameAs` identity graph: every https profile URL in `links`,
 * deduped. Both layouts read this instead of deriving their own lists so
 * the root and localized Person nodes can never drift apart.
 */
export const sameAs = [
  ...new Set(
    Object.values(links)
      .filter((link) => link.href.startsWith("https://"))
      .map((link) => link.href),
  ),
];

export const resumeUrl = "/resume.pdf";

export type TimelineItem = {
  title: string;
  org: string;
  href?: string;
  /** Human-readable date range, e.g. "Apr 2026 – present". */
  period: string;
  summary: string[];
  kind: "work" | "program";
};

export const timeline: TimelineItem[] = [
  {
    title: "Project Coordinator",
    org: "FOCES CEC",
    href: "https://foces.ceconline.edu/#execom",
    period: "Apr 2026 – present",
    kind: "work",
    summary: [
      "Coordinate engineering projects and technical workshops for the student computer science association.",
      "Organize hackathons and community build sessions across campus.",
    ],
  },
  {
    title: "Student Ambassador",
    org: "CampusCrew",
    period: "Dec 2025 – Apr 2026",
    kind: "work",
    summary: [
      "Connect engineering peers with open-source roadmaps, hackathons, and technical bootcamps.",
    ],
  },
  {
    title: "Backend & AI Engineer",
    org: "Project Aegis — 10-hour hackathon",
    period: "2025",
    kind: "program",
    summary: [
      "Engineered an on-device incident response dashboard with a three-person team during a 10-hour hackathon.",
      "Integrated local Ollama LLMs to classify simulated attacks and output actionable firewall rules without cloud APIs.",
    ],
  },
  {
    title: "Participant",
    org: "OWASP Kerala Bootcamp 2025",
    period: "2025",
    kind: "program",
    summary: [
      "Conducted web vulnerability assessments, OSINT recon, and active network penetration labs.",
      "Deployed controlled phishing simulations with Gophish and mapped network perimeters with Nmap.",
    ],
  },
  {
    title: "Top 22 Finalist",
    org: "TinkerHub Useless Projects 2.0",
    period: "Aug 2025",
    kind: "program",
    summary: [
      "Built TortoiseLang (slowlang) — a satirical programming language and IDE enforcing typing cadence with real-time velocity monitoring and ASCII feedback.",
      "Finished in the top 22 of 1,721 submissions at TinkerHub Useless Projects 2.0 for creative software engineering and humorous event-driven architecture.",
    ],
  },
  {
    title: "Winner",
    org: "Bugsmash 2025, IEEE CS SB CEC",
    period: "2025",
    kind: "program",
    summary: ["Won Bugsmash 2025 at IEEE CS SB CEC."],
  },
  {
    title: "Global Nominee",
    org: "NASA Space Apps Challenge 2025",
    href: "https://www.spaceappschallenge.org",
    period: "2025",
    kind: "program",
    summary: ["Named a global nominee for the NASA Space Apps Challenge 2025."],
  },
  {
    title: "Campus Crew Member",
    org: "HackerRank",
    period: "2026",
    kind: "program",
    summary: ["Joined HackerRank as a Campus Crew Member."],
  },
] as const;

export type Project = {
  name: string;
  tagline: string;
  description: string;
  stack: string[];
  href: string;
  demo?: string;
  highlight?: string;
};

export const projects: Project[] = [
  {
    name: "TortoiseLang (slowlang)",
    tagline: "A language that punishes fast typing",
    description:
      "Satirical Python-like language and Tkinter IDE that enforces a 30 WPM typing cap. Type faster and the ASCII turtle rage-locks you out for 2 seconds, then mocks you in haiku. The zero-install web demo plays by the same rules. Published on npm and PyPI: 600+ installs in its first month.",
    stack: ["Python", "Tkinter", "pytest"],
    href: "https://github.com/sebin-gg/slowlang",
    demo: "https://sebin-gg.github.io/slowlang/",
    highlight: "Top 22 of 1,721 · Useless Projects 2.0",
  },
  {
    name: "Event Tracker",
    tagline: "FOCES event platform",
    description:
      "Full-stack event manager built for the FOCES Volunteer Project. FastAPI + Pydantic backend with two endpoints, live search filter and localStorage persistence on the front end. Live on GitHub Pages.",
    stack: ["FastAPI", "React", "Tailwind CSS", "Vite"],
    href: "https://github.com/sebin-gg/Event-Tracker",
    demo: "https://sebin-gg.github.io/Event-Tracker/",
  },
  {
    name: "Kindred",
    tagline: "Community impact tracker",
    description:
      "Volunteers log impact across six tracks at 10 points per journal entry, earning titles from their top three. Express 5 REST API behind bcrypt hashing, 7-day JWTs and three rate-limit tiers: 300, 120 and 20 requests per 15 minutes.",
    stack: ["Express 5", "React 19", "MongoDB", "JWT"],
    href: "https://github.com/sebin-gg/kindred",
    demo: "https://kindred-seven-pi.vercel.app/",
  },
  {
    name: "Aegis",
    tagline: "Cyber threat dashboard with local AI",
    description:
      "Simulated SOC dashboard: streaming attack-log feed, a one-button incident workflow, copyable iptables mitigations and an auto-generated CISO post-mortem. Optional analysis via local Ollama (qwen2.5:3b), with static fallbacks for five threat types.",
    stack: ["Next.js 16", "React 19", "TypeScript", "Ollama"],
    href: "https://github.com/sebin-gg/Aegis",
    highlight: "security",
  },
  {
    name: "brevity-prompt",
    tagline: "Chrome extension that trims prompts",
    description:
      "Compresses prompts in-browser for ChatGPT, Claude and Gemini: regex pre-clean plus a five-stage optimizer, fully local and network-free. Ollama or the containerized companion joins only past 280 characters, racing a 3-second deadline.",
    stack: ["JavaScript", "Chrome MV3", "FastAPI"],
    href: "https://github.com/sebin-gg/brevity-prompt",
    highlight: "privacy",
  },
  {
    name: "ShyUI",
    tagline: "Tray app that hides title bars of maximized windows",
    description:
      "One 695-line C# file on the Win32 API: polls the foreground window every 50 ms and parks maximized title bars 40 px above the screen edge. Mouse to the top 2 px slides the bar back down; Ctrl+Alt+S pauses, Ctrl+Alt+T toggles per app.",
    stack: ["C#", "Windows Forms", "Win32 API"],
    href: "https://github.com/sebin-gg/shyui",
  },
] as const;

export const skills: { group: string; items: string[] }[] = [
  {
    group: "Languages",
    items: ["TypeScript", "JavaScript", "Python", "SQL", "Bash", "HTML5", "CSS3", "C#"],
  },
  {
    group: "Backend & APIs",
    items: ["Node.js", "Express", "FastAPI", "REST APIs", "Pydantic"],
  },
  {
    group: "Frontend",
    items: ["React", "Next.js", "Tailwind CSS", "Tkinter", "Windows Forms"],
  },
  {
    group: "Security & systems",
    items: [
      "OWASP",
      "Nmap",
      "Gophish",
      "TryHackMe",
      "OSINT",
      "Linux admin",
      "Network engineering",
      "OpenCV",
    ],
  },
  {
    group: "Data & tooling",
    items: [
      "PostgreSQL",
      "MongoDB",
      "SQLite",
      "Git & GitHub",
      "GitHub Actions",
      "Podman",
      "pytest",
      "Chrome MV3",
    ],
  },
  {
    group: "Performance",
    items: ["Lighthouse", "Core Web Vitals", "Performance budgets"],
  },
  {
    group: "Soft skills",
    items: [
      "Project coordination",
      "Event organization",
      "Team collaboration",
      "Community building",
    ],
  },
  {
    group: "Spoken languages",
    items: ["English", "Hindi", "Malayalam"],
  },
] as const;

export const navItems = [
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Communities", href: "#communities" },
  { label: "Skills", href: "#skills" },
  { label: "Terminal", href: "#terminal" },
  { label: "Contact", href: "#contact" },
  { label: "Blog", href: "/blog" },
] as const;

/**
 * Communities and programs from Sebin’s work outside the classroom.
 */
export type Community = {
  name: string;
  role: string;
  href?: string;
};

/** The hackathon organizer’s official site. Blog copy links the same URL, so
 * it is defined once here and interpolated into the post body. */
export const tinkerHubUrl = "https://www.tinkerhub.org";

export const communities: readonly Community[] = [
  { name: "FOCES CEC", role: "Project Coordinator" },
  { name: "CampusCrew", role: "Student Ambassador" },
  { name: "OWASP Kerala", role: "Bootcamp trainee 2025" },
  {
    name: "TinkerHub",
    role: "Top 22, Useless Projects 2.0",
    href: tinkerHubUrl,
  },
];

/**
 * Recommendations from people Sebin has worked with. The section stays
 * hidden until he has a real quote to share.
 */
export type Recommendation = {
  quote: string;
  name: string;
  context: string;
};

export const recommendations: Recommendation[] = [];

/**
 * English terminal reply templates. Every other locale mirrors this shape in
 * `src/lib/i18n/<locale>.json`; `fill()` substitutes the `{placeholder}` tokens.
 * Command tokens themselves stay untranslated.
 */
export const terminalResponses = {
  help: "Try: {commands}. Type a command and press Enter.",
  whoami: "{name} — {role}, {location}.",
  about: "{bio}",
  projects: "Latest: {project} — {tagline}. {count} projects below.",
  skills: "{items} — full toolbox below.",
  experience: "Now: {title} at {org}. {count} stops below.",
  resume: "Resume PDF is at {url} — header button downloads it too.",
  contact: "Email {email} — GitHub {handle}.",
  unknown: "Unknown command: {command}. Type help.",
} as const;

export type TerminalResponseKey = keyof typeof terminalResponses;

export type TerminalResponses = Record<TerminalResponseKey, string>;

// skipcq: JS-0067 — module-scoped function, not a global declaration
function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/**
 * Commands the playground terminal understands. Static lookup table, no
 * parsing cost.
 */
export const terminalCommands = [
  "help",
  "whoami",
  "skills",
  "about",
  "projects",
  "experience",
  "resume",
  "contact",
  "clear",
] as const;

export type TerminalCommand = (typeof terminalCommands)[number];

type TerminalResult = { output: string; anchor: string | null; clear?: boolean };

/**
 * Prose the terminal interpolates into its reply templates. The templates
 * ({role}, {bio}, …) are translated per locale, so the values filling them
 * have to be too — otherwise a Malayalam reply is half English. Project names,
 * orgs and tool names stay in the source data: they are proper nouns.
 */
export type TerminalFacts = {
  role: string;
  location: string;
  bio: string;
  projectTagline: string;
  skillItems: string;
  currentTitle: string;
};

const englishFacts: TerminalFacts = {
  role: profile.role,
  location: profile.location,
  bio: profile.bio[0],
  projectTagline: projects[0].tagline,
  skillItems: skills[0].items.slice(0, 4).join(", "),
  currentTitle: timeline[0].title,
};

/** Builds the terminal's interpolated values from a locale dictionary. */
export const terminalFacts = (dict: Dictionary): TerminalFacts => ({
  role: dict.hero.role,
  location: dict.footer.location,
  bio: dict.about.bio[0],
  projectTagline: dict.projects.taglines[0],
  skillItems: englishFacts.skillItems,
  currentTitle: dict.experience.roles[0],
});

// skipcq: JS-0067 — module-scoped function, not a global declaration
function terminalTable(
  responses: TerminalResponses,
  facts: TerminalFacts,
): Record<TerminalCommand, TerminalResult> {
  return {
    help: {
      output: fill(responses.help, { commands: terminalCommands.join("  ") }),
      anchor: null,
    },
    whoami: {
      output: fill(responses.whoami, {
        name: profile.name,
        role: facts.role,
        location: facts.location,
      }),
      anchor: "#top",
    },
    about: {
      output: fill(responses.about, { bio: facts.bio }),
      anchor: "#top",
    },
    projects: {
      output: fill(responses.projects, {
        project: projects[0].name,
        tagline: facts.projectTagline,
        count: projects.length,
      }),
      anchor: "#projects",
    },
    skills: {
      output: fill(responses.skills, { items: facts.skillItems }),
      anchor: "#skills",
    },
    experience: {
      output: fill(responses.experience, {
        title: facts.currentTitle,
        org: timeline[0].org,
        count: timeline.length,
      }),
      anchor: "#experience",
    },
    resume: {
      output: fill(responses.resume, { url: resumeUrl }),
      anchor: null,
    },
    contact: {
      output: fill(responses.contact, {
        email: links.email.handle,
        handle: links.github.handle,
      }),
      anchor: "#contact",
    },
    clear: { output: "", anchor: null, clear: true },
  };
}

// skipcq: JS-0067 — module-scoped function, not a global declaration
function normalizeCommand(raw: string): string {
  const command = raw.trim().toLowerCase();
  return command === "" ? "help" : command;
}

// skipcq: JS-0067 — module-scoped function, not a global declaration
function unknownResult(command: string, responses: TerminalResponses): TerminalResult {
  return { output: fill(responses.unknown, { command }), anchor: null };
}

// skipcq: JS-0067 — module-scoped function, not a global declaration
export function runTerminalCommand(
  raw: string,
  responses: TerminalResponses = terminalResponses,
  facts: TerminalFacts = englishFacts,
): TerminalResult {
  const command = normalizeCommand(raw);
  const table: Record<string, TerminalResult> = terminalTable(responses, facts);
  // `Object.hasOwn` keeps prototype keys (`constructor`, `toString`,
  // `__proto__`) from resolving to inherited members, which would otherwise be
  // truthy and surface as a result with `output === undefined`.
  return Object.hasOwn(table, command) ? table[command] : unknownResult(command, responses);
}

const SITE_URL_FALLBACK = "https://sebin-gg.vercel.app";

// skipcq: JS-0067 — module-scoped function, not a global declaration
function parseHttpUrl(raw: string): URL {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("not http(s)");
    return url;
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL must be an absolute http(s) URL, got: "${raw}"`);
  }
}

/**
 * Canonical site origin. Validated at the configuration boundary so a bad
 * NEXT_PUBLIC_SITE_URL (empty or relative) can never leak into metadata,
 * hreflang alternates, or the sitemap as a relative URL.
 */
// skipcq: JS-0067 — module-scoped function, not a global declaration
export function resolveSiteUrl(env: string | undefined): string {
  const url = parseHttpUrl(env?.trim() || SITE_URL_FALLBACK);
  return url.pathname === "/" ? url.origin : `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

export const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const siteMeta = {
  title: "Sebin Mathew — full-stack developer & security tools",
  description:
    "Computer Science student at College of Engineering Chengannur. Building full-stack web applications, Chrome extensions, and local security tooling.",
} as const;

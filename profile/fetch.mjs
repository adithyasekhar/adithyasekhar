// Reads public GitHub data for the profile cards and saves it to profile/data/github.json.
// Needs GITHUB_TOKEN (the Actions token works). Without it, prints a note and exits cleanly.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await readFile(join(here, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN set: skipping fetch. Cards will use sample data.');
  process.exit(0);
}

const query = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
      totalCount
      nodes {
        name description url stargazerCount pushedAt
        primaryLanguage { name color }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login: config.username } }),
});
const body = await res.json();
if (!res.ok || body.errors) {
  console.error('GitHub API error:', JSON.stringify(body.errors || body));
  process.exit(1);
}

const u = body.data.user;
const cc = u.contributionsCollection;
const repos = u.repositories.nodes;

const langTotals = {};
for (const r of repos) {
  for (const e of r.languages.edges) {
    const k = e.node.name;
    langTotals[k] ??= { name: k, color: e.node.color || '#888888', size: 0 };
    langTotals[k].size += e.size;
  }
}

const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);

// Streaks, from the calendar itself.
let longest = { len: 0, start: null, end: null };
let run = { len: 0, start: null };
for (const d of days) {
  if (d.contributionCount > 0) {
    if (run.len === 0) run.start = d.date;
    run.len++;
    if (run.len > longest.len) longest = { len: run.len, start: run.start, end: d.date };
  } else run = { len: 0, start: null };
}
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount > 0) current++;
  else if (i === days.length - 1) continue; // today may not have activity yet
  else break;
}

const data = {
  fetchedAt: new Date().toISOString(),
  stats: {
    contributions: cc.contributionCalendar.totalContributions,
    commits: cc.totalCommitContributions,
    pullRequests: cc.totalPullRequestContributions,
    issues: cc.totalIssueContributions,
    stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount,
  },
  streak: { current, longest },
  days,
  languages: Object.values(langTotals).sort((a, b) => b.size - a.size),
  repos: Object.fromEntries(
    repos.map((r) => [r.name, { url: r.url, stars: r.stargazerCount, pushedAt: r.pushedAt, language: r.primaryLanguage }]),
  ),
};

await mkdir(join(here, 'data'), { recursive: true });
await writeFile(join(here, 'data', 'github.json'), JSON.stringify(data, null, 2));
console.log(`Saved data: ${data.stats.contributions} contributions, ${data.stats.repos} public repos.`);

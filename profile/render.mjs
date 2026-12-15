// Draws every profile card twice (light and dark) into profile/cards/ and writes README.md.
// Pure Node, no dependencies. Cards are plain SVG with CSS-only animation, as GitHub requires.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const config = JSON.parse(await readFile(join(here, 'config.json'), 'utf8'));
const dataPath = join(here, 'data', 'github.json');
const real = existsSync(dataPath);
const data = real ? JSON.parse(await readFile(dataPath, 'utf8')) : sampleData();

const FULL = 1280;
const HALF = 630;
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

const THEMES = {
  light: {
    card: '#FBFAF7', border: '#E7E2D8', text: '#1A1814', muted: '#6B655B', faint: '#EFEBE3',
    accent: '#B7701A', accentSoft: '#F6E7CF', ok: '#2F855A',
    heat: ['#EEEAE2', '#F5DCAE', '#EBBA64', '#D6952A', '#A46A10'],
  },
  dark: {
    card: '#14120E', border: '#2A261F', text: '#F2EFE8', muted: '#A39E93', faint: '#1E1B16',
    accent: '#F0B44C', accentSoft: '#3A2C14', ok: '#5FD49A',
    heat: ['#1F1C17', '#4A3613', '#7A5517', '#C0841F', '#F0B44C'],
  },
};

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toLocaleString('en-US');
const sansW = (s, size) => s.length * size * 0.56;
const monoW = (s, size) => s.length * size * 0.61;
const shortDate = (iso) => new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

function svg(w, h, t, title, body, extraCss = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<style>
  .sans { font-family: ${SANS}; }
  .mono { font-family: ${MONO}; }
  .in { opacity: 0; animation: in .6s cubic-bezier(.2,.7,.2,1) forwards; }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  ${extraCss}
  @media (prefers-reduced-motion: reduce) {
    * { animation: none !important; }
    .in, .pop, .grow, .type { opacity: 1 !important; transform: none !important; }
    .packet { opacity: 0 !important; }
  }
</style>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.card}" stroke="${t.border}"/>
${body}
</svg>
`;
}

function sampleBadge(t, w) {
  if (real) return '';
  return `<g><rect x="${w - 128}" y="18" width="108" height="24" rx="12" fill="${t.accentSoft}"/>
  <text x="${w - 74}" y="34" text-anchor="middle" class="sans" font-size="12" font-weight="600" fill="${t.accent}">Sample data</text></g>`;
}

function label(t, x, y, text) {
  return `<text x="${x}" y="${y}" class="mono" font-size="13" letter-spacing="1.5" fill="${t.muted}">${esc(text.toUpperCase())}</text>`;
}

// ---------- cards ----------
function header(t) {
  const H = 420;
  const nodes = config.pipeline;
  const n = nodes.length;
  const nodeW = 196, gap = (FULL - 80 - n * nodeW) / (n - 1), py = 318, nh = 48;
  let pipe = '';
  nodes.forEach((name, i) => {
    const x = 40 + i * (nodeW + gap);
    const last = i === n - 1;
    pipe += `<g class="in" style="animation-delay:${0.9 + i * 0.15}s">
      <rect x="${x}" y="${py}" width="${nodeW}" height="${nh}" rx="10" fill="${last ? t.accentSoft : t.faint}" stroke="${last ? t.accent : t.border}"/>
      <text x="${x + 16}" y="${py + 30}" class="mono" font-size="12" fill="${t.muted}">0${i + 1}</text>
      <text x="${x + 44}" y="${py + 30}" class="sans" font-size="15" font-weight="600" fill="${t.text}">${esc(name)}</text>
    </g>`;
    if (!last) {
      const x1 = x + nodeW, x2 = x + nodeW + gap, cy = py + nh / 2;
      pipe += `<line x1="${x1 + 4}" y1="${cy}" x2="${x2 - 4}" y2="${cy}" stroke="${t.border}" stroke-width="2"/>
      <line class="flowline" x1="${x1 + 4}" y1="${cy}" x2="${x2 - 4}" y2="${cy}" stroke="${t.accent}" stroke-width="2" stroke-dasharray="4 8"/>
      <circle class="packet" cx="${x1 + 4}" cy="${cy}" r="3.5" fill="${t.accent}" style="--d:${gap - 8}px; animation-delay:${2 + i * 0.7}s"/>`;
    }
  });
  const status = config.now.find(([k]) => k === 'open_to')?.[1];
  const pillW = status ? sansW('Open to ' + status, 14) + 44 : 0;
  const body = `
  ${label(t, 40, 56, '~/' + config.username)}
  <text x="40" y="128" class="sans in" font-size="58" font-weight="700" letter-spacing="-1.5" fill="${t.text}" style="animation-delay:.1s">${esc(config.name)}</text>
  <text x="40" y="172" class="sans in" font-size="22" font-weight="500" fill="${t.accent}" style="animation-delay:.3s">${esc(config.role)}</text>
  <text x="40" y="212" class="sans in" font-size="18" fill="${t.muted}" style="animation-delay:.5s">${esc(config.tagline)}</text>
  ${status ? `<g class="in" style="animation-delay:.7s">
    <rect x="40" y="238" width="${pillW}" height="32" rx="16" fill="none" stroke="${t.border}"/>
    <circle class="pulse" cx="60" cy="254" r="5" fill="${t.ok}"/>
    <text x="74" y="259" class="sans" font-size="14" fill="${t.text}">Open to ${esc(status)}</text>
  </g>` : ''}
  <line x1="40" y1="296" x2="${FULL - 40}" y2="296" stroke="${t.border}"/>
  ${pipe}
  <text x="${FULL - 40}" y="${H - 22}" text-anchor="end" class="mono" font-size="12" fill="${t.muted}">research → production</text>`;
  const css = `
  .flowline { animation: flow 1.6s linear infinite; }
  @keyframes flow { to { stroke-dashoffset: -24; } }
  .packet { opacity: 0; animation: travel 3.5s ease-in-out infinite; }
  @keyframes travel { 0% { opacity: 0; transform: translateX(0); } 10% { opacity: 1; } 45% { opacity: 1; transform: translateX(var(--d)); } 55%,100% { opacity: 0; transform: translateX(var(--d)); } }
  .pulse { animation: pulse 2.4s ease-in-out infinite; transform-origin: 60px 254px; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }`;
  return svg(FULL, H, t, `${config.name}: ${config.role}`, body, css);
}

function now(t) {
  const lines = config.now;
  const H = 96 + lines.length * 34 + 36;
  const keyW = Math.max(...lines.map(([k]) => k.length)) * 15 * 0.61 + 28;
  let body = `
  <circle cx="30" cy="30" r="6" fill="#E5534B"/><circle cx="50" cy="30" r="6" fill="#E3B341"/><circle cx="70" cy="30" r="6" fill="#57AB5A"/>
  <text x="${FULL / 2}" y="35" text-anchor="middle" class="mono" font-size="13" fill="${t.muted}">adithya@phd: ~/now</text>
  <line x1="1" y1="58" x2="${FULL - 1}" y2="58" stroke="${t.border}"/>`;
  lines.forEach(([k, v], i) => {
    const y = 100 + i * 34;
    body += `<g class="in" style="animation-delay:${0.25 + i * 0.35}s">
      <text x="40" y="${y}" class="mono" font-size="15" fill="${t.accent}">❯</text>
      <text x="64" y="${y}" class="mono" font-size="15" font-weight="600" fill="${t.text}">${esc(k)}</text>
      <text x="${64 + keyW}" y="${y}" class="mono" font-size="15" fill="${t.muted}">${esc(v)}</text>
    </g>`;
  });
  const cy = 100 + lines.length * 34;
  body += `<g class="in" style="animation-delay:${0.25 + lines.length * 0.35}s">
    <text x="40" y="${cy}" class="mono" font-size="15" fill="${t.accent}">❯</text>
    <rect class="cursor" x="64" y="${cy - 14}" width="9" height="18" fill="${t.text}"/>
  </g>`;
  const css = `.cursor { animation: blink 1.1s steps(1) infinite; } @keyframes blink { 50% { opacity: 0; } }`;
  return svg(FULL, H, t, 'What I am working on now', body, css);
}

function stack(t) {
  const H = 132;
  let x = 40, y = 70, body = label(t, 40, 44, 'Toolbox');
  config.stack.forEach((s, i) => {
    const w = sansW(s, 15) + 32;
    if (x + w > FULL - 40) { x = 40; y += 46; }
    body += `<g class="pop" style="animation-delay:${0.1 + i * 0.06}s; transform-origin:${x + w / 2}px ${y + 17}px">
      <rect x="${x}" y="${y}" width="${w}" height="34" rx="8" fill="${t.faint}" stroke="${t.border}"/>
      <text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" class="sans" font-size="15" font-weight="500" fill="${t.text}">${esc(s)}</text>
    </g>`;
    x += w + 10;
  });
  const h = Math.max(H, y + 34 + 28);
  const css = `.pop { opacity: 0; animation: pop .45s cubic-bezier(.2,.9,.3,1.3) forwards; } @keyframes pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }`;
  return svg(FULL, h, t, 'Toolbox: ' + config.stack.join(', '), body, css);
}

function stats(t) {
  const H = 300;
  const s = data.stats;
  const rows = [
    ['Contributions', s.contributions],
    ['Commits', s.commits],
    ['Pull requests', s.pullRequests],
    ['Public repos', s.repos],
    ['Stars earned', s.stars],
  ];
  const max = Math.max(...rows.map((r) => r[1]), 1);
  const barX = 190, barMax = HALF - barX - 100;
  let body = label(t, 32, 44, 'GitHub at a glance') + sampleBadge(t, HALF);
  rows.forEach(([k, v], i) => {
    const y = 84 + i * 42;
    const w = v > 0 ? Math.max(6, (Math.log10(v + 1) / Math.log10(max + 1)) * barMax) : 0;
    body += `<text x="32" y="${y + 5}" class="sans" font-size="15" fill="${t.muted}">${k}</text>
    <rect x="${barX}" y="${y - 7}" width="${barMax}" height="14" rx="7" fill="${t.faint}"/>
    ${w ? `<rect class="grow" x="${barX}" y="${y - 7}" width="${w}" height="14" rx="7" fill="${t.accent}" style="animation-delay:${0.2 + i * 0.12}s; transform-origin:${barX}px ${y}px"/>` : ''}
    <text x="${HALF - 32}" y="${y + 6}" text-anchor="end" class="mono in" font-size="17" font-weight="700" fill="${t.text}" style="animation-delay:${0.5 + i * 0.12}s">${fmt(v)}</text>`;
  });
  body += `<text x="32" y="${H - 18}" class="sans" font-size="12" fill="${t.muted}">Contributions, commits and PRs: last 12 months · log scale</text>`;
  const css = `.grow { transform: scaleX(0); animation: grow .9s cubic-bezier(.2,.7,.2,1) forwards; } @keyframes grow { to { transform: scaleX(1); } }`;
  return svg(HALF, H, t, `GitHub stats: ${rows.map((r) => `${r[0]} ${r[1]}`).join(', ')}`, body, css);
}

function languages(t) {
  const H = 300;
  const langs = data.languages;
  const total = langs.reduce((a, l) => a + l.size, 0) || 1;
  let top = langs.slice(0, 6);
  const rest = langs.slice(6).reduce((a, l) => a + l.size, 0);
  if (rest > 0) top = [...top, { name: 'Other', color: t.muted, size: rest }];
  const barW = HALF - 64;
  let x = 32;
  let body = label(t, 32, 44, 'Languages') + sampleBadge(t, HALF);
  body += `<clipPath id="bar"><rect x="32" y="70" width="${barW}" height="16" rx="8"/></clipPath><g clip-path="url(#bar)">`;
  top.forEach((l, i) => {
    const w = (l.size / total) * barW;
    body += `<rect class="seg" x="${x}" y="70" width="${w + 0.5}" height="16" fill="${l.color}" style="animation-delay:${0.15 + i * 0.1}s; transform-origin:${x}px 78px"/>`;
    x += w;
  });
  body += `</g>`;
  const gapY = top.length > 1 ? Math.min(34, (252 - 122) / (top.length - 1)) : 0;
  const miniX = 180, miniW = HALF - miniX - 100, biggest = top[0]?.size || 1;
  top.forEach((l, i) => {
    const ly = 122 + i * gapY;
    const pct = ((l.size / total) * 100).toFixed(1);
    body += `<g class="in" style="animation-delay:${0.4 + i * 0.08}s">
      <circle cx="38" cy="${ly - 5}" r="6" fill="${l.color}"/>
      <text x="54" y="${ly}" class="sans" font-size="15" fill="${t.text}">${esc(l.name)}</text>
      <rect x="${miniX}" y="${ly - 8}" width="${miniW}" height="6" rx="3" fill="${t.faint}"/>
      <rect x="${miniX}" y="${ly - 8}" width="${Math.max(3, (l.size / biggest) * miniW)}" height="6" rx="3" fill="${l.color}"/>
      <text x="${HALF - 32}" y="${ly}" text-anchor="end" class="mono" font-size="14" fill="${t.muted}">${pct}%</text>
    </g>`;
  });
  body += `<text x="32" y="${H - 18}" class="sans" font-size="12" fill="${t.muted}">By code size across public, non-fork repos</text>`;
  const css = `.seg { transform: scaleX(0); animation: grow .7s cubic-bezier(.2,.7,.2,1) forwards; } @keyframes grow { to { transform: scaleX(1); } }`;
  return svg(HALF, H, t, 'Languages: ' + top.map((l) => `${l.name} ${((l.size / total) * 100).toFixed(1)}%`).join(', '), body, css);
}

function activity(t) {
  const H = 270;
  const days = data.days;
  const counts = days.map((d) => d.contributionCount).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => counts[Math.min(counts.length - 1, Math.floor(p * counts.length))] ?? 1;
  const cut = [q(0.25), q(0.5), q(0.75)];
  const lvl = (c) => (c === 0 ? 0 : c <= cut[0] ? 1 : c <= cut[1] ? 2 : c <= cut[2] ? 3 : 4);
  const cell = 12, step = 15.5, gx = 32, gy = 84;
  const first = new Date(days[0].date + 'T00:00:00Z');
  const offset = first.getUTCDay();
  let body = label(t, 32, 44, 'Contribution activity') + sampleBadge(t, FULL);
  let lastMonth = -1;
  days.forEach((d, i) => {
    const idx = i + offset;
    const col = Math.floor(idx / 7), row = idx % 7;
    const x = gx + col * step, y = gy + row * step;
    const dt = new Date(d.date + 'T00:00:00Z');
    if (row === 0 || i === 0) {
      const m = dt.getUTCMonth();
      if (m !== lastMonth && dt.getUTCDate() <= 7) {
        body += `<text x="${x}" y="${gy - 12}" class="sans" font-size="12" fill="${t.muted}">${dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}</text>`;
        lastMonth = m;
      }
    }
    body += `<rect class="c" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${t.heat[lvl(d.contributionCount)]}" style="animation-delay:${(col * 0.025).toFixed(3)}s"><title>${d.contributionCount} on ${d.date}</title></rect>`;
  });
  const weeks = Math.ceil((days.length + offset) / 7);
  const gridEnd = gx + weeks * step;
  // legend
  const ly = gy + 7 * step + 22;
  body += `<text x="${gx}" y="${ly + 10}" class="sans" font-size="12" fill="${t.muted}">Less</text>`;
  t.heat.forEach((c, i) => (body += `<rect x="${gx + 34 + i * 16}" y="${ly}" width="12" height="12" rx="3" fill="${c}"/>`));
  body += `<text x="${gx + 34 + 5 * 16 + 4}" y="${ly + 10}" class="sans" font-size="12" fill="${t.muted}">More</text>`;
  // side panel
  const px = gridEnd + 36;
  const st = data.streak;
  const facts = [
    ['Total', fmt(data.stats.contributions), 'contributions this year'],
    ['Active days', `${data.days.filter((d) => d.contributionCount > 0).length} days`, 'with contributions this year'],
    ['Longest streak', `${st.longest.len} day${st.longest.len === 1 ? '' : 's'}`, st.longest.start ? `${shortDate(st.longest.start)} – ${shortDate(st.longest.end)}` : '—'],
  ];
  body += `<line x1="${px - 18}" y1="70" x2="${px - 18}" y2="${H - 30}" stroke="${t.border}"/>`;
  facts.forEach(([k, v, sub], i) => {
    const y = 88 + i * 58;
    body += `<g class="in" style="animation-delay:${1 + i * 0.15}s">
      <text x="${px}" y="${y}" class="sans" font-size="12" fill="${t.muted}">${k}</text>
      <text x="${px}" y="${y + 24}" class="sans" font-size="22" font-weight="700" fill="${t.text}">${v}</text>
      <text x="${px + sansW(v, 22) + 10}" y="${y + 23}" class="sans" font-size="12" fill="${t.muted}">${esc(sub)}</text>
    </g>`;
  });
  const css = `.c { opacity: 0; animation: in .35s ease-out forwards; }`;
  return svg(FULL, H, t, `Contribution activity: ${data.stats.contributions} contributions in the last year, longest streak ${st.longest.len} days`, body, css);
}

function project(t, p, i) {
  const H = 178;
  const r = data.repos[p.repo] || {};
  const lang = r.language;
  let body = `
  <text x="28" y="48" class="sans in" font-size="21" font-weight="700" fill="${t.text}" style="animation-delay:${0.1 + i * 0.1}s">${esc(p.title)}</text>
  <text x="${HALF - 28}" y="48" text-anchor="end" class="sans" font-size="20" fill="${t.accent}">↗</text>
  <text x="28" y="82" class="sans in" font-size="15" fill="${t.muted}" style="animation-delay:${0.2 + i * 0.1}s">${esc(p.blurb)}</text>`;
  let x = 28;
  const fy = 136;
  if (lang) {
    body += `<circle cx="${x + 6}" cy="${fy - 5}" r="6" fill="${lang.color || t.muted}"/><text x="${x + 18}" y="${fy}" class="sans" font-size="14" fill="${t.text}">${esc(lang.name)}</text>`;
    x += 18 + sansW(lang.name, 14) + 18;
  }
  if (r.stars) {
    body += `<text x="${x}" y="${fy}" class="sans" font-size="14" fill="${t.muted}">★ ${r.stars}</text>`;
    x += sansW(`★ ${r.stars}`, 14) + 18;
  }
  p.tags.forEach((tag) => {
    const w = monoW(tag, 12) + 20;
    body += `<rect x="${x}" y="${fy - 17}" width="${w}" height="24" rx="12" fill="${t.accentSoft}"/>
    <text x="${x + w / 2}" y="${fy}" text-anchor="middle" class="mono" font-size="12" fill="${t.accent}">${esc(tag)}</text>`;
    x += w + 8;
  });
  return svg(HALF, H, t, `${p.title}: ${p.blurb}`, body);
}

function projectsHeading(t) {
  return svg(FULL, 76, t, 'Selected projects', `${label(t, 32, 45, 'Selected projects')}
  <text x="${FULL - 32}" y="45" text-anchor="end" class="sans" font-size="14" fill="${t.muted}">Click a card to open the repo</text>`);
}

function link(t, l) {
  const W = 300, H = 60;
  return svg(W, H, t, l.label, `<text x="${W / 2}" y="37" text-anchor="middle" class="sans" font-size="17" font-weight="600" fill="${t.text}">${esc(l.label)} <tspan fill="${t.accent}">↗</tspan></text>`);
}

// ---------- write ----------
const cardsDir = join(here, 'cards');
await mkdir(cardsDir, { recursive: true });
const outputs = {
  header, now, stack, stats, languages, activity, 'projects-heading': projectsHeading,
};
config.projects.forEach((p, i) => (outputs[`project-${i + 1}`] = (t) => project(t, p, i)));
config.links.forEach((l, i) => (outputs[`link-${i + 1}`] = (t) => link(t, l)));

for (const [name, fn] of Object.entries(outputs)) {
  for (const mode of ['light', 'dark']) {
    await writeFile(join(cardsDir, `${name}-${mode}.svg`), fn(THEMES[mode]));
  }
}

const pic = (name, alt, width) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;

let md = `<!-- Generated by profile/render.mjs. Edit profile/config.json instead. -->
<div align="center">

${pic('header', `${config.name}: ${config.role}`, '100%')}

${pic('now', 'What I am working on now', '100%')}

${pic('stack', 'Toolbox: ' + config.stack.join(', '), '100%')}

${pic('stats', 'GitHub stats', '49%')} ${pic('languages', 'Languages I use', '49%')}

${pic('activity', 'Contribution activity over the last year', '100%')}

${pic('projects-heading', 'Selected projects', '100%')}
`;
for (let i = 0; i < config.projects.length; i += 2) {
  md += '\n' + config.projects.slice(i, i + 2).map((p, j) => {
    const url = data.repos[p.repo]?.url || `https://github.com/${config.username}/${p.repo}`;
    return `<a href="${url}">${pic(`project-${i + j + 1}`, `${p.title}: ${p.blurb}`, '49%')}</a>`;
  }).join(' ') + '\n';
}
md += '\n' + config.links.map((l, i) => `<a href="${l.url}">${pic(`link-${i + 1}`, l.label, '32%')}</a>`).join(' ') + '\n';
md += `
<sub>${real ? `Numbers refresh daily from the GitHub API · last update ${shortDate(data.fetchedAt.slice(0, 10))}` : 'Sample data shown until the first GitHub Actions run'}</sub>

</div>
`;
await writeFile(join(root, 'README.md'), md);
console.log(`Rendered ${Object.keys(outputs).length * 2} cards (${real ? 'real' : 'sample'} data) and README.md.`);

// ---------- sample data ----------
function sampleData() {
  const days = [];
  const end = new Date();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 864e5);
    days.push({ date: d.toISOString().slice(0, 10), contributionCount: rnd() < 0.55 ? 0 : Math.floor(rnd() * 9) + 1 });
  }
  return {
    fetchedAt: new Date().toISOString(),
    stats: { contributions: 640, commits: 520, pullRequests: 40, issues: 12, stars: 18, repos: 12, followers: 10 },
    streak: { current: 3, longest: { len: 12, start: days[100].date, end: days[111].date } },
    days,
    languages: [
      { name: 'Python', color: '#3572A5', size: 50 }, { name: 'TypeScript', color: '#3178C6', size: 25 },
      { name: 'JavaScript', color: '#F1E05A', size: 15 }, { name: 'HTML', color: '#E34C26', size: 10 },
    ],
    repos: {},
  };
}

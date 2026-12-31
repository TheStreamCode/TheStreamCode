import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const token = process.env.GITHUB_TOKEN;
const username = process.env.PROFILE_USERNAME || "TheStreamCode";

if (!token) {
  throw new Error("GITHUB_TOKEN is required to generate profile statistics.");
}

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "..");
const outputDirectory = resolve(repositoryRoot, "profile");
const graphQlEndpoint = "https://api.github.com/graphql";
const glyphs = JSON.parse(
  await readFile(resolve(scriptDirectory, "profile-stats-glyphs.json"), "utf8"),
);

async function graphQl(query, variables) {
  const response = await fetch(graphQlEndpoint, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${username}-profile-stats`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed with HTTP ${response.status}.`);
  }

  const payload = await response.json();

  if (payload.errors?.length) {
    const messages = payload.errors.map(({ message }) => message).join("; ");
    throw new Error(`GitHub GraphQL request failed: ${messages}`);
  }

  return payload.data;
}

const profileData = await graphQl(
  `
    query ProfileStats($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionYears
        }
        repositories(
          first: 100
          privacy: PUBLIC
          isFork: false
          ownerAffiliations: OWNER
          orderBy: { field: UPDATED_AT, direction: DESC }
        ) {
          totalCount
        }
      }
    }
  `,
  { login: username },
);

if (!profileData.user) {
  throw new Error(`GitHub user "${username}" was not found.`);
}

const currentDate = new Date();
const currentYear = currentDate.getUTCFullYear();
const contributionYears = profileData.user.contributionsCollection.contributionYears;

const contributionCollections = await Promise.all(
  contributionYears.map((year) => {
    const from = `${year}-01-01T00:00:00Z`;
    const to =
      year === currentYear
        ? currentDate.toISOString()
        : `${year}-12-31T23:59:59Z`;

    return graphQl(
      `
        query ContributionsByYear(
          $login: String!
          $from: DateTime!
          $to: DateTime!
        ) {
          user(login: $login) {
            contributionsCollection(from: $from, to: $to) {
              contributionCalendar {
                totalContributions
              }
              totalCommitContributions
              totalPullRequestContributions
            }
          }
        }
      `,
      { login: username, from, to },
    );
  }),
);

const activity = contributionCollections.reduce(
  (totals, result) => {
    const collection = result.user.contributionsCollection;
    totals.contributions += collection.contributionCalendar.totalContributions;
    totals.commits += collection.totalCommitContributions;
    totals.pullRequests += collection.totalPullRequestContributions;
    return totals;
  },
  {
    contributions: 0,
    commits: 0,
    pullRequests: 0,
    repositories: profileData.user.repositories.totalCount,
  },
);

const weeksWanted = 52;
const recentFrom = new Date(
  currentDate.getTime() - (weeksWanted * 7 - 1) * 24 * 60 * 60 * 1000,
);
const recentData = await graphQl(
  `
    query RecentActivity(
      $login: String!
      $from: DateTime!
      $to: DateTime!
    ) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            weeks {
              contributionDays {
                contributionCount
                date
              }
            }
          }
        }
      }
    }
  `,
  { login: username, from: recentFrom.toISOString(), to: currentDate.toISOString() },
);

const rawWeeks = recentData.user.contributionsCollection.contributionCalendar.weeks.map(
  (week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0),
);
const weekly = rawWeeks.slice(-weeksWanted);
if (weekly.length < 20) {
  throw new Error(`Expected ${weeksWanted} contribution weeks, received ${weekly.length}.`);
}

const firstContributionYear = Math.min(...contributionYears);
const generatedDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
}).format(currentDate);

const themes = {
  light: {
    ink: "#1F2328",
    muted: "#59636E",
    accent: "#1F54D8",
  },
  dark: {
    ink: "#E6EDF3",
    muted: "#9198A1",
    accent: "#8AA6FF",
  },
};

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

function fmt(value) {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

function cleanSvg(svg) {
  return svg.replace(/[ \t]+$/gm, "");
}

function getFont(key) {
  const font = glyphs[key];
  if (!font) {
    throw new Error(`Missing outlined font ${key}.`);
  }
  return font;
}

function measureText(text, key, size, ls = 0) {
  const font = getFont(key);
  const scale = size / font.upem;
  let total = 0;
  for (const character of text) {
    const glyph = font.glyphs[character];
    if (!glyph) {
      throw new Error(`Missing glyph ${JSON.stringify(character)} in ${key}.`);
    }
    total += glyph.a * scale + ls;
  }
  return text.length > 0 ? total - ls : total;
}

function textSvg(text, key, size, x, y, fill, options = {}) {
  const { ls = 0, anchor = "start", extra = "" } = options;
  const font = getFont(key);
  const scale = size / font.upem;
  const items = [];
  let total = 0;
  for (const character of text) {
    const glyph = font.glyphs[character];
    if (!glyph) {
      throw new Error(`Missing glyph ${JSON.stringify(character)} in ${key}.`);
    }
    const advance = glyph.a * scale + ls;
    items.push([glyph, advance]);
    total += advance;
  }
  const width = text.length > 0 ? total - ls : total;
  let cursor = x;
  if (anchor === "middle") {
    cursor = x - width / 2;
  } else if (anchor === "end") {
    cursor = x - width;
  }
  const parts = [`<g fill="${fill}"${extra ? ` ${extra}` : ""}>`];
  for (const [glyph, advance] of items) {
    if (glyph.d) {
      parts.push(
        `<path transform="translate(${fmt(cursor)} ${fmt(y)}) scale(${scale.toFixed(5)} ${(-scale).toFixed(5)})" d="${glyph.d}"/>`,
      );
    }
    cursor += advance;
  }
  parts.push("</g>");
  return { svg: parts.join(""), width };
}

function activitySvg(themeName) {
  const theme = themes[themeName];
  const width = 1280;
  const height = 196;
  const metrics = [
    { label: `Contributions since ${firstContributionYear}`, value: activity.contributions },
    { label: "Commits", value: activity.commits },
    { label: "Pull requests", value: activity.pullRequests },
    { label: "Public repos", value: activity.repositories },
  ];

  const chartLeft = 64;
  const chartRight = 1216;
  const chartBase = 156;
  const chartTop = 108;
  const maxWeekly = Math.max(...weekly, 1);
  const points = weekly.map((value, index) => {
    const x = chartLeft + ((chartRight - chartLeft) * index) / (weekly.length - 1);
    const y = chartBase - (value / maxWeekly) * (chartBase - chartTop);
    return [x, y];
  });
  const linePath = "M " + points.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L ");
  const areaPath = `${linePath} L ${fmt(chartRight)} ${chartBase} L ${fmt(chartLeft)} ${chartBase} Z`;
  const [lastX, lastY] = points[points.length - 1];

  const parts = [];
  parts.push(
    `<style>.scan{animation:scanRun 8s cubic-bezier(.45,.05,.25,.95) infinite}@keyframes scanRun{0%{transform:translateX(0);opacity:0}8%{opacity:.55}68%{transform:translateX(1150px);opacity:.55}80%,100%{transform:translateX(1150px);opacity:0}}.dot{transform-box:fill-box;transform-origin:center;animation:dotPulse 2.2s ease-in-out infinite}@keyframes dotPulse{0%,100%{opacity:.35;transform:scale(.75)}50%{opacity:1;transform:scale(1.4)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`,
  );

  const columns = [64, 356, 648, 940];
  metrics.forEach((metric, index) => {
    const x = columns[index];
    parts.push(textSvg(formatNumber(metric.value), "B6", 42, x, 54, theme.ink).svg);
    const labelWidth = measureText(metric.label, "PM", 16, 0.2);
    if (x + labelWidth > (columns[index + 1] ?? width - 64) - 24) {
      throw new Error(`Metric label too wide: ${metric.label}`);
    }
    parts.push(textSvg(metric.label, "PM", 16, x, 78, theme.muted, { ls: 0.2 }).svg);
  });

  parts.push(
    `<line x1="64" y1="94" x2="1216" y2="94" stroke="${theme.ink}" stroke-opacity="0.14" stroke-width="1.2"/>`,
  );
  parts.push(`<path d="${areaPath}" fill="${theme.accent}" opacity="0.08"/>`);
  parts.push(
    `<path d="${linePath}" fill="none" stroke="${theme.accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  );
  parts.push(
    `<line x1="64" y1="${chartBase}" x2="1216" y2="${chartBase}" stroke="${theme.ink}" stroke-opacity="0.16" stroke-width="1.2"/>`,
  );
  parts.push(
    `<rect class="scan" x="64" y="${chartTop - 2}" width="2.4" height="${chartBase - chartTop + 2}" rx="1.2" fill="${theme.accent}" opacity="0.55"/>`,
  );
  parts.push(
    `<circle class="dot" cx="${fmt(lastX)}" cy="${fmt(lastY)}" r="4.4" fill="${theme.accent}" opacity="0.75"/>`,
  );
  parts.push(
    textSvg("Last 52 weeks", "PM", 14.5, 64, 178, theme.muted, { ls: 0.2 }).svg,
  );
  parts.push(
    textSvg(`Updated automatically on ${generatedDate}`, "PM", 14.5, 1216, 178, theme.muted, {
      ls: 0.2,
      anchor: "end",
    }).svg,
  );

  return `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="${width}"
    height="${height}"
    viewBox="0 0 ${width} ${height}"
    role="img"
    aria-labelledby="activity-title activity-description"
  >
    <title id="activity-title">${escapeXml(username)} GitHub activity</title>
    <desc id="activity-description">Contribution activity over the last 52 weeks, with total contributions, commits, pull requests and original public repositories. Updated automatically from the GitHub GraphQL API.</desc>
    ${parts.join("\n    ")}
  </svg>
`;
}

function activityMobileSvg() {
  const width = 640;
  const height = 376;
  const chartLeft = 28;
  const chartRight = 612;
  const chartBase = 308;
  const chartTop = 252;
  const maxWeekly = Math.max(...weekly, 1);
  const points = weekly.map((value, index) => {
    const x = chartLeft + ((chartRight - chartLeft) * index) / (weekly.length - 1);
    const y = chartBase - (value / maxWeekly) * (chartBase - chartTop);
    return [x, y];
  });
  const linePath = "M " + points.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L ");
  const areaPath = `${linePath} L ${fmt(chartRight)} ${chartBase} L ${fmt(chartLeft)} ${chartBase} Z`;
  const [lastX, lastY] = points[points.length - 1];

  const parts = [];
  parts.push(
    `<style>:root{--bg:#FFFFFF;--border:#D1D9E0;--ink:#1F2328;--muted:#59636E;--accent:#1F54D8}@media (prefers-color-scheme: dark){:root{--bg:#161B22;--border:#30363D;--ink:#E6EDF3;--muted:#9198A1;--accent:#8AA6FF}}.scan{animation:scanRun 6s cubic-bezier(.45,.05,.25,.95) infinite}@keyframes scanRun{0%{transform:translateX(0);opacity:0}8%{opacity:.55}68%{transform:translateX(584px);opacity:.55}80%,100%{transform:translateX(584px);opacity:0}}.dot{transform-box:fill-box;transform-origin:center;animation:dotPulse 2.2s ease-in-out infinite}@keyframes dotPulse{0%,100%{opacity:.35;transform:scale(.75)}50%{opacity:1;transform:scale(1.4)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`,
  );
  parts.push(`<rect width="${width}" height="${height}" rx="16" fill="var(--bg)"/>`);
  parts.push(
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="15" fill="none" stroke="var(--border)" stroke-width="1.6"/>`,
  );

  parts.push(textSvg(formatNumber(activity.contributions), "B6", 64, 28, 78, "var(--ink)").svg);
  parts.push(
    textSvg(`Contributions since ${firstContributionYear}`, "PM", 24, 28, 110, "var(--muted)", {
      ls: 0.2,
    }).svg,
  );
  parts.push(
    `<line x1="28" y1="130" x2="612" y2="130" stroke="var(--ink)" stroke-opacity="0.14" stroke-width="1.4"/>`,
  );

  const columns = [28, 224, 424];
  const secondary = [
    { label: "Commits", value: activity.commits },
    { label: "Pull requests", value: activity.pullRequests },
    { label: "Public repos", value: activity.repositories },
  ];
  secondary.forEach((metric, index) => {
    const x = columns[index];
    parts.push(textSvg(formatNumber(metric.value), "B6", 46, x, 174, "var(--ink)").svg);
    const labelWidth = measureText(metric.label, "PM", 24, 0.2);
    if (x + labelWidth > (columns[index + 1] ?? width - 28) - 6) {
      throw new Error(`Metric label too wide: ${metric.label}`);
    }
    parts.push(textSvg(metric.label, "PM", 24, x, 202, "var(--muted)", { ls: 0.2 }).svg);
  });

  parts.push(textSvg("Last 52 weeks", "PM", 22, 28, 238, "var(--muted)", { ls: 0.2 }).svg);
  parts.push(`<path d="${areaPath}" fill="var(--accent)" opacity="0.10"/>`);
  parts.push(
    `<path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  );
  parts.push(
    `<line x1="28" y1="${chartBase}" x2="612" y2="${chartBase}" stroke="var(--ink)" stroke-opacity="0.16" stroke-width="1.2"/>`,
  );
  parts.push(
    `<rect class="scan" x="28" y="${chartTop - 2}" width="2.6" height="${chartBase - chartTop + 2}" rx="1.3" fill="var(--accent)" opacity="0.55"/>`,
  );
  parts.push(
    `<circle class="dot" cx="${fmt(lastX)}" cy="${fmt(lastY)}" r="5" fill="var(--accent)" opacity="0.8"/>`,
  );
  parts.push(
    textSvg(`Updated automatically on ${generatedDate}`, "PM", 22, 28, 348, "var(--muted)", {
      ls: 0.2,
    }).svg,
  );

  return `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="${width}"
    height="${height}"
    viewBox="0 0 ${width} ${height}"
    role="img"
    aria-labelledby="activity-title activity-description"
  >
    <title id="activity-title">${escapeXml(username)} GitHub activity</title>
    <desc id="activity-description">Contribution activity over the last 52 weeks, with total contributions, commits, pull requests and original public repositories. Updated automatically from the GitHub GraphQL API.</desc>
    ${parts.join("\n    ")}
  </svg>
`;
}

await mkdir(outputDirectory, { recursive: true });

await Promise.all([
  writeFile(resolve(outputDirectory, "activity-light.svg"), cleanSvg(activitySvg("light"))),
  writeFile(resolve(outputDirectory, "activity-dark.svg"), cleanSvg(activitySvg("dark"))),
  writeFile(resolve(outputDirectory, "activity-mobile.svg"), cleanSvg(activityMobileSvg())),
]);

console.log(
  `Generated profile statistics for ${username}: ${formatNumber(activity.contributions)} contributions, ${formatNumber(activity.commits)} commits, ${formatNumber(activity.pullRequests)} pull requests, ${formatNumber(activity.repositories)} original public repositories, ${weekly.length} weekly points.`,
);

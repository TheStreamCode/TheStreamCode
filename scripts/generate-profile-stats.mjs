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

const firstContributionYear = Math.min(...contributionYears);
const generatedDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
}).format(currentDate);

const themes = {
  light: {
    bg: "#FCFCFB",
    border: "#E3E3DE",
    ink: "#161616",
    muted: "#8A8D90",
    accent: "#1F54D8",
  },
  dark: {
    bg: "#101112",
    border: "#27292C",
    ink: "#F5F4F1",
    muted: "#83868A",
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
  const height = 200;
  const metrics = [
    { label: `CONTRIBUTIONS SINCE ${firstContributionYear}`, value: activity.contributions },
    { label: "COMMIT CONTRIBUTIONS", value: activity.commits },
    { label: "PULL REQUESTS", value: activity.pullRequests },
    { label: "ORIGINAL PUBLIC REPOS", value: activity.repositories },
  ];

  const parts = [];
  parts.push(
    `<style>.scan{animation:scanRun 8s cubic-bezier(.45,.05,.25,.95) infinite}@keyframes scanRun{0%{transform:translateX(0);opacity:0}8%{opacity:1}70%{transform:translateX(1096px);opacity:1}82%,100%{transform:translateX(1096px);opacity:0}}.dot{transform-box:fill-box;transform-origin:center;animation:dotPulse 2.2s ease-in-out infinite}@keyframes dotPulse{0%,100%{opacity:.35;transform:scale(.75)}50%{opacity:1;transform:scale(1.35)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`,
  );
  parts.push(`<rect width="${width}" height="${height}" rx="16" fill="${theme.bg}"/>`);
  parts.push(
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="15" fill="none" stroke="${theme.border}" stroke-width="1.6"/>`,
  );

  parts.push(`<rect x="64" y="39.8" width="6" height="6" rx="1" fill="${theme.accent}"/>`);
  parts.push(textSvg("GitHub activity", "IS6", 26, 82, 52, theme.ink).svg);
  parts.push(
    textSvg("VERIFIED THROUGH THE GITHUB GRAPHQL API", "IS5", 10.5, 1216, 45, theme.muted, {
      ls: 1.6,
      anchor: "end",
    }).svg,
  );
  parts.push(
    `<line x1="64" y1="66" x2="1216" y2="66" stroke="${theme.ink}" stroke-opacity="0.14" stroke-width="1.2"/>`,
  );
  const columns = [64, 356, 648, 940];
  metrics.forEach((metric, index) => {
    const x = columns[index];
    parts.push(textSvg(formatNumber(metric.value), "IS6", 36, x, 104, theme.ink).svg);
    const labelWidth = measureText(metric.label, "IS5", 10.5, 1.4);
    if (x + labelWidth > (columns[index + 1] ?? width - 64) - 24) {
      throw new Error(`Metric label too wide: ${metric.label}`);
    }
    parts.push(textSvg(metric.label, "IS5", 10.5, x, 126, theme.muted, { ls: 1.4 }).svg);
  });

  parts.push(
    `<line x1="64" y1="150" x2="1216" y2="150" stroke="${theme.ink}" stroke-opacity="0.14" stroke-width="1.2"/>`,
  );
  parts.push(`<circle class="dot" cx="67.5" cy="170.7" r="3.5" fill="${theme.accent}" opacity="0.55"/>`);
  parts.push(
    textSvg(`Updated automatically · ${generatedDate}`, "IS4", 12, 84, 175, theme.muted).svg,
  );
  parts.push(`<rect class="scan" x="64" y="148.8" width="56" height="2.4" rx="1.2" fill="${theme.accent}"/>`);

  return `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="${width}"
    height="${height}"
    viewBox="0 0 ${width} ${height}"
    role="img"
    aria-labelledby="activity-title activity-description"
  >
    <title id="activity-title">${escapeXml(username)} GitHub activity</title>
    <desc id="activity-description">Automatically updated contribution, commit, pull request, and public repository statistics.</desc>
    ${parts.join("\n    ")}
  </svg>
`;
}

await mkdir(outputDirectory, { recursive: true });

await Promise.all([
  writeFile(resolve(outputDirectory, "activity-light.svg"), cleanSvg(activitySvg("light"))),
  writeFile(resolve(outputDirectory, "activity-dark.svg"), cleanSvg(activitySvg("dark"))),
]);

console.log(
  `Generated profile statistics for ${username}: ${formatNumber(activity.contributions)} contributions, ${formatNumber(activity.commits)} commits, ${formatNumber(activity.pullRequests)} pull requests, and ${formatNumber(activity.repositories)} original public repositories.`,
);

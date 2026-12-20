import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const rootDir = fileURLToPath(root);
const config = JSON.parse(await readFile(new URL('data/config.json', root), 'utf8'));
const cases = JSON.parse(await readFile(new URL('data/cases.json', root), 'utf8'));
const promptsDir = new URL('prompts/', root);
const tracking = 'utm_source=github&utm_medium=readme&utm_campaign=awesome-midjourney-v9-prompts';
const DOCS_URL = `https://docs.beatapi.io/api-reference/image-api/mj-v9?${tracking}`;
const GITBOOK_URL = 'https://wmhub.gitbook.io/beatapi/model-guides/midjourney-v9-api-pricing-thinking-mode-and-4k-guide';
const RAPIDAPI_URL = 'https://rapidapi.com/kh844257437/api/midjourney-v9-api-ai-image-generator-grid-blend-4k';
const checkMode = process.argv.includes('--check');

function escHtml(s = '') {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function galleryUrl(lang) {
  return (lang === 'zh' ? 'https://beatapi.io/zh/midjourney-v9-prompts' : 'https://beatapi.io/midjourney-v9-prompts') + '?' + tracking;
}

function apiUrl(lang) {
  return (lang === 'zh' ? 'https://beatapi.io/zh/midjourney-api' : 'https://beatapi.io/midjourney-api') + '?variant=mj-v9&' + tracking;
}

function renderVisualGrid(items, lang) {
  const isZh = lang === 'zh';
  const webUrl = galleryUrl(lang);
  const rows = [];
  for (let i = 0; i < items.length; i += 3) {
    const chunk = items.slice(i, i + 3);
    const tds = chunk.map((item) => {
      const title = isZh ? (item.titleZh || item.title) : item.title;
      const preview = item.mediaUrl;
      const imgTag = preview
        ? `<a href="./prompts/${item.slug}.md"><img src="${escHtml(preview)}" alt="${escHtml(title)}" width="100%" /></a><br>`
        : '';
      const authorLabel = escHtml(item.author || 'Creator');
      const creditHtml = item.sourceUrl
        ? `<a href="${escHtml(item.sourceUrl)}">${authorLabel}</a>`
        : authorLabel;
      const promptLink = `<a href="./prompts/${item.slug}.md">${isZh ? '原词' : 'Prompt'}</a>`;
      const metaParts = [item.modelTag, item.aspectRatio].filter(Boolean);
      const metaText = metaParts.length ? `${escHtml(metaParts.join(' · '))} · ` : '';
      return [
        '<td width="33%" valign="top">',
        imgTag,
        `<a href="./prompts/${item.slug}.md"><strong>${escHtml(title)}</strong></a><br>`,
        `${creditHtml} · ${promptLink}<br>`,
        `<sub>${metaText}<a href="${webUrl}">${isZh ? '官网画廊' : 'Web Gallery'}</a></sub>`,
        '</td>',
      ]
        .filter(Boolean)
        .join('\n');
    });
    while (tds.length < 3) tds.push('<td width="33%" valign="top"></td>');
    rows.push(`<tr>\n${tds.join('\n')}\n</tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}

function buildPromptFile(item) {
  const lines = [`# ${item.title}`, ''];
  if (item.titleZh && item.titleZh !== item.title) {
    lines.push(`> ${item.titleZh}`, '');
  }
  if (item.mediaUrl) {
    lines.push(`<img src="${item.mediaUrl}" alt="${escHtml(item.title)}" width="720" />`, '');
  }
  lines.push('## Metadata', '');
  lines.push(`- **Collection:** ${config.name}`);
  lines.push(`- **Category:** ${item.category}`);
  lines.push(`- **Model:** ${item.modelTag}`);
  if (item.aspectRatio) lines.push(`- **Aspect Ratio:** ${item.aspectRatio}`);
  if (item.width && item.height) lines.push(`- **Preview Dimensions:** ${item.width} × ${item.height} px (WebP)`);
  if (item.tags?.length) lines.push(`- **V9 Flags:** ${item.tags.map((t) => `\`${t}\``).join(', ')}`);
  if (item.author && item.authorUrl) {
    lines.push(`- **Original Creator:** [${item.author}](${item.authorUrl})`);
  } else if (item.author) {
    lines.push(`- **Original Creator:** ${item.author}`);
  }
  if (item.sourceUrl) {
    lines.push(`- **Original X Post:** [View source post](${item.sourceUrl})`);
  }
  lines.push('', '## Original Prompt', '', '~~~~text', item.prompt, '~~~~', '');
  lines.push(
    '---',
    '',
    `Curated & self-hosted by [BeatAPI](https://beatapi.io?${tracking}) · [Live Prompt Gallery](${galleryUrl('en')}) · [Use Midjourney V9 via API](${apiUrl('en')}) · [API Reference](${DOCS_URL}) · [GitBook Guide](${GITBOOK_URL}) · [All prompts](./README.md) · [Back to gallery](../README.md)`,
    '',
  );
  return lines.join('\n');
}

function buildReadme(lang) {
  const isZh = lang === 'zh';
  const c = isZh ? config.zh : config.en;
  const liveGallery = galleryUrl(lang);
  const liveApi = apiUrl(lang);
  const pricing = `https://beatapi.io/pricing?${tracking}`;
  const docs = DOCS_URL;

  const catOrder = config.categories.map((x) => x.id);
  const byCat = new Map(catOrder.map((id) => [id, []]));
  for (const item of cases) {
    const cid = byCat.has(item.categoryId) ? item.categoryId : catOrder[0];
    byCat.get(cid).push(item);
  }

  const activeCategories = config.categories.filter((cat) => (byCat.get(cat.id) || []).length > 0);

  const topCtaBar = [
    `**[${isZh ? '在线提示词画廊' : 'Live Prompt Gallery'}](${liveGallery})**`,
    `**[${isZh ? '使用 Midjourney V9 API' : 'Use Midjourney V9 API'}](${liveApi})**`,
    `**[${isZh ? '价格方案' : 'Pricing'}](${pricing})**`,
    `**[${isZh ? 'API 文档' : 'API Docs'}](${docs})**`,
    `**[${isZh ? 'GitBook 指南' : 'GitBook Guide'}](${GITBOOK_URL})**`,
    `**[${isZh ? 'English' : '简体中文'}](${isZh ? './README.md' : './README.zh-CN.md'})**`,
    `**[${isZh ? `全部 ${cases.length} 条原词` : `All ${cases.length} Prompts`}](./prompts/README.md)**`,
    `**[RapidAPI](${RAPIDAPI_URL})**`,
  ].join(' · ');

  const categoryNav = [
    ...activeCategories.map((cat) => {
      const label = isZh ? cat.zh : cat.en;
      return `[${label} (${byCat.get(cat.id).length})](#${cat.id})`;
    }),
    `[${isZh ? 'V9 规格与定价' : 'V9 Highlights & Pricing'}](#v9-highlights)`,
    `[${isZh ? '完整索引表' : 'Full Table'}](./prompts/README.md)`,
  ].join(' · ');

  const sections = [
    '<!-- Generated by scripts/build.mjs. Edit data/cases.json or data/config.json and run `node scripts/build.mjs`. -->',
    '',
    `<p align="center"><a href="${liveGallery}"><img src="${config.heroMediaUrl}" alt="${escHtml(c.title)}" width="100%" /></a></p>`,
    '',
    `# ${c.title}`,
    '',
    c.tagline,
    '',
    topCtaBar,
    '',
    categoryNav,
    '',
  ];

  for (const cat of activeCategories) {
    const list = byCat.get(cat.id) || [];
    const label = isZh ? cat.zh : cat.en;
    sections.push(`<a id="${cat.id}"></a>`, '', `## ${label} (${list.length})`, '', renderVisualGrid(list, lang), '');
  }

  sections.push(
    '<a id="v9-highlights"></a>',
    '',
    `> **${c.statusBadge}**`,
    `> ${c.statusNote}`,
    '',
  );

  if (c.trackerTable?.rows?.length) {
    sections.push(`## ${c.trackerTable.heading}`, '');
    sections.push(`| ${c.trackerTable.headers.join(' | ')} |`);
    sections.push(`| ${c.trackerTable.headers.map(() => '---').join(' | ')} |`);
    for (const row of c.trackerTable.rows) {
      sections.push(`| ${row.join(' | ')} |`);
    }
    sections.push('');
  }

  if (c.extraSection) {
    sections.push(`## ${c.extraSection.heading}`, '', c.extraSection.body, '');
  }

  sections.push(
    `## ${isZh ? '如何使用提示词' : 'How to use these prompts'}`,
    '',
    ...c.howToUse.map((step, i) => `${i + 1}. ${step}`),
    '',
    `## ${isZh ? '更多 BeatAPI 开源提示词画廊' : 'More BeatAPI Prompt & Coding Galleries'}`,
    '',
    '- [Awesome Nano Banana 3 Prompts](https://github.com/BeatAPI/awesome-nano-banana-3-prompts) — Curated Nano Banana 3 prompts, layered SVG & 8K studies ([Live gallery](https://beatapi.io/nano-banana-3-prompts))',
    '- [Awesome FLUX 3.1 Prompts](https://github.com/BeatAPI/awesome-flux-3-1-prompts) — FLUX 3.1 Image prompts & editing examples ([Live gallery](https://beatapi.io/flux-3-1-prompts))',
    '- [Awesome GPT Image 2.6 Prompts](https://github.com/BeatAPI/awesome-gpt-image-2-6-prompts) — GPT Image 2.6 posters, cutouts & graphic prompts ([Live gallery](https://beatapi.io/gpt-image-2-6-prompts))',
    '- [Awesome Seedream 5.5 Prompts](https://github.com/BeatAPI/awesome-seedream-5-5-prompts) — Seedream 5.5 editorial & bilingual typography prompts ([Live gallery](https://beatapi.io/seedream-5-5-prompts))',
    '- [Awesome MiniMax H3 Prompts](https://github.com/BeatAPI/awesome-minimax-h3-prompts) — 550+ MiniMax H3 video generation prompts ([Live gallery](https://beatapi.io/minimax-h3-prompts))',
    '- [Awesome 3D Prompts](https://github.com/BeatAPI/awesome-3d-prompts) — 300+ self-hosted 3D prompts for Blender, Three.js & WebGL ([Live gallery](https://beatapi.io/gpt-6-astra-3d-prompts))',
    `- [BeatAPI Midjourney V9 Ecosystem](${liveApi}) — [\`midjourney-api\`](https://github.com/BeatAPI/midjourney-api) · [\`midjourney-mcp\`](https://github.com/BeatAPI/midjourney-mcp) · [\`midjourney-comfyui\`](https://github.com/BeatAPI/midjourney-comfyui) · [\`n8n-nodes-midjourney\`](https://github.com/BeatAPI/n8n-nodes-midjourney)`,
    '',
    `## ${isZh ? '官方分发入口' : 'Also Available On'}`,
    '',
    `[![Try on RapidAPI](https://img.shields.io/badge/Try%20on-RapidAPI-0055DA?style=flat-square)](${RAPIDAPI_URL})`,
    '',
    isZh
      ? `- **RapidAPI Hub：** [Midjourney V9 API on RapidAPI](${RAPIDAPI_URL}) — BeatAPI 在 RapidAPI Hub 的官方接入通道`
      : `- **RapidAPI Hub:** [Midjourney V9 API on RapidAPI](${RAPIDAPI_URL}) — official BeatAPI access channel on RapidAPI Hub`,
    '',
    `## ${isZh ? '版权与署名说明' : 'Credits & License'}`,
    '',
    c.credits,
    '',
  );

  return sections.join('\n');
}

function buildPromptsIndex() {
  const lines = [
    `# All ${cases.length} Creator-Shared Midjourney V9 Prompts`,
    '',
    `Complete machine-readable catalog: [\`data/cases.json\`](../data/cases.json) · [Live web gallery](${galleryUrl('en')}) · [Use Midjourney V9 via API](${apiUrl('en')}) · [API Docs](${DOCS_URL}) · [GitBook Guide](${GITBOOK_URL}) · [Back to README](../README.md)`,
    '',
    '| # | Title | Category | Model & Flags | Creator | Source | File |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  cases.forEach((item, i) => {
    const creator = item.authorUrl ? `[${item.author}](${item.authorUrl})` : (item.author || 'Creator');
    const src = item.sourceUrl ? `[X Post](${item.sourceUrl})` : '—';
    lines.push(
      `| ${i + 1} | ${item.title.replaceAll('|', '\\|')} | ${item.category} | ${item.modelTag} | ${creator} | ${src} | [Prompt](./${item.slug}.md) |`,
    );
  });
  lines.push('');
  return lines.join('\n');
}

const outputs = new Map([
  ['README.md', buildReadme('en')],
  ['README.zh-CN.md', buildReadme('zh')],
  ['prompts/README.md', buildPromptsIndex()],
  ...cases.map((item) => [`prompts/${item.slug}.md`, buildPromptFile(item)]),
]);

if (checkMode) {
  assert.equal(config.heroMediaUrl, './assets/readme-hero.webp', 'heroMediaUrl must point to ./assets/readme-hero.webp');
  assert.ok(existsSync(path.join(rootDir, 'assets/readme-hero.webp')), 'Missing assets/readme-hero.webp');
  for (const [relPath, expected] of outputs) {
    const actual = await readFile(path.join(rootDir, relPath), 'utf8');
    assert.equal(actual, expected, `Stale generated file: ${relPath}`);
    for (const match of actual.matchAll(/\]\(([^)]+)\)|(?:href|src)="([^"]+)"/g)) {
      const target = (match[1] ?? match[2]).replaceAll('&amp;', '&');
      if (target.startsWith('#')) {
        assert.ok(actual.includes(`id="${target.slice(1)}"`), `${relPath}: broken anchor ${target}`);
      } else if (!target.startsWith('https://') && !target.startsWith('http://')) {
        const resolved = path.resolve(rootDir, path.dirname(relPath), target.split('#')[0]);
        assert.ok(existsSync(resolved), `${relPath}: broken relative link ${target}`);
      } else {
        const u = new URL(target);
        if (u.hostname === 'beatapi.io') {
          assert.ok(
            u.pathname !== '/docs' &&
              u.pathname !== '/mcp' &&
              u.pathname !== '/prompts' &&
              u.pathname !== '/midjourney-v9-api' &&
              u.pathname !== '/zh/midjourney-v9-api',
            `${relPath}: forbidden path ${target}`,
          );
        }
      }
    }
  }
  console.log(`CHECK PASS ${config.repoName}: ${cases.length} cases, ${outputs.size} synced files, 0 broken links.`);
} else {
  await rm(promptsDir, { recursive: true, force: true });
  await mkdir(promptsDir, { recursive: true });
  for (const [relPath, content] of outputs) {
    await writeFile(path.join(rootDir, relPath), content, 'utf8');
  }
  console.log(`Built ${config.repoName}: ${cases.length} creator-shared Midjourney V9 visual cases`);
}

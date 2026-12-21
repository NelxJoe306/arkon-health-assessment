import fs from 'node:fs';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const GITHUB_API_BASE = 'https://api.github.com';
const MAX_DIFF_CHARS = 60_000;
const MAX_ISSUE_BODY_CHARS = 20_000;
const REQUEST_TIMEOUT_MS = 90_000;

const PR_COMMENT_MARKER = '<!-- deepseek-pr-review -->';
const ISSUE_COMMENT_MARKER = '<!-- deepseek-issue-triage -->';

const IGNORED_BASENAMES = new Set([
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
  'bun.lock',
  'npm-shrinkwrap.json',
  'composer.lock',
  'cargo.lock',
  'poetry.lock',
  'gemfile.lock',
]);

const IGNORED_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.tiff',
  '.avif',
  '.svg',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
  '.mp4',
  '.mp3',
  '.wav',
  '.pdf',
  '.zip',
  '.gz',
  '.tar',
  '.min.js',
  '.min.css',
  '.map',
];

const IGNORED_DIR_SEGMENTS = new Set([
  'dist',
  'build',
  '.next',
  'out',
  'coverage',
  'node_modules',
  '.nuxt',
  '.svelte-kit',
  'storybook-static',
]);

function shouldIgnoreFile(filename) {
  const normalized = filename.replaceAll('\\', '/').toLowerCase();
  const segments = normalized.split('/');
  const basename = segments[segments.length - 1] || '';

  if (IGNORED_BASENAMES.has(basename)) {
    return true;
  }

  for (let i = 0; i < segments.length - 1; i += 1) {
    if (IGNORED_DIR_SEGMENTS.has(segments[i])) {
      return true;
    }
  }

  return IGNORED_EXTENSIONS.some((ext) => basename.endsWith(ext));
}

function readEventPayload() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    throw new Error('Missing GITHUB_EVENT_PATH environment variable.');
  }
  const raw = fs.readFileSync(eventPath, 'utf8');
  return JSON.parse(raw);
}

function getRepoContext() {
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository || !repository.includes('/')) {
    throw new Error('Missing or invalid GITHUB_REPOSITORY environment variable.');
  }
  const [owner, repo] = repository.split('/');
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('Missing GITHUB_TOKEN environment variable.');
  }
  return { owner, repo, token };
}

async function githubRequest(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'arkon-deepseek-reviewer',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `GitHub API ${method} ${path} failed (${response.status}): ${errText.slice(0, 500)}`,
    );
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

async function listPaginated(path, token, maxPages = 10) {
  const items = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const separator = path.includes('?') ? '&' : '?';
    const batch = await githubRequest(`${path}${separator}per_page=100&page=${page}`, {
      token,
    });
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }
    items.push(...batch);
    if (batch.length < 100) {
      break;
    }
  }
  return items;
}

async function callDeepSeek({ apiKey, model, systemPrompt, userPrompt }) {
  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `DeepSeek API request failed (${response.status}): ${errText.slice(0, 500)}`,
    );
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('DeepSeek API returned an empty completion.');
  }
  return content;
}

function buildPrDiffPayload(files) {
  const kept = [];
  const ignored = [];

  for (const file of files) {
    if (shouldIgnoreFile(file.filename)) {
      ignored.push(file.filename);
    } else {
      kept.push(file);
    }
  }

  let diffText = '';
  let truncated = false;
  let includedFileCount = 0;

  for (const file of kept) {
    const header = [
      `### File: ${file.filename} (${file.status}, +${file.additions}/-${file.deletions})`,
      file.previous_filename ? `Renamed from: ${file.previous_filename}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const patchBody = file.patch
      ? `\`\`\`diff\n${file.patch}\n\`\`\``
      : '_[Binary file or patch omitted by GitHub API]_';

    const section = `${header}\n${patchBody}\n\n`;

    if (diffText.length + section.length > MAX_DIFF_CHARS) {
      const remaining = MAX_DIFF_CHARS - diffText.length;
      if (remaining > 200) {
        diffText += `${section.slice(0, remaining)}\n...[truncated due to ${MAX_DIFF_CHARS} char limit]\n`;
        includedFileCount += 1;
      }
      truncated = true;
      break;
    }

    diffText += section;
    includedFileCount += 1;
  }

  return {
    diffText,
    truncated,
    totalFiles: files.length,
    keptCount: kept.length,
    includedFileCount,
    ignoredFiles: ignored,
  };
}

async function runPrReview({ apiKey, model }) {
  const event = readEventPayload();
  const pr = event.pull_request;
  if (!pr) {
    throw new Error('Missing pull_request payload in GitHub event.');
  }

  const { owner, repo, token } = getRepoContext();
  const prNumber = pr.number;
  const headSha = (pr.head?.sha || '').slice(0, 7);

  const files = await listPaginated(`/repos/${owner}/${repo}/pulls/${prNumber}/files`, token);
  const {
    diffText,
    truncated,
    totalFiles,
    keptCount,
    includedFileCount,
    ignoredFiles,
  } = buildPrDiffPayload(files);

  let reviewBody;
  if (keptCount === 0 || !diffText.trim()) {
    reviewBody =
      '本次 PR 仅包含被自动过滤的 lockfile、静态资源或构建产物变更，无需要审查的源码 diff。';
  } else {
    const systemPrompt = [
      '你是一位严谨的资深全栈与安全代码审查工程师，请使用简洁、结构化的中文输出 PR 评审报告。',
      '必须严格按以下四个二级标题输出（每节只写有价值的发现；若无问题则明确写“未发现明显问题”）：',
      '## 1. P0 缺陷与安全',
      '## 2. 并发与数据一致性',
      '## 3. API 与校验',
      '## 4. 测试与可维护性',
      '要求：指出具体文件名与关键逻辑，给出可执行修复建议；不要复述 diff，不要空泛客套。',
    ].join('\n');

    const userPrompt = [
      `PR #${prNumber}: ${pr.title || '(无标题)'}`,
      pr.body ? `PR 描述:\n${pr.body.slice(0, 4000)}` : 'PR 描述: (无)',
      `变更统计: 共 ${totalFiles} 个文件，过滤 ${ignoredFiles.length} 个（lockfile/图片/svg/构建产物），本次送审 ${includedFileCount}/${keptCount} 个文件${truncated ? `（diff 已按 ${MAX_DIFF_CHARS} 字符上限截断）` : ''}。`,
      '',
      'Diff 内容:',
      diffText,
    ].join('\n');

    reviewBody = await callDeepSeek({ apiKey, model, systemPrompt, userPrompt });
  }

  const metaNotes = [
    `模型: \`${model}\``,
    headSha ? `Commit: \`${headSha}\`` : '',
    `文件: 送审 ${includedFileCount}/${keptCount}（总计 ${totalFiles}，过滤 ${ignoredFiles.length}）`,
    truncated ? `⚠️ Diff 超过 ${MAX_DIFF_CHARS.toLocaleString('en-US')} 字符上限，已截断` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const commentBody = [
    PR_COMMENT_MARKER,
    `# DeepSeek 自动代码审查`,
    '',
    `> ${metaNotes}`,
    '',
    reviewBody,
  ].join('\n');

  const existingComments = await listPaginated(
    `/repos/${owner}/${repo}/issues/${prNumber}/comments`,
    token,
  );
  const existing = existingComments.find(
    (comment) => typeof comment.body === 'string' && comment.body.includes(PR_COMMENT_MARKER),
  );

  if (existing) {
    await githubRequest(`/repos/${owner}/${repo}/issues/comments/${existing.id}`, {
      token,
      method: 'PATCH',
      body: { body: commentBody },
    });
    console.log(`Updated existing DeepSeek PR review comment #${existing.id} on PR #${prNumber}.`);
  } else {
    await githubRequest(`/repos/${owner}/${repo}/issues/${prNumber}/comments`, {
      token,
      method: 'POST',
      body: { body: commentBody },
    });
    console.log(`Posted new DeepSeek PR review comment on PR #${prNumber}.`);
  }
}

async function runIssueTriage({ apiKey, model }) {
  const event = readEventPayload();
  const issue = event.issue;
  if (!issue) {
    throw new Error('Missing issue payload in GitHub event.');
  }

  const { owner, repo, token } = getRepoContext();
  const issueNumber = issue.number;

  const existingComments = await listPaginated(
    `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
    token,
  );
  const alreadyTriaged = existingComments.some(
    (comment) => typeof comment.body === 'string' && comment.body.includes(ISSUE_COMMENT_MARKER),
  );

  if (alreadyTriaged) {
    console.log(`Issue #${issueNumber} already has a DeepSeek triage comment. Skipping.`);
    return;
  }

  const rawBody = typeof issue.body === 'string' ? issue.body : '';
  const bodyTruncated = rawBody.length > MAX_ISSUE_BODY_CHARS;
  const issueBody = bodyTruncated
    ? `${rawBody.slice(0, MAX_ISSUE_BODY_CHARS)}\n...[truncated]`
    : rawBody || '(未提供正文)';

  const systemPrompt = [
    '你是一位高效的研发分诊（Triage）助手，请根据 Issue 标题与正文使用简洁、结构化的中文输出分诊建议。',
    '必须严格按以下三个二级标题输出：',
    '## 1. 类型建议',
    '从 `bug`、`enhancement`、`question`、`docs` 中选择一个最匹配的主类型（可附 1 个次类型），并用一句话说明理由。',
    '## 2. 可能涉及模块',
    '列出可能涉及的前端/后端/API/测试/CI 模块及排查方向。',
    '## 3. 复现与核查清单',
    '给出 3-6 条 Markdown 勾选框（`- [ ]`）核查项，帮助作者或开发者快速补充信息、复现问题或确认验收边界。',
  ].join('\n');

  const userPrompt = [
    `Issue #${issueNumber}: ${issue.title || '(无标题)'}`,
    '',
    'Issue 正文:',
    issueBody,
  ].join('\n');

  const triageBody = await callDeepSeek({ apiKey, model, systemPrompt, userPrompt });

  const commentBody = [
    ISSUE_COMMENT_MARKER,
    `# DeepSeek Issue 自动分诊`,
    '',
    `> 模型: \`${model}\`${bodyTruncated ? ' | ⚠️ Issue 正文过长，已截断分析' : ''}`,
    '',
    triageBody,
  ].join('\n');

  await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}/comments`, {
    token,
    method: 'POST',
    body: { body: commentBody },
  });
  console.log(`Posted DeepSeek triage comment on Issue #${issueNumber}.`);
}

async function main() {
  const mode = process.argv[2];
  if (mode !== 'pr' && mode !== 'issue') {
    console.error('Usage: node .github/scripts/deepseek-reviewer.mjs <pr|issue>');
    process.exit(1);
  }

  const apiKey = (process.env.DEEPSEEK_API_KEY || '').trim();
  if (!apiKey) {
    console.log(
      '[deepseek-reviewer] DEEPSEEK_API_KEY 未配置，已跳过 DeepSeek 自动审查（不阻断 CI）。',
    );
    process.exit(0);
  }

  const model = (process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim() || 'deepseek-chat';

  if (mode === 'pr') {
    await runPrReview({ apiKey, model });
  } else {
    await runIssueTriage({ apiKey, model });
  }
}

main().catch((error) => {
  console.error('[deepseek-reviewer] Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});

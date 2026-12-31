import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let server;
let baseUrl;
let browser;

before(async () => {
  server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    const file = pathname === '/' ? path.join(root, 'index.html') : path.join(root, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    res.setHeader('Content-Type', path.extname(file) === '.html' ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8');
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function makePage() {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: { requestAdapter: async () => localStorage.getItem('alter-test-no-adapter') === '1' ? null : ({}) }
    });
  });
  const page = await context.newPage();
  await page.route('https://esm.run/@mlc-ai/web-llm', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    headers: { 'access-control-allow-origin': '*' },
    body: [
      "export const prebuiltAppConfig = { model_list: [{ model_id: 'Qwen3.5-2B-q4f16_1-MLC' }, { model_id: 'Qwen3.5-0.8B-q4f16_1-MLC' }] };",
      "export async function hasModelInCache() { return true; }",
      "export async function CreateMLCEngine(modelId) {",
      "  globalThis.__alterEngineCreates = (globalThis.__alterEngineCreates || 0) + 1;",
      "  if (modelId === 'Qwen3.5-0.8B-q4f16_1-MLC' && localStorage.getItem('alter-test-fail-0.8b') === '1') throw new Error('mock 0.8B initialization failure');",
      "  return { resetChat: async () => {}, chat: { completions: { create: async ({ messages }) => {",
      "    if (modelId === 'Qwen3.5-0.8B-q4f16_1-MLC' && localStorage.getItem('alter-test-device-lost') === '1') { localStorage.removeItem('alter-test-device-lost'); throw new Error('The current Object has already been disposed'); }",
      "    const user = [...messages].reverse().find(m => m.role === 'user')?.content || '';",
      "    const hasPriorAssistant = messages.some(m => m.role === 'assistant' && m.content.includes('続けて実装しますか？'));",
      "    const system = messages.find(m => m.role === 'system')?.content || '';",
      "    const naturalShortReplyRule = system.includes('短い発言・相づち・自己紹介・冗談を、分析課題や設定説明の依頼だと勝手に解釈しないでください。');",
      "    const hasContinuation = messages.some(m => m.role === 'assistant' && m.content.includes('FIRST_SEGMENT'));",
      "    const body = hasContinuation ? 'SECOND_SEGMENT' : user === '分割生成テスト' ? 'FIRST_SEGMENT' : user.startsWith('長文テスト') ? Array.from({ length: 260 }, (_, i) => '段落' + i + '：長い回答が途中で消えず、最後まで保存されることを確認します。').join('\\n\\n') : user === 'thinkタグ確認' ? '<think>内部タグが閉じていなくても回答本文は残ります。' : user === 'はい、野獣先輩です。' && naturalShortReplyRule ? 'そうなんですね。' : user === 'お願いします' && hasPriorAssistant ? '## 文脈継続テスト\\n\\n直前の依頼を引き継ぎました。' : user === '確認依頼を出す' ? '続けて実装しますか？' : user.includes('search') || user.includes('検索') ? '## 検索テスト\\n\\n確認しました。[1]\\n\\n[参照ページ](https://example.com/source)' : '## テスト回答\\n\\n- 項目A\\n- 項目B\\n\\n[公式リンク](https://example.com)';",
      "    return { async *[Symbol.asyncIterator]() { const size = body.length > 1000 ? 48 : body.length; for (let i = 0; i < body.length; i += size) { yield { choices: [{ delta: { content: body.slice(i, i + size) }, finish_reason: i + size >= body.length && user === '分割生成テスト' && !hasContinuation ? 'length' : (i + size >= body.length ? 'stop' : null) }] }; if (body.length > 1000) await new Promise(resolve => setTimeout(resolve, 10)); } } };",
      "  }}}};",
      "}"
    ].join('\n')
  }));
  await page.route('https://api.tavily.com/**', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({
      results: [{
        title: 'Mock official source',
        url: 'https://example.com/source',
        content: 'This is a mocked search result for automated UI testing.',
        score: 0.99
      }]
    })
  }));
  return { context, page };
}

test('message sending, Markdown, copy, chat history, and responsive layout', async () => {
  const { context, page } = await makePage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(baseUrl);
  await page.getByRole('heading', { name: '何をお手伝いしましょうか？' }).waitFor();

  const prompt = page.locator('#prompt');
  const send = page.locator('#send');
  assert.equal(await send.isDisabled(), true);
  await prompt.fill('動作確認');
  assert.equal(await send.isDisabled(), false);
  await send.click();

  await page.getByRole('heading', { name: 'テスト回答' }).waitFor();
  assert.equal(await page.locator('.message.assistant li').count(), 2);
  const officialLink = page.getByRole('link', { name: '公式リンク' });
  assert.equal(await officialLink.getAttribute('href'), 'https://example.com');
  assert.equal(await officialLink.getAttribute('rel'), 'noopener noreferrer');

  await page.getByRole('button', { name: '回答をコピー' }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /テスト回答/);

  await page.getByRole('button', { name: /新しいチャット/ }).click();
  assert.equal(await page.locator('#messages').isHidden(), true);
  assert.equal(await page.locator('#history button').count(), 2);
  await page.locator('#history button').nth(1).click();
  await page.getByRole('heading', { name: 'テスト回答' }).waitFor();

  await page.reload();
  await page.getByRole('heading', { name: 'テスト回答' }).waitFor();

  // モバイル幅でも入力欄と会話領域が画面幅からはみ出さないことを確認。
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const composerBounds = await page.locator('.composer-wrap').boundingBox();
    assert.ok(composerBounds && composerBounds.x >= 0 && composerBounds.x + composerBounds.width <= width, 'composer overflow at ' + width + 'px');
    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(documentWidth <= width, 'horizontal page overflow at ' + width + 'px');
  }

  // Enter送信を3回行い、送信ロックが解除されることを確認。
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /新しいチャット/ }).click();
    await prompt.fill('Enter送信テスト ' + (i + 1));
    await prompt.press('Enter');
    await page.getByRole('heading', { name: 'テスト回答' }).waitFor();
    await page.locator('#send').waitFor();
  }

  assert.deepEqual(pageErrors, []);
  await context.close();
});


test('short confirmation continues context only after an assistant question', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  const prompt = page.locator('#prompt');
  await prompt.fill('確認依頼を出す');
  await page.locator('#send').click();
  await page.getByText('続けて実装しますか？').waitFor();

  await prompt.fill('お願いします');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: '文脈継続テスト' }).waitFor();
  await context.close();
});
test('AI model can be preloaded before the first message', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  const preload = page.locator('#preloadModel');
  await preload.click();
  await page.getByText('AIモデルの準備が完了しました。次回から保存データを再利用します。').waitFor();
  assert.equal(await preload.isDisabled(), true);
  assert.equal(await preload.innerText(), '準備完了');
  await context.close();
});

test('image and video attachments are stored, shown in chat, and restored after reload', async () => {
  const { context, page } = await makePage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(baseUrl);

  await page.locator('#imageInput').setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/bXcAAAAASUVORK5CYII=', 'base64')
  });
  await page.locator('#videoInput').setInputFiles({
    name: 'sample.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109])
  });
  assert.equal(await page.locator('#pendingAttachments .attachment-chip').count(), 2);
  await page.locator('#prompt').fill('添付ファイルのテスト');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: 'テスト回答' }).waitFor();
  await page.locator('.message.user img[alt="sample.png"]').waitFor();
  await page.locator('.message.user video[aria-label="sample.mp4"]').waitFor();
  assert.equal(await page.locator('.message.user').count(), 1);
  await page.reload();
  await page.locator('.message.user img[alt="sample.png"]').waitFor();
  await page.locator('.message.user video[aria-label="sample.mp4"]').waitFor();
  assert.deepEqual(pageErrors, []);
  await context.close();
});

test('search result links render as usable HTTPS links', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('最新の仕様を検索して');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: '検索テスト' }).waitFor();
  const sourceLink = page.getByRole('link', { name: 'Mock official source' });
  assert.equal(await sourceLink.getAttribute('href'), 'https://example.com/source');
  assert.equal(await sourceLink.getAttribute('target'), '_blank');
  assert.equal(await sourceLink.getAttribute('rel'), 'noopener noreferrer');
  await context.close();
});

test('project documentation links resolve to existing files or valid HTTPS URLs', () => {
  const docs = ['README.md', 'docs/architecture.md', 'docs/ai-development.md', 'docs/model-evaluation.md', 'docs/development-plan.md', 'docs/research-master.md'];
  for (const doc of docs) {
    const content = fs.readFileSync(path.join(root, doc), 'utf8');
    for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].trim();
      if (/^https:\/\//i.test(target)) {
        assert.doesNotThrow(() => new URL(target), `${doc}: ${target}`);
      } else if (!/^(mailto:|#)/i.test(target)) {
        const localPath = target.split('#')[0].split('?')[0];
        assert.ok(fs.existsSync(path.resolve(root, path.dirname(doc), localPath)), `${doc}: missing ${target}`);
      }
    }
  }
});


test('answers continue automatically when the model reaches its output limit', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('分割生成テスト');
  await page.locator('#send').click();
  await page.getByText('SECOND_SEGMENT').waitFor();
  const answer = await page.locator('.message.assistant .message-content').innerText();
  assert.match(answer, /FIRST_SEGMENT/);
  assert.match(answer, /SECOND_SEGMENT/);
  await context.close();
});

test('long streamed answers remain visible and are saved in chat history', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('長文テスト');
  await page.locator('#send').click();
  await page.getByText('段落259：長い回答が途中で消えず、最後まで保存されることを確認します。').waitFor({ timeout: 15000 });
  const visibleText = await page.locator('.message.assistant .message-content').innerText();
  assert.match(visibleText, /段落0：/);
  assert.match(visibleText, /段落259：/);
  await page.reload();
  await page.getByText('段落259：長い回答が途中で消えず、最後まで保存されることを確認します。').waitFor();
  const restoredText = await page.locator('.message.assistant .message-content').innerText();
  assert.match(restoredText, /段落0：/);
  assert.match(restoredText, /段落259：/);
  await context.close();
});

test('an unclosed think tag does not erase the remaining answer', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('thinkタグ確認');
  await page.locator('#send').click();
  await page.getByText('内部タグが閉じていなくても回答本文は残ります。').waitFor();
  await context.close();
});


test('short statements are not turned into unsolicited role or intent analysis', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('はい、野獣先輩です。');
  await page.locator('#send').click();
  await page.getByText('そうなんですね。').waitFor();
  const answer = await page.locator('.message.assistant .message-content').innerText();
  assert.equal(answer, 'そうなんですね。');
  await context.close();
});

test('0.8B is preferred and falls back to 2B when initialization fails', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.evaluate(() => localStorage.setItem('alter-test-fail-0.8b', '1'));
  await page.locator('#prompt').fill('フォールバック確認');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: 'テスト回答' }).waitFor();
  assert.match(await page.locator('.composer-note').innerText(), /Qwen3\.5-2B-q4f16_1-MLC/);
  await context.close();
});

test('keeps the model loaded across sends and rebuilds the lightweight engine after a disposed-object error', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.evaluate(() => localStorage.setItem('alter-test-device-lost', '1'));
  await page.locator('#prompt').fill('GPU復旧テスト');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: 'テスト回答' }).last().waitFor();
  assert.equal(await page.evaluate(() => globalThis.__alterEngineCreates), 2, 'engine should be recreated after disposed-object failure');
  assert.match(await page.locator('.composer-note').innerText(), /Qwen3\.5-0\.8B-q4f16_1-MLC/);
  await page.locator('#prompt').fill('2回目の送信');
  await page.locator('#send').click();
  await page.getByRole('heading', { name: 'テスト回答' }).last().waitFor();
  assert.match(await page.locator('.composer-note').innerText(), /Qwen3\.5-0\.8B-q4f16_1-MLC/);
  await context.close();
});

test('short self-identification is answered briefly without invoking model-generated background claims', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.locator('#prompt').fill('はい、野獣先輩です。');
  await page.locator('#send').click();
  await page.getByText('そうなんですね。').waitFor();
  assert.equal(await page.locator('.message.assistant .message-content').last().innerText(), 'そうなんですね。');
  await context.close();
});


test('shiritori rejects unknown words and only plays validated non-losing words', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  const prompt = page.locator('#prompt');
  await prompt.fill('しりとりしよう');
  await page.locator('#send').click();
  await page.getByText(/次は「ご」から始まる言葉/).waitFor();

  await prompt.fill('ごあ');
  await page.locator('#send').click();
  await page.getByText('その言葉は登録済みの語彙で確認できません。実在する別の言葉を入力してください。').waitFor();

  await prompt.fill('ごりら');
  await page.locator('#send').click();
  await page.getByText(/私の言葉は「らっぱ」です|私の言葉は「らくだ」です|私の言葉は「らじお」です|私の言葉は「らいおん」です/).waitFor();

  const answer = await page.locator('.message.assistant .message-content').last().innerText();
  assert.match(answer, /私の言葉は「ら/);
  assert.doesNotMatch(answer, /私の言葉は「[^」]*ん」/);
  await context.close();
});

test('shiritori ends immediately when a valid user word ends in ん', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  const prompt = page.locator('#prompt');
  await prompt.fill('しりとりしよう');
  await page.locator('#send').click();
  await page.getByText(/次は「ご」から始まる言葉/).waitFor();

  await prompt.fill('ごはん');
  await page.locator('#send').click();
  await page.getByText('「ごはん」ですね。「ん」で終わったので、あなたの負けです。ゲームを終了しました。').waitFor();

  await prompt.fill('こんにちは');
  await page.locator('#send').click();
  await page.getByText('こんにちは。').waitFor();
  await context.close();
});


test('WebGPU adapter failure reports actionable diagnostics and can be retried', async () => {
  const { context, page } = await makePage();
  await page.goto(baseUrl);
  await page.evaluate(() => localStorage.setItem('alter-test-no-adapter', '1'));
  await page.locator('#preloadModel').click();
  await page.getByText(/WebGPUアダプターを取得できませんでした/).waitFor();
  const status = await page.locator('.composer-note').innerText();
  assert.match(status, /WebGPUアダプターを取得できませんでした/);
  assert.match(status, /attempts|診断情報/);
  await page.evaluate(() => localStorage.removeItem('alter-test-no-adapter'));
  await page.locator('#preloadModel').click();
  await page.getByText('AIモデルの準備が完了しました。次回から保存データを再利用します。').waitFor();
  await context.close();
});

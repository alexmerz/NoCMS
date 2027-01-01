// Login to the Bing Webmaster Tools, only with the right to read. Needs no packages.
//
//   node access.mjs login --redirect <URL>   run by the user in their own terminal, never by Claude: it asks for secrets
//   node access.mjs forget                   deletes the login from this computer
//
// The redirect URI must be exactly the one of the OAuth client, an https address of the user. Bing does not accept localhost.
// Everything secret is in .nocms-bing-webmaster-tools in the home directory of the user, and is never printed.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const SCOPE = 'webmaster.read';
const HOME = path.join(homedir(), '.nocms-bing-webmaster-tools');
const CLIENT = path.join(HOME, 'client.json');
const LOGIN = path.join(HOME, 'login.json');
export class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };

function load(file) {
  if (!existsSync(file)) stop('There is no login for Bing on this computer yet. The user has to log in first, see references/access.md');
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return stop(`${file} cannot be read. The user has to log in again`); }
}
// First a new file, then the exchange: an interruption must not destroy the login
function save(file, value) {
  mkdirSync(HOME, { recursive: true, mode: 0o700 });
  writeFileSync(`${file}.new`, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  renameSync(`${file}.new`, file);
}

async function token(fields) {
  const { client_id, client_secret } = load(CLIENT);
  let answer;
  let text;
  try {
    answer = await fetch('https://www.bing.com/webmasters/oauth/token', { method: 'POST', redirect: 'error', body: new URLSearchParams({ client_id, client_secret, ...fields }), signal: AbortSignal.timeout(60000) });
    text = await answer.text();
  } catch (error) { stop(`Bing cannot be reached: ${error.message}`); }
  let data = {};
  try { data = JSON.parse(text) ?? {}; } catch { /* reported below */ }
  if (!answer.ok || !data.access_token) stop(`Bing gives no access: ${answer.status} ${data.error ?? ''} ${data.error_description ?? ''}`.trim());
  return data;
}

// An access token for about an hour. Only for the requests of fetch.mjs, never to be printed
export async function accessToken() {
  const login = load(LOGIN);
  const data = await token({ grant_type: 'refresh_token', refresh_token: login.refresh_token });
  if (data.refresh_token && data.refresh_token !== login.refresh_token) save(LOGIN, { ...login, refresh_token: data.refresh_token });
  return data.access_token;
}

function ask(question, hidden = false) {
  return new Promise((done, fail) => {
    let mute = false;
    let answered = false;
    const output = new Writable({ write(chunk, _, next) { if (!mute) process.stdout.write(chunk); next(); } });
    const lines = createInterface({ input: process.stdin, output, terminal: true });
    lines.question(question, (answer) => { answered = true; lines.close(); if (hidden) process.stdout.write('\n'); done(answer.trim()); });
    lines.on('close', () => { if (!answered) fail(new Stop('Cancelled')); });
    mute = hidden;
  });
}

async function login(redirect) {
  if (!process.stdin.isTTY) stop('The login asks for secrets, so the user has to run it in their own terminal');
  if (!URL.canParse(redirect ?? '') || new URL(redirect).protocol !== 'https:') stop('Needs --redirect with the redirect URI of the OAuth client, an https address');
  if (!existsSync(CLIENT)) {
    const client_id = await ask('Client ID: ');
    const client_secret = await ask('Client secret (not shown while you type): ', true);
    if (!client_id || !client_secret) stop('The client ID or the client secret is missing');
    save(CLIENT, { client_id, client_secret });
  }
  const state = randomBytes(24).toString('base64url');
  console.log(`\nOpen this link and allow the access:\n\nhttps://www.bing.com/webmasters/oauth/authorize?${new URLSearchParams({ response_type: 'code', client_id: load(CLIENT).client_id, redirect_uri: redirect, scope: SCOPE, state })}\n`);
  const query = codeFrom(await ask('Then copy the whole address from the address bar of the browser to here, within 5 minutes: '), state);
  const data = await token({ grant_type: 'authorization_code', code: query, redirect_uri: redirect });
  if (!data.refresh_token) stop('Bing did not give a lasting login');
  save(LOGIN, { scope: SCOPE, created: new Date().toISOString(), refresh_token: data.refresh_token });
  console.log('Logged in, only for reading. Go on in the chat with Claude.');
}

export function codeFrom(address, state) {
  if (!URL.canParse(address)) stop('This is not an address');
  const query = new URL(address).searchParams;
  if (query.get('error')) stop(`Bing reports: ${query.get('error')}`);
  if (!query.get('code')) stop('There is no code in this address');
  if (query.has('state') && query.get('state') !== state) stop('This address belongs to another login. Start again');
  return query.get('code');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    if (command === 'login') await login(rest[rest.indexOf('--redirect') + 1]);
    else if (command === 'forget') { rmSync(CLIENT, { force: true }); rmSync(LOGIN, { force: true }); console.log('Deleted from this computer. The user also deletes the OAuth client at Bing, under Settings, API Access.'); }
    else stop('Needs login or forget');
  } catch (error) { console.error(error instanceof Stop ? error.message : error); process.exitCode = 2; }
}

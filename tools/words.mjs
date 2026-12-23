// Words that must never be in these videos, or in the title, caption and tags that go up with them: gambling and betting
// (also the names of betting sites), crypto and trading tips. Platforms limit or remove such videos, so nothing lets
// these through. Names of games are other people's brands: they are stopped too, but a piece that is really about one can
// say "allow": ["Minecraft"] in its JSON file. Words are matched whole, in English, roman Urdu and Urdu, so cricket teams,
// players and cities pass. block-town, physics-reel, paper-reel and metaphor-reel all ship this same file.
import fs from 'node:fs'; import path from 'node:path';

const GAMBLING = [
  'gambl(?:e|es|ed|er|ers|ing)', 'casinos?', 'betting', 'bett(?:or|ors)', 'bet ?slips?',
  'bets? on (?:(?:the|a|an|your|this|that|tonight(?:\\x27s|s)?|today(?:\\x27s|s)?) )?(?:match(?:es)?|games?|teams?|winners?|results?|scores?|toss|horses?|races?|cricket|football|psl|ipl|lahore|karachi|islamabad|peshawar|quetta|multan|hyderabad|rawalpindi\\w*|pakistan|india)', // "they bet on silicon" passes
  '(?:place|placed|places|placing|make|making|take|taking) (?:(?:your|my|our|their|his|her|a|the|some|all) )?bets?', 'bookies?', 'book ?makers?', 'sports ?books?', 'wager(?:s|ed|ing)?',
  'jackpots?', 'roulettes?', 'poker', 'black ?jack', 'baccarat', 'bingo', 'keno', 'slot machines?', '(?:online|free|casino) slots', 'free spins?', 'lotter(?:y|ies)', 'lotto', 'scratch ?cards?', 'sweep ?stakes?', 'raffles?', 'teen ?patti',
  'satta(?:h)?', 'satte?[- ]?baa?z(?:i|on|ee)?', 'jua', 'jua ?khan(?:a|e)', 'juw?aa?ri', // roman Urdu (matka = a clay pot, so it stays)
  // betting sites; written together, because "Karachi Kings draft" or "1 win" must pass
  '1x[- ]?bet', '1xbit', '1win', '10cric', '22bet', 'bet[- ]?365', 'bet ?fair', 'betway', 'betwinner', 'betpro', 'crickex', 'dafabet', 'draftkings', 'fanduel', 'ladbrokes', 'leonbet', 'linebet', 'lotus ?365', 'megapari', 'melbet', 'mostbet', 'paddy ?power', 'parimatch', 'pokerstars', 'rajabets?', 'skybet', 'stake\\.com', 'unibet',
  // Urdu. بیٹنگ (batting), شرط (a condition) and بازی (a round) are not here; جواب, جوان and جواہر are other words
  'جوا', 'جواری(?:وں)?', 'جوئے ?(?:کا|کے|کی|خانہ|خانے|باز|بازی|میں)', 'سٹہ', 'سٹے ?باز(?:ی|وں)?', 'قمار ?(?:باز|بازی|خانہ|خانے)?', 'لاٹری(?:اں|وں)?', 'کیسینو', 'کسینو', 'جیک ?پاٹ',
];
const CRYPTO = [
  'crypto(?:s|[- ]?currenc(?:y|ies)|[- ]?coins?|[- ]?trad(?:er|ers|ing))?', 'bitcoins?', 'btc', 'ethereum', 'dogecoin', 'solana', 'altcoins?', 'meme ?coins?', 'stable ?coins?', 'nfts?', 'web3(?:\\.0)?', 'web 3\\.0', 'blockchains?', 'binance', 'coinbase', 'usdt',
  '(?:trading|forex|crypto|binary options?) signals?', 'binary options?', 'forex trad(?:er|ers|ing)', 'کرپٹو', 'بٹ ?کوائن',
];
const GAMES = ['roblox', 'minecraft', 'fortnite'];
const whole = (list) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${list.join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
export const AVOID = [['gambling', whole(GAMBLING)], ['crypto', whole(CRYPTO)], ['a brand name', whole(GAMES)]];
// one spelling for matching: no Arabic vowel marks or stretch, Urdu forms of ye, kaf and he, straight quotes, single spaces
const flat = (s) => String(s).normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/\u064A/g, '\u06CC').replace(/\u0643/g, '\u06A9').replace(/[\u0647\u0629\u06C3]/g, '\u06C1').replace(/[\u200B-\u200D\u2060]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');

// texts = [[where, text], ...]. Only names of games can be allowed.
export function checkWords(texts, allow = []) {
  const ok = new Set([].concat(allow ?? []).map((w) => flat(w).trim().toLowerCase())), hits = new Map();
  for (const [where, t] of texts) if (t) for (const [kind, re] of AVOID) for (const m of flat(t).matchAll(re)) if (kind !== 'a brand name' || !ok.has(m[0].toLowerCase())) hits.set(`"${m[0]}" (${kind}) in ${where}`, kind);
  const u = [...hits.keys()], brandOnly = u.length && [...hits.values()].every((k) => k === 'a brand name');
  return u.length ? { ok: false, detail: `${u.slice(0, 5).join('; ')}${u.length > 5 ? ` and ${u.length - 5} more` : ''}: ${brandOnly ? 'change it, or allow this name with "allow" in the piece\'s JSON file' : 'use other words (gambling and crypto can never be allowed)'}` } : { ok: true, detail: 'no gambling, betting or crypto, no brand names' };
}
// every piece of text in a JSON file, but not the "allow" list itself, colours or file names
export const strings = (v, where = '') => typeof v === 'string' ? (/^#[0-9a-f]{3,8}$/i.test(v) || /\.(png|jpe?g|svg|wav|mp3|m4a|mp4|ttf|json)$/i.test(v) ? [] : [[where, v]]) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (k === 'allow' ? [] : strings(x, where ? `${where}.${k}` : k))) : [];
// the words a scene file draws: the text in quotes, comments left out
export const quoted = (code) => [...String(code).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(,])\/\/.*$/gm, '$1').matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]).join(' | ');
// the texts that go up with a video, when they are next to it: title.txt, description.txt, caption.txt, tags.txt, pinned-comment.txt
export const postTexts = (dir) => ['title.txt', 'description.txt', 'caption.txt', 'tags.txt', 'pinned-comment.txt'].map((f) => [f, path.join(dir, f)]).filter(([, p]) => fs.existsSync(p)).map(([f, p]) => [f, fs.readFileSync(p, 'utf8')]);

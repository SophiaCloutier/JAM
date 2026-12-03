/**
 * Finds a wikiHow article for an interest, so invitations can link to real step-by-step instructions.
 * wikiHow's search API is not available, so this checks a short list of likely article addresses and keeps the
 * first one that exists. wikiHow's own redirects map plain names to the right article ("Knitting" → "Knit").
 * Only the interest's name is sent, never anything about a user.
 */
export type Guide = { title: string; url: string };

/** Article titles for the suggested interests, whose wikiHow titles a simple rule would not guess. */
const KNOWN: Record<string, string> = {
  drawing: 'Draw',
  painting: 'Paint',
  pottery: 'Make Pottery',
  scrapbooking: 'Scrapbook',
  collage: 'Make a Collage',
  origami: 'Make Origami',
  knitting: 'Knit',
  embroidery: 'Embroider',
  photography: 'Start Doing Photography',
  'creative writing': 'Write Creatively',
  guitar: 'Play Guitar',
  drums: 'Play Drums',
  singing: 'Sing',
};
const SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'to', 'and', 'with', 'for']);
const TIMEOUT_MS = 5000;
/** Answers per interest for this process: a guide, or null when wikiHow has none. Network failures are not kept. */
const cache = new Map<string, Guide | null>();

/** "make a zine" → "Make-a-Zine", the form of a wikiHow address. */
function slug(title: string) {
  return title
    .split(' ')
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w.toLowerCase()) ? w.toLowerCase() : w[0]!.toUpperCase() + w.slice(1)))
    .map(encodeURIComponent)
    .join('-');
}

/** Likely article titles for an interest, most specific first. */
export function candidates(tag: string) {
  const t = tag.trim().toLowerCase().replace(/\s+/g, ' ');
  // "painting" → "paint", "knitting" → "knit": wikiHow titles are usually verbs.
  let verb = t.endsWith('ing') && !t.includes(' ') && t.length > 5 ? t.slice(0, -3) : '';
  if (verb && verb.at(-1) === verb.at(-2)) verb = verb.slice(0, -1);
  const titles = [KNOWN[t], t, verb, `make ${t}`, `play ${t}`, `make a ${t}`, `do ${t}`];
  return [...new Set(titles.filter((x): x is string => !!x).map(slug))];
}

/** "https://www.wikihow.com/Make-a-Collage" → "How to Make a Collage". */
function titleOf(url: URL) {
  return `How to ${decodeURIComponent(url.pathname.slice(1)).replaceAll('-', ' ')}`;
}

/** The wikiHow guide for an interest, or undefined when there is none or wikiHow could not be reached. */
export async function wikiHowGuide(tag: string, fetcher: typeof fetch = fetch): Promise<Guide | undefined> {
  const key = tag.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? undefined;
  let unsure = false;
  const results = await Promise.all(
    candidates(key).map(async path => {
      try {
        const response = await fetcher(`https://www.wikihow.com/${path}`, {
          method: 'HEAD',
          redirect: 'follow',
          headers: { 'User-Agent': 'JAM-event-copy/1.0' },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        const url = new URL(response.url || `https://www.wikihow.com/${path}`);
        // Redirects may lead to a sister site (wikihow.life); anything off wikiHow, or its home page, is not a guide.
        if (response.ok && /(^|\.)wikihow\.[a-z]+$/.test(url.hostname) && url.pathname.length > 1) {
          return { title: titleOf(url), url: url.href };
        }
        if (response.status !== 404 && response.status !== 410) unsure = true;
      } catch {
        unsure = true;
      }
      return undefined;
    }),
  );
  const guide = results.find(r => r !== undefined);
  if (guide || !unsure) cache.set(key, guide ?? null);
  return guide;
}

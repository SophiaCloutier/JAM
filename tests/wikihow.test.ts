import { describe, expect, mock, test } from 'bun:test';
import { candidates, wikiHowGuide } from '../src/wikihow.ts';

/*
 * Testing strategy (fetch is faked; no network)
 *
 * candidates(tag)
 *   partition: a suggested interest (known title first); an "-ing" word (verb form); a doubled consonant; several words
 * wikiHowGuide(tag, fetcher)
 *   partition on responses: one candidate exists; it exists only after a redirect (to a sister site);
 *     none exist (all 404); a request fails; a redirect leaves wikiHow
 *   partition on the cache: a definite answer is kept; an answer after a failure is not
 */

/** A fake fetch: `pages` maps a requested path to [status, final URL after redirects]. Anything else is 404. */
function fakeFetch(pages: Record<string, [number, string?]>, fail: string[] = []) {
  return mock(async (input: string | URL | Request) => {
    const path = new URL(String(input)).pathname.slice(1);
    if (fail.includes(path)) throw new Error('network down');
    const [status, final] = pages[path] ?? [404];
    const response = new Response(null, { status });
    Object.defineProperty(response, 'url', { value: final ?? String(input) });
    return response;
  });
}

describe('candidates', () => {
  test('a suggested interest tries its known wikiHow title first', () => {
    expect(candidates('pottery')[0]).toBe('Make-Pottery');
    expect(candidates('creative writing')[0]).toBe('Write-Creatively');
  });
  test('an -ing word also tries its verb, undoubling a final consonant', () => {
    expect(candidates('beading')).toContain('Bead');
    expect(candidates('quilting')).toContain('Quilt');
    expect(candidates('shopping')).toContain('Shop');
  });
  test('several words become one hyphenated title, with small words lower case', () => {
    expect(candidates('zine')).toContain('Make-a-Zine');
    expect(candidates('bead making')).toEqual(expect.arrayContaining(['Bead-Making', 'Make-Bead-Making']));
  });
});

describe('wikiHowGuide', () => {
  test('returns the first candidate that exists, titled from its final address', async () => {
    const fetcher = fakeFetch({ Crochet: [200, 'https://www.wikihow.com/Crochet'] });
    expect(await wikiHowGuide('crochet', fetcher as unknown as typeof fetch)).toEqual({
      title: 'How to Crochet',
      url: 'https://www.wikihow.com/Crochet',
    });
  });

  test('follows a redirect to a wikiHow sister site', async () => {
    const fetcher = fakeFetch({ 'Write-Creatively': [200, 'https://www.wikihow.life/Write-Creatively'] });
    expect((await wikiHowGuide('creative writing', fetcher as unknown as typeof fetch))?.url).toBe(
      'https://www.wikihow.life/Write-Creatively',
    );
  });

  test('ignores a redirect that leaves wikiHow', async () => {
    const fetcher = fakeFetch({ Marbling: [200, 'https://example.com/Marbling'] });
    expect(await wikiHowGuide('marbling', fetcher as unknown as typeof fetch)).toBeUndefined();
  });

  test('no guide when every candidate is missing, and that answer is kept', async () => {
    const fetcher = fakeFetch({});
    expect(await wikiHowGuide('blorptastic', fetcher as unknown as typeof fetch)).toBeUndefined();
    const calls = fetcher.mock.calls.length;
    expect(calls).toBeGreaterThan(0);
    expect(await wikiHowGuide('blorptastic', fetcher as unknown as typeof fetch)).toBeUndefined();
    expect(fetcher.mock.calls.length).toBe(calls);
  });

  test('a network failure gives no guide but is not kept, so the next event tries again', async () => {
    const down = fakeFetch({}, candidates('glassblowing'));
    expect(await wikiHowGuide('glassblowing', down as unknown as typeof fetch)).toBeUndefined();
    const up = fakeFetch({ Glassblowing: [200, 'https://www.wikihow.com/Blow-Glass'] });
    expect((await wikiHowGuide('glassblowing', up as unknown as typeof fetch))?.title).toBe('How to Blow Glass');
  });
});

import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { eventCopy, type CopyEvent } from '../src/event-copy.ts';
import type { Guide } from '../src/wikihow.ts';

/*
 * Testing strategy (fetch and the access token are faked; no network, no Google credentials)
 *
 * eventCopy(event, token, noGuide)
 *   partition on configuration:
 *     - project or model missing: template, fetch never called
 *     - project and model set: one call to Vertex AI generateContent
 *     - location: global host vs regional host
 *   partition on the response:
 *     - 200 with valid copy: model copy is returned
 *     - HTTP error (500)
 *     - no access token (credentials missing): the token source throws
 *     - timeout (the request is aborted)
 *     - content that is not JSON
 *     - a field over its length limit
 *     - steps or supplies missing, too few, too many, or an item too long
 *   every failing response falls back to the template
 *   the template itself has steps and supplies
 *   partition on the wikiHow guide:
 *     - none: the model is asked for steps, which are returned
 *     - found: the model is not asked for steps; the guide replaces them, in model and template copy alike
 *     - the lookup fails: treated as no guide
 */

type Copy = { title: string; description: string; inviteBlurb: string; supplies: string[]; steps?: string[]; guide?: Guide };

const realFetch = globalThis.fetch;
const ENV = ['GOOGLE_CLOUD_PROJECT', 'GOOGLE_CLOUD_LOCATION', 'GEMINI_MODEL'] as const;
const savedEnv = Object.fromEntries(ENV.map(k => [k, process.env[k]]));
const token = async () => 'test-token';
const noGuide = async () => undefined;
const drawingGuide: Guide = { title: 'How to Draw', url: 'https://www.wikihow.com/Draw' };
const withGuide = async () => drawingGuide;

// Saturday 28 November 2026, 5–7 pm Boston time.
const event: CopyEvent = {
  tag: 'drawing',
  venue: 'Sample café: Mass Ave Corner',
  area: 'Campus',
  start: Date.UTC(2026, 10, 28, 22),
  end: Date.UTC(2026, 10, 29, 0),
  size: 5,
};

/** The template copy for the event, read with Gemini switched off. */
async function template(): Promise<Copy> {
  const model = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_MODEL;
  try {
    return await eventCopy(event, token, noGuide);
  } finally {
    process.env.GEMINI_MODEL = model;
  }
}

/** A generateContent response whose first candidate's text is `text`. */
function generated(text: string, status = 200) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Replaces fetch with a mock that runs `respond` for each call. */
function mockFetch(respond: (url: string, init: RequestInit) => Promise<Response>) {
  const fake = mock(respond);
  globalThis.fetch = fake as unknown as typeof fetch;
  return fake;
}

const goodCopy: Copy = {
  title: 'Sketch together',
  description: 'Bring a pencil and some paper.',
  inviteBlurb: 'A friendly drawing session.',
  steps: ['Pick a mug or plant on the table.', 'Sketch its outline lightly.', 'Add shading with the side of your pencil.'],
  supplies: ['A pencil', 'A small sketchbook'],
};

beforeEach(() => {
  process.env.GOOGLE_CLOUD_PROJECT = 'test-project';
  process.env.GOOGLE_CLOUD_LOCATION = 'global';
  process.env.GEMINI_MODEL = 'test-model';
  spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  globalThis.fetch = realFetch;
  mock.restore();
  for (const k of ENV) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

describe('configuration', () => {
  // covers: project or model missing
  test('without a project or a model the template is used and nothing is fetched', async () => {
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));
    delete process.env.GEMINI_MODEL;
    expect((await eventCopy(event, token, noGuide)).title).toBe('Make time for drawing');

    process.env.GEMINI_MODEL = 'test-model';
    delete process.env.GOOGLE_CLOUD_PROJECT;
    expect((await eventCopy(event, token, noGuide)).title).toBe('Make time for drawing');

    expect(fake).not.toHaveBeenCalled();
  });

  // covers: the template has steps and supplies
  test('the template includes brief steps and supplies for the interest', async () => {
    const copy = await template();
    expect(copy.steps.length).toBeGreaterThanOrEqual(3);
    expect(copy.supplies).toContain('A few basic materials for drawing');
  });

  // covers: regional location
  test('a regional location uses that region’s host', async () => {
    process.env.GOOGLE_CLOUD_LOCATION = 'us-central1';
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));
    await eventCopy(event, token, noGuide);
    expect(fake.mock.calls[0][0]).toBe(
      'https://us-central1-aiplatform.googleapis.com/v1/projects/test-project/locations/us-central1/publishers/google/models/test-model:generateContent',
    );
  });
});

describe('successful response', () => {
  // covers: project and model set; global host; 200 with valid copy
  test('valid copy is returned; the request is authorized with the token and carries the event only as data', async () => {
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));

    expect(await eventCopy(event, token, noGuide)).toEqual(goodCopy);

    expect(fake).toHaveBeenCalledTimes(1);
    const [url, init] = fake.mock.calls[0];
    expect(url).toBe(
      'https://aiplatform.googleapis.com/v1/projects/test-project/locations/global/publishers/google/models/test-model:generateContent',
    );
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
    expect(init.body as string).toContain('Supplies:');

    const body = JSON.parse(init.body as string);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(JSON.parse(body.contents[0].parts[0].text)).toEqual({
      interest: 'drawing',
      venue: 'Sample café: Mass Ave Corner',
      area: 'Campus',
      day: 'Saturday, November 28',
      start: '5:00 PM',
      end: '7:00 PM',
      groupSize: 5,
    });
  });
});

describe('failures fall back to the template', () => {
  // covers: HTTP error (500)
  test('a 500 response', async () => {
    mockFetch(async () => generated(JSON.stringify(goodCopy), 500));
    expect(await eventCopy(event, token, noGuide)).toEqual(await template());
  });

  // covers: no access token
  test('missing credentials', async () => {
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));
    const noCredentials = async () => {
      throw new Error('Could not load the default credentials.');
    };
    expect(await eventCopy(event, noCredentials, noGuide)).toEqual(await template());
    expect(fake).not.toHaveBeenCalled();
  });

  // covers: timeout
  test('a request that times out', async () => {
    // eventCopy asks for a 15-second timeout; shorten that timer so the test does not wait.
    const timeout = spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')), 10);
      return controller.signal;
    });
    // Like a real fetch, reject once the signal aborts, and otherwise never answer.
    mockFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
        }),
    );

    expect(await eventCopy(event, token, noGuide)).toEqual(await template());
    expect(timeout).toHaveBeenCalledWith(15000);
  });

  // covers: content that is not JSON
  test('content that is not JSON', async () => {
    mockFetch(async () => generated('Here is your copy: Sketch together!'));
    expect(await eventCopy(event, token, noGuide)).toEqual(await template());
  });

  // covers: a field over its length limit (title is limited to 90 characters)
  test('a field over its length limit', async () => {
    mockFetch(async () => generated(JSON.stringify({ ...goodCopy, title: 'x'.repeat(91) })));
    expect(await eventCopy(event, token, noGuide)).toEqual(await template());
  });

  // covers: steps or supplies missing, too few, too many, or an item too long
  test.each([
    ['steps missing', { steps: undefined }],
    ['supplies not a list', { supplies: 'A pencil' }],
    ['too few steps', { steps: ['Draw.', 'Share.'] }],
    ['too many supplies', { supplies: ['a', 'b', 'c', 'd', 'e', 'f'] }],
    ['an empty supply', { supplies: ['A pencil', ' '] }],
    ['a step over 120 characters', { steps: ['Sketch.', 'Shade.', 'x'.repeat(121)] }],
  ])('%s', async (_name, change) => {
    mockFetch(async () => generated(JSON.stringify({ ...goodCopy, ...change })));
    expect(await eventCopy(event, token, noGuide)).toEqual(await template());
  });
});

describe('wikiHow guide', () => {
  // covers: found
  test('with a guide the model is not asked for steps, and the guide replaces them', async () => {
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));
    const copy = await eventCopy(event, token, withGuide);

    expect(copy.guide).toEqual(drawingGuide);
    expect(copy.steps).toBeUndefined();
    expect(copy.supplies).toEqual(goodCopy.supplies);
    const body = JSON.parse(fake.mock.calls[0][1].body as string);
    expect(body.generationConfig.responseSchema.required).not.toContain('steps');
    expect(body.generationConfig.responseSchema.properties.steps).toBeUndefined();
    expect(body.systemInstruction.parts[0].text).toContain('Do not write step-by-step instructions');
  });

  // covers: found; the model's copy is valid without steps
  test('with a guide, copy without steps is valid', async () => {
    const { steps: _, ...noSteps } = goodCopy;
    mockFetch(async () => generated(JSON.stringify(noSteps)));
    expect((await eventCopy(event, token, withGuide)).title).toBe('Sketch together');
  });

  // covers: found; template
  test('the template links the guide instead of its own steps', async () => {
    delete process.env.GEMINI_MODEL;
    const copy = await eventCopy(event, token, withGuide);
    expect(copy.guide).toEqual(drawingGuide);
    expect(copy.steps).toBeUndefined();
    expect(copy.supplies.length).toBeGreaterThan(0);
  });

  // covers: none; the lookup fails
  test('when the lookup fails the model writes steps', async () => {
    const fake = mockFetch(async () => generated(JSON.stringify(goodCopy)));
    const copy = await eventCopy(event, token, async () => {
      throw new Error('offline');
    });
    expect(copy.steps).toEqual(goodCopy.steps);
    expect(copy.guide).toBeUndefined();
    const body = JSON.parse(fake.mock.calls[0][1].body as string);
    expect(body.generationConfig.responseSchema.required).toContain('steps');
  });
});

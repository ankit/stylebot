import { runOncePerDocument } from './run-once-per-document';

const globals = globalThis as unknown as Record<string, unknown>;

describe('runOncePerDocument', () => {
  afterEach(() => {
    delete globals['stylebot-started-a'];
    delete globals['stylebot-started-b'];
  });

  it('runs a script once in a document', () => {
    const run = jest.fn();

    runOncePerDocument('a', run);
    runOncePerDocument('a', run);

    expect(run).toBeCalledTimes(1);
  });

  it('runs each script', () => {
    const run = jest.fn();

    runOncePerDocument('a', run);
    runOncePerDocument('b', run);

    expect(run).toBeCalledTimes(2);
  });

  it("isn't stopped by a page global of the same name", () => {
    const run = jest.fn();
    globals['stylebot-started-a'] = document.createElement('div');

    runOncePerDocument('a', run);

    expect(run).toBeCalledTimes(1);
  });
});

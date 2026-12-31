global.chrome = {
  // @ts-expect-error: only getURL is needed here.
  runtime: {
    getURL: (path: string) => `chrome-extension://id/${path}`,
  },
};

describe('resolveGoogleFont', () => {
  let googleWebFontExists: jest.Mock;

  beforeEach(() => {
    fetchMock.resetMocks();
    jest.resetModules();
    googleWebFontExists = jest.fn(async (family: string) => family === 'Zen');
    jest.doMock('@stylebot/css', () => ({ googleWebFontExists }));
  });

  it('returns the canonical spelling of a bundled Google Font', async () => {
    fetchMock.mockResponseOnce(JSON.stringify(['Sriracha', 'Roboto']));

    const { resolveGoogleFont: resolve } = await import('./fonts');

    expect(await resolve('sriracha')).toBe('Sriracha');
    expect(googleWebFontExists).not.toHaveBeenCalled();
  });

  it('checks Google for a family outside the bundled list', async () => {
    fetchMock.mockResponseOnce(JSON.stringify(['Roboto']));

    const { resolveGoogleFont: resolve } = await import('./fonts');

    expect(await resolve('Zen')).toBe('Zen');
    expect(await resolve('Some Local')).toBeNull();
    expect(googleWebFontExists).toHaveBeenCalledWith('Some Local');
  });

  it('falls back to Google lookup when the bundled data is malformed', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ fonts: ['Roboto'] }));

    const { resolveGoogleFont: resolve } = await import('./fonts');

    expect(await resolve('Zen')).toBe('Zen');
    expect(googleWebFontExists).toHaveBeenCalledWith('Zen');
  });

  it('still checks Google when the bundled list cannot be loaded', async () => {
    fetchMock.mockRejectOnce(new Error('offline'));

    const { resolveGoogleFont: resolve } = await import('./fonts');

    expect(await resolve('Zen')).toBe('Zen');
    expect(googleWebFontExists).toHaveBeenCalledWith('Zen');
  });
});

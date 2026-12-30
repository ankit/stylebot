import { setAllStyles } from './utils';

describe('setAllStyles', () => {
  it('resolves true once the background stored the styles', async () => {
    global.chrome = {
      runtime: { sendMessage: jest.fn().mockResolvedValue({ ok: true }) },
    } as unknown as typeof chrome;

    await expect(setAllStyles({})).resolves.toBe(true);
  });

  it.each([
    ['the background failed to store them', { ok: false }],
    ['the service worker answers with nothing', undefined],
  ])('resolves false when %s', async (_name, response) => {
    global.chrome = {
      runtime: { sendMessage: jest.fn().mockResolvedValue(response) },
    } as unknown as typeof chrome;

    await expect(setAllStyles({})).resolves.toBe(false);
  });

  it('resolves false when the message port closes', async () => {
    global.chrome = {
      runtime: {
        sendMessage: jest.fn().mockRejectedValue(new Error('Port closed')),
      },
    } as unknown as typeof chrome;

    await expect(setAllStyles({})).resolves.toBe(false);
  });
});

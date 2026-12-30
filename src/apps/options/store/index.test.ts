jest.mock('../utils', () => ({
  getAllStyles: jest.fn(),
  setAllStyles: jest.fn(),
  setOption: jest.fn(),
  getAllOptions: jest.fn(),
  getCommands: jest.fn(),
  scanVersionHistory: jest.fn(),
  restoreVersion: jest.fn(),
  undoRestore: jest.fn(),
}));

import { getAllStyles, setAllStyles } from '../utils';
import { createStore } from '.';

describe('options store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads the saved styles into the store', async () => {
    const styles = {
      'example.com': {
        css: 'body { color: red; }',
        enabled: true,
        readability: false,
        modifiedTime: '',
      },
    };
    jest.mocked(getAllStyles).mockResolvedValue(styles);

    const store = createStore();
    await store.dispatch('getAllStyles');

    expect(store.state.styles).toEqual(styles);
  });

  it('updates its styles only after an import is stored', async () => {
    const styles = {
      'example.com': {
        css: 'body { color: blue; }',
        enabled: true,
        readability: false,
        modifiedTime: '',
      },
    };
    jest.mocked(setAllStyles).mockResolvedValue(true);

    const store = createStore();
    await expect(store.dispatch('importStyles', styles)).resolves.toBe(true);
    expect(store.state.styles).toEqual(styles);
  });

  it('keeps the current styles when an import cannot be stored', async () => {
    const existing = {
      'old.example': {
        css: '',
        enabled: true,
        readability: false,
        modifiedTime: '',
      },
    };
    const imported = {
      'new.example': {
        css: 'h1 {}',
        enabled: true,
        readability: false,
        modifiedTime: '',
      },
    };
    jest.mocked(setAllStyles).mockResolvedValue(false);

    const store = createStore();
    store.state.styles = existing;
    await expect(store.dispatch('importStyles', imported)).resolves.toBe(false);

    expect(store.state.styles).toEqual(existing);
  });
});

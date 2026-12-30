import MonacoEditorIframe from './MonacoEditorIframe';

jest.mock('./shiki', () => ({
  highlightCss: () => ({ addThemes: jest.fn() }),
}));
// Jest follows the package's exports map, which leaves this path out.
jest.mock('@shikijs/langs/dist/css.mjs', () => ({ default: [] }), {
  virtual: true,
});
jest.mock('./themes', () => ({
  ...jest.requireActual('./themes'),
  loadCodeTheme: async (name: string) => ({
    light: { name: `${name}-light` },
    dark: { name: `${name}-dark` },
  }),
}));

/**
 * A stand-in for Monaco's editor that holds plain text and reports every
 * change synchronously, as Monaco does.
 */
const createFakeEditor = () => {
  let value = '';
  const listeners: Array<() => void> = [];

  const change = (text: string) => {
    value = text;
    listeners.forEach(listener => listener());
  };

  return {
    type: change,
    editor: {
      onDidChangeModelContent: (listener: () => void) =>
        listeners.push(listener),
      getValue: () => value,
      setValue: change,
      executeEdits: (_source: string, edits: Array<{ text: string }>) =>
        change(edits[0].text),
      getModel: () => ({
        getValue: () => value,
        getFullModelRange: () => ({}),
        findNextMatch: (regex: string) => {
          const lines = value.split('\n');
          const match = new RegExp(regex, 'm').exec(value);
          if (!match) {
            return null;
          }

          const endLineNumber = value
            .slice(0, match.index + match[0].length)
            .split('\n').length;

          return {
            range: {
              endLineNumber,
              endColumn: lines[endLineNumber - 1].length + 1,
            },
          };
        },
      }),
      revealRangeInCenter: jest.fn(),
      setSelection: jest.fn(),
      pushUndoStop: jest.fn(),
      focus: jest.fn(),
      layout: jest.fn(),
      updateOptions: jest.fn(),
      deltaDecorations: () => [],
      addAction: jest.fn(),
    },
  };
};

const sendCss = (css: string) =>
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { type: 'stylebotCssUpdate', css, focus: false },
    })
  );

describe('MonacoEditorIframe', () => {
  let fake: ReturnType<typeof createFakeEditor>;
  let posted: Array<{ type: string; css?: string }>;
  let originalMatchMedia: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    fake = createFakeEditor();
    posted = [];
    document.body.innerHTML = '<div id="container"></div>';

    (global as unknown as { chrome: unknown }).chrome = {
      runtime: { getURL: (path: string) => path },
      i18n: { getMessage: (key: string) => key },
    };
    (global as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {
        //
      }
    };
    window.require = Object.assign(
      (_deps: Array<string>, callback: () => void) => callback(),
      { config: jest.fn() }
    );
    window.monaco = {
      editor: {
        create: () => fake.editor,
        defineTheme: jest.fn(),
        setTheme: jest.fn(),
      },
      languages: {
        css: {
          cssDefaults: {
            setDiagnosticsOptions: jest.fn(),
            setModeConfiguration: jest.fn(),
          },
        },
      },
    };
    jest
      .spyOn(MonacoEditorIframe.prototype, 'patchBlobWorkerLoading')
      .mockImplementation(() => undefined);
    jest
      .spyOn(window.parent, 'postMessage')
      .mockImplementation(message => posted.push(message));

    new MonacoEditorIframe();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 1024,
    });
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', originalMatchMedia);
    } else {
      delete (window as Partial<Window>).matchMedia;
    }
  });

  const cssUpdates = () =>
    posted.filter(message => message.type === 'stylebotMonacoIframeCssUpdated');

  it('uses a native text editor on narrow screens with ordinary text editing', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: jest.fn().mockReturnValue({ matches: true }),
    });
    new MonacoEditorIframe();

    const editor = document.querySelector(
      '.stylebot-plain-text-editor'
    ) as HTMLTextAreaElement;
    expect(editor).toBeTruthy();

    sendCss('a { color: red; }');
    expect(editor.value).toBe('a { color: red; }');

    editor.focus();
    editor.setSelectionRange(2, 2);
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      })
    );
    expect(editor.value).toBe('a   { color: red; }');

    editor.value = 'a { color: blue; }';
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    expect(cssUpdates()).toContainEqual({
      type: 'stylebotMonacoIframeCssUpdated',
      css: 'a { color: blue; }',
    });
  });

  it("doesn't report the panel's css back as typing, which a late echo would apply over newer css", () => {
    sendCss('a { color: red; }');
    sendCss('a { color: red; } b { color: blue; }');

    expect(fake.editor.getValue()).toBe('a { color: red; } b { color: blue; }');
    expect(cssUpdates()).toEqual([]);
  });

  it('reports what the user types', () => {
    sendCss('a { color: red; }');
    fake.type('a { color: blue; }');

    expect(cssUpdates()).toEqual([
      { type: 'stylebotMonacoIframeCssUpdated', css: 'a { color: blue; }' },
    ]);
  });

  describe('moving to the active rule', () => {
    const CSS = [
      'h1 {\n  color: red;\n}',
      'li:nth-child(1) > a {\n  \n}',
      '[class*="title_"] a {\n  \n}',
    ].join('\n\n');

    const selectRule = (selector: string) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'stylebotCssUpdate', css: CSS, selector },
        })
      );

    it.each([
      ['h1', 2],
      ['li:nth-child(1) > a', 6],
      ['[class*="title_"] a', 10],
    ])('puts the caret inside %s', (selector, line) => {
      selectRule(selector);

      expect(fake.editor.setSelection).toHaveBeenCalledWith(
        expect.objectContaining({ startLineNumber: line })
      );
    });
  });

  describe('save shortcut', () => {
    const pressSave = () => {
      const event = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true,
        cancelable: true,
      });
      jest.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
      window.dispatchEvent(event);
      return event;
    };

    const saves = () =>
      posted.filter(message => message.type === 'stylebotSavePressed');

    it("leaves the in-page editor's Ctrl+S to the browser", () => {
      const event = pressSave();

      expect(saves()).toEqual([]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('asks the options page to save instead of the browser saving the page', async () => {
      new MonacoEditorIframe('options');
      // Setup finishes once the code theme has loaded.
      await new Promise(resolve => setTimeout(resolve));
      const event = pressSave();

      expect(saves()).toEqual([{ type: 'stylebotSavePressed' }]);
      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('code theme', () => {
    const settle = () => new Promise(resolve => setTimeout(resolve, 10));

    afterEach(() => {
      window.history.replaceState({}, '', '/');
    });

    it('opens in the picked theme and switches when the panel picks another', async () => {
      window.history.replaceState({}, '', '/?theme=dark&codeTheme=solarized');
      const create = jest.spyOn(window.monaco.editor, 'create');

      new MonacoEditorIframe();
      await settle();

      expect(create).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ theme: 'solarized-dark' })
      );

      window.dispatchEvent(
        new MessageEvent('message', {
          data: {
            type: 'stylebotThemeUpdate',
            theme: 'light',
            codeTheme: 'github',
          },
        })
      );
      await settle();

      expect(window.monaco.editor.setTheme).toHaveBeenLastCalledWith(
        'github-light'
      );
    });
  });
});

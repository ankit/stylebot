import * as postcss from 'postcss';
import actions from './actions';

import mockState from './state.fixtures';
import * as stylebotCss from '@stylebot/css';
import * as googleFonts from '@stylebot/google-fonts';
import * as chromeUtils from '../utils/chrome';
import * as page from '@stylebot/page-bridge';

jest.mock('postcss');
jest.mock('@stylebot/css', () => {
  const actual = jest.requireActual('@stylebot/css');

  return {
    ...jest.createMockFromModule<object>('@stylebot/css'),
    isForceImportantCss: actual.isForceImportantCss,
  };
});
jest.mock('@stylebot/google-fonts');
jest.mock('../utils/chrome');
jest.mock('@stylebot/page-bridge');

const mockRoot = {
  some: jest.fn(),
  walkRules: jest.fn(),
  append: jest.fn(),
  toString: jest.fn(),
} as never as postcss.Root;

const mockCommit = jest.fn();
const mockDispatch = jest.fn();

const mockBridge = {
  getSnapshot: jest.fn(),
  applyCss: jest.fn(),
  setPreviewCss: jest.fn(),
  startInspecting: jest.fn(),
  stopInspecting: jest.fn(),
  handleInspectKey: jest.fn(),
  highlight: jest.fn(),
  unhighlight: jest.fn(),
  getPageColors: jest.fn(),
  getComputedStyles: jest.fn(),
  getAppliedDeclarations: jest.fn(),
  getPageDeclarations: jest.fn(),
  getSelectorAlternatives: jest.fn(),
  countMatches: jest.fn(),
  on: jest.fn(),
} as unknown as jest.Mocked<page.PageBridge>;

describe('actions', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(postcss, 'parse').mockReturnValue(mockRoot);
    jest.spyOn(page, 'getPageBridge').mockReturnValue(mockBridge);
  });

  describe('setLayout', () => {
    it('keeps the layout after storage confirms the write', async () => {
      const state = { ...mockState, options: { ...mockState.options } };
      const commit = (type: string, value: unknown) => {
        mockCommit(type, value);
        if (type === 'setOptions') {
          state.options = value as typeof state.options;
        }
      };
      const layout = {
        ...state.options.layout,
        width: 440,
        height: 520,
        top: 48,
      };

      jest.spyOn(chromeUtils, 'setOption').mockResolvedValue({ ok: true });

      await expect(actions.setLayout({ state, commit }, layout)).resolves.toBe(
        true
      );

      expect(chromeUtils.setOption).toHaveBeenCalledWith('layout', layout);
      expect(state.options.layout).toEqual(layout);
    });

    it('restores the layout when storage rejects a write', async () => {
      const state = { ...mockState, options: { ...mockState.options } };
      const previousLayout = state.options.layout;
      const commit = (type: string, value: unknown) => {
        mockCommit(type, value);
        if (type === 'setOptions') {
          state.options = value as typeof state.options;
        }
      };
      const layout = {
        ...previousLayout,
        width: 440,
        height: 520,
        top: 48,
      };

      jest.spyOn(chromeUtils, 'setOption').mockResolvedValue({ ok: false });

      await expect(actions.setLayout({ state, commit }, layout)).resolves.toBe(
        false
      );

      expect(state.options.layout).toBe(previousLayout);
    });
  });

  describe('applyCss', () => {
    it('does not commit invalid css', () => {
      jest.spyOn(postcss, 'parse').mockImplementation(() => {
        throw new Error();
      });

      actions.applyCss(
        { commit: mockCommit, state: mockState },
        { css: 'invalid' }
      );

      expect(mockCommit).toBeCalledTimes(0);
      expect(mockBridge.applyCss).toBeCalledTimes(0);
      expect(chromeUtils.setStyle).toBeCalledTimes(0);
    });

    it('applies to the page, persists the cleaned css and commits it', () => {
      const css = 'a { color: red; }';
      jest.spyOn(stylebotCss, 'removeEmptyRules').mockReturnValue('clean');

      actions.applyCss({ commit: mockCommit, state: mockState }, { css });

      expect(mockBridge.applyCss).toBeCalledWith({
        url: mockState.url,
        css,
        enabled: mockState.enabled,
        forceImportant: true,
      });
      expect(chromeUtils.setStyle).toBeCalledWith(
        mockState.url,
        'clean',
        'default'
      );
      expect(mockCommit).toHaveBeenNthCalledWith(1, 'setUndoStack', {
        past: [{ css: mockState.css, source: 'edit', at: expect.any(Number) }],
        future: [],
      });
      expect(mockCommit).toHaveBeenNthCalledWith(2, 'setCss', css);
      expect(mockCommit).toHaveBeenNthCalledWith(3, 'setSelectors', mockRoot);
    });

    it('records the css it replaces under the given source', () => {
      const state = { ...mockState, css: 'before' };

      actions.applyCss(
        { commit: mockCommit, state },
        { css: 'after', source: 'code' }
      );

      expect(mockCommit).toBeCalledWith('setUndoStack', {
        past: [{ css: 'before', source: 'code', at: expect.any(Number) }],
        future: [],
      });
    });

    it('extends the latest step when the same source changes the css again right away', () => {
      const undoStack = {
        past: [{ css: 'first', source: 'code', at: Date.now() }],
        future: [],
      };
      const state = { ...mockState, css: 'before', undoStack };

      actions.applyCss(
        { commit: mockCommit, state },
        { css: 'after', source: 'code' }
      );

      expect(mockCommit).toBeCalledWith('setUndoStack', {
        past: [{ css: 'first', source: 'code', at: expect.any(Number) }],
        future: [],
      });
    });

    it('leaves the undo stack alone for a change that is not recorded', () => {
      const state = { ...mockState, css: 'before' };

      actions.applyCss(
        { commit: mockCommit, state },
        { css: 'after', record: false }
      );

      expect(mockCommit).not.toBeCalledWith('setUndoStack', expect.anything());
      expect(mockCommit).toBeCalledWith('setCss', 'after');
    });

    it('leaves the undo stack alone when the css does not change', () => {
      const state = { ...mockState, css: 'same' };

      actions.applyCss({ commit: mockCommit, state }, { css: 'same' });

      expect(mockCommit).not.toBeCalledWith('setUndoStack', expect.anything());
    });
  });

  describe('undo', () => {
    it('re-applies the previous css without recording it, keeping the current one for redo', () => {
      const state = {
        ...mockState,
        css: 'current',
        undoStack: {
          past: [{ css: 'older', source: 'edit', at: 1 }],
          future: [],
        },
      };

      actions.undo({ state, commit: mockCommit, dispatch: mockDispatch });

      expect(mockCommit).toBeCalledWith('setUndoStack', {
        past: [],
        future: [{ css: 'current', source: 'edit', at: 0 }],
      });
      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: 'older',
        record: false,
      });
    });

    it('does nothing with an empty stack', () => {
      actions.undo({
        state: mockState,
        commit: mockCommit,
        dispatch: mockDispatch,
      });

      expect(mockCommit).not.toBeCalled();
      expect(mockDispatch).not.toBeCalled();
    });
  });

  describe('redo', () => {
    it('re-applies the undone css without recording it, keeping the current one for undo', () => {
      const state = {
        ...mockState,
        css: 'current',
        undoStack: {
          past: [],
          future: [{ css: 'newer', source: 'edit', at: 0 }],
        },
      };

      actions.redo({ state, commit: mockCommit, dispatch: mockDispatch });

      expect(mockCommit).toBeCalledWith('setUndoStack', {
        past: [{ css: 'current', source: 'edit', at: 0 }],
        future: [],
      });
      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: 'newer',
        record: false,
      });
    });

    it('does nothing with nothing undone', () => {
      actions.redo({
        state: mockState,
        commit: mockCommit,
        dispatch: mockDispatch,
      });

      expect(mockCommit).not.toBeCalled();
      expect(mockDispatch).not.toBeCalled();
    });

    it('does not save an empty style when none was loaded, since that would delete it', () => {
      actions.applyCss({ commit: mockCommit, state: mockState }, { css: '' });

      expect(chromeUtils.setStyle).toBeCalledTimes(0);
      expect(mockBridge.applyCss).toBeCalledTimes(0);
      expect(mockCommit).toBeCalledTimes(0);
    });

    it('still clears a style the editor was showing', () => {
      const state = { ...mockState, css: 'a { color: red; }' };
      jest.spyOn(stylebotCss, 'removeEmptyRules').mockReturnValue('');

      actions.applyCss({ commit: mockCommit, state }, { css: '' });

      expect(chromeUtils.setStyle).toBeCalledWith(state.url, '', 'default');
    });

    it('applies a style whose css turns Use !important off as written', () => {
      const css =
        '/* ==Stylebot==\n@force-important false\n==/Stylebot== */\na {}';

      actions.applyCss({ commit: mockCommit, state: mockState }, { css });

      expect(mockCommit).toBeCalledWith('setForceImportant', false);
      expect(mockBridge.applyCss).toBeCalledWith(
        expect.objectContaining({ forceImportant: false })
      );
    });
  });

  describe('applyFilter', () => {
    const state = {
      ...mockState,
      page: { ...mockState.page, bodyChildSelectors: ['div.a'] },
    };

    beforeEach(() => {
      jest
        .spyOn(stylebotCss, 'getCssAfterApplyingFilterEffectToPage')
        .mockReturnValue('filtered');
    });

    it('reads the page right now when the bridge can', () => {
      const fresh = { ...state.page, bodyChildSelectors: ['div.b'] };
      mockBridge.getSnapshotSync = jest.fn(() => fresh);

      actions.applyFilter(
        { state, commit: mockCommit, dispatch: mockDispatch },
        { effectName: 'grayscale', percent: '50' }
      );

      expect(mockCommit).toBeCalledWith('setPage', fresh);
      expect(stylebotCss.getCssAfterApplyingFilterEffectToPage).toBeCalledWith(
        'grayscale',
        state.css,
        '50',
        ['div.b']
      );
      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: 'filtered',
        source: 'filter:grayscale',
      });
      expect(mockDispatch).not.toBeCalledWith('refreshPage');
      delete mockBridge.getSnapshotSync;
    });

    it('uses the last snapshot and refreshes it otherwise', () => {
      actions.applyFilter(
        { state, commit: mockCommit, dispatch: mockDispatch },
        { effectName: 'grayscale', percent: '50' }
      );

      expect(stylebotCss.getCssAfterApplyingFilterEffectToPage).toBeCalledWith(
        'grayscale',
        state.css,
        '50',
        ['div.a']
      );
      expect(mockDispatch).toBeCalledWith('refreshPage');
      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: 'filtered',
        source: 'filter:grayscale',
      });
    });
  });

  describe('closeStylebot', () => {
    it('hides the in-page panel and forgets its selection', () => {
      actions.closeStylebot({ commit: mockCommit });

      expect(mockCommit).toBeCalledWith('setVisible', false);
      expect(mockCommit).toBeCalledWith('setUndoStack', {
        past: [],
        future: [],
      });
      expect(mockCommit).toBeCalledWith('setActiveSelector', '');
    });
  });

  describe('setDockLocation', () => {
    it('persists the dock choice without closing the in-page editor', () => {
      actions.setDockLocation(
        { state: mockState, dispatch: mockDispatch },
        'left'
      );

      expect(mockDispatch).toBeCalledWith('setLayout', {
        ...mockState.options.layout,
        dockLocation: 'left',
      });
      expect(mockCommit).not.toBeCalled();
    });
  });

  describe('refreshPage', () => {
    it('commits the bridge snapshot', async () => {
      const snapshot = { ...mockState.page };
      mockBridge.getSnapshot.mockResolvedValue(snapshot);

      await actions.refreshPage({ commit: mockCommit });

      expect(mockCommit).toBeCalledWith('setPage', snapshot);
    });

    it('keeps the last snapshot when the page cannot answer', async () => {
      mockBridge.getSnapshot.mockRejectedValue(new Error('Page disconnected'));

      await expect(
        actions.refreshPage({ commit: mockCommit })
      ).resolves.toBeUndefined();
      expect(mockCommit).not.toBeCalled();
    });
  });

  describe('openStylebot', () => {
    it('refreshes the page, re-enables a disabled style and shows the panel', async () => {
      const state = { ...mockState, enabled: false };

      await actions.openStylebot(
        { state, commit: mockCommit, dispatch: mockDispatch },
        { inspect: true }
      );

      expect(mockDispatch).toBeCalledWith('refreshPage');
      expect(chromeUtils.enableStyle).toBeCalledWith(state.url);
      expect(mockCommit).toBeCalledWith('setVisible', true);
      expect(mockCommit).toBeCalledWith('setInspecting', true);
    });

    it('does not start inspecting outside basic mode', async () => {
      const state = {
        ...mockState,
        options: { ...mockState.options, mode: 'code' as const },
      };

      await actions.openStylebot(
        { state, commit: mockCommit, dispatch: mockDispatch },
        { inspect: true }
      );

      expect(mockCommit).not.toBeCalledWith('setInspecting', true);
    });
  });

  describe('applyDeclaration', () => {
    it('no-op if no selector is active', () => {
      actions.applyDeclaration(
        { state: mockState, dispatch: mockDispatch },
        {
          property: 'color',
          value: 'red',
        }
      );

      expect(stylebotCss.addDeclaration).toBeCalledTimes(0);
      expect(mockDispatch).toBeCalledTimes(0);
    });

    it('invokes addDeclaration correctly', () => {
      const state = { ...mockState, activeSelector: 'a' };

      jest
        .spyOn(stylebotCss, 'addDeclaration')
        .mockReturnValue('outputOfAddDeclaration');

      actions.applyDeclaration(
        {
          state,
          dispatch: mockDispatch,
        },
        {
          property: 'color',
          value: 'red',
        }
      );

      expect(stylebotCss.addDeclaration).toBeCalledWith(
        'color',
        'red',
        'a',
        ''
      );

      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: 'outputOfAddDeclaration',
        source: 'declaration:a:color',
      });
    });
  });

  describe('escape', () => {
    it('closes the help dialog instead of Stylebot when it is open', () => {
      const state = { ...mockState, help: true };

      actions.escape({ state, commit: mockCommit, dispatch: mockDispatch });

      expect(mockCommit).toBeCalledWith('setHelp', false);
      expect(mockDispatch).not.toBeCalled();
    });

    it('closes Stylebot when the help dialog is not open', () => {
      const state = { ...mockState, help: false };

      actions.escape({ state, commit: mockCommit, dispatch: mockDispatch });

      expect(mockDispatch).toBeCalledWith('closeStylebot');
      expect(mockCommit).not.toBeCalled();
    });
  });

  describe('applyFontFamily', () => {
    const state = { ...mockState, activeSelector: 'a', css: 'a { }' };

    beforeEach(() => {
      jest
        .spyOn(googleFonts, 'resolveGoogleFont')
        .mockImplementation(async (family: string) =>
          family.toLowerCase() === 'inter' ? 'Inter' : null
        );
      jest
        .spyOn(stylebotCss, 'getPrimaryFontFamily')
        .mockImplementation((value: string) => value.split(',')[0].trim());
      jest
        .spyOn(stylebotCss, 'cleanGoogleWebFonts')
        .mockImplementation((css: string) => css);
      jest
        .spyOn(stylebotCss, 'addGoogleWebFontImport')
        .mockImplementation(
          (family: string, css: string) => `@import ${family};\n${css}`
        );
    });

    it('applies the declaration and imports a Google font', async () => {
      await actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: 'Inter, sans-serif' }
      );

      expect(mockDispatch).toHaveBeenNthCalledWith(1, 'applyDeclaration', {
        property: 'font-family',
        value: 'Inter, sans-serif',
      });
      expect(mockDispatch).toHaveBeenNthCalledWith(2, 'applyCss', {
        css: '@import Inter;\na { }',
        record: false,
      });
    });

    it('imports a font under its Google Fonts spelling', async () => {
      await actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: 'inter' }
      );

      expect(googleFonts.resolveGoogleFont).toBeCalledWith('inter');
      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: '@import Inter;\na { }',
        record: false,
      });
    });

    it('leaves the css alone for a font that does not exist', async () => {
      await actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: 'Some Local' }
      );

      expect(stylebotCss.addGoogleWebFontImport).not.toBeCalled();
      expect(mockDispatch).not.toBeCalledWith('applyCss', expect.anything());
    });

    it('adds the import to the css as it is after the lookup, not before', async () => {
      const live = { ...state };
      jest
        .spyOn(googleFonts, 'resolveGoogleFont')
        .mockImplementation(async family => {
          // Another edit lands while the lookup is in flight.
          live.css = 'a { color: red; }';
          return family;
        });

      await actions.applyFontFamily(
        { state: live, dispatch: mockDispatch },
        { value: 'Some Font' }
      );

      expect(mockDispatch).toBeCalledWith('applyCss', {
        css: '@import Some Font;\na { color: red; }',
        record: false,
      });
    });

    it('lets a newer apply win when lookups resolve out of order', async () => {
      let resolveFirst: (family: string) => void = () => undefined;
      jest.spyOn(googleFonts, 'resolveGoogleFont').mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveFirst = resolve;
          })
      );

      const first = actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: 'Slow Font' }
      );
      await actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: 'Inter' }
      );
      resolveFirst('Slow Font');
      await first;

      expect(stylebotCss.addGoogleWebFontImport).toBeCalledTimes(1);
      expect(stylebotCss.addGoogleWebFontImport).toBeCalledWith(
        'Inter',
        'a { }'
      );
    });

    it('clears the font without importing anything', async () => {
      await actions.applyFontFamily(
        { state, dispatch: mockDispatch },
        { value: '' }
      );
      expect(mockDispatch).toBeCalledWith('applyDeclaration', {
        property: 'font-family',
        value: '',
      });
      expect(googleFonts.resolveGoogleFont).not.toBeCalled();
      expect(stylebotCss.addGoogleWebFontImport).not.toBeCalled();
    });
  });

  describe('previewDeclaration', () => {
    const state = { ...mockState, activeSelector: 'h1' };

    it('no-ops without an active selector', () => {
      actions.previewDeclaration(
        { state: mockState },
        { property: 'color', value: '#ff0000' }
      );

      expect(mockBridge.setPreviewCss).not.toBeCalled();
    });

    it('injects the declaration on the active selector', () => {
      actions.previewDeclaration(
        { state },
        { property: 'background-color', value: '#ff0000' }
      );

      expect(mockBridge.setPreviewCss).toBeCalledWith({
        css: 'h1 { background-color: #ff0000; }',
        forceImportant: true,
      });
    });

    it('removes the preview for an empty value', () => {
      actions.previewDeclaration({ state }, { property: 'color', value: '' });

      expect(mockBridge.setPreviewCss).toBeCalledWith(null);
    });
  });

  describe('refreshComputedStyles', () => {
    it('reads the element under the inspector while picking', async () => {
      await actions.refreshComputedStyles({
        commit: mockCommit,
        getters: { inspectedSelector: 'p.note' },
      });

      expect(mockBridge.getComputedStyles).toBeCalledWith(
        'p.note',
        expect.any(Array)
      );
    });

    it('reads the placeholder properties for the active selector', async () => {
      mockBridge.getComputedStyles.mockResolvedValue({ 'font-size': '16px' });

      await actions.refreshComputedStyles({
        commit: mockCommit,
        getters: { inspectedSelector: 'h1' },
      });

      expect(mockBridge.getComputedStyles).toBeCalledWith(
        'h1',
        expect.arrayContaining(['font-size', 'padding-top'])
      );
      expect(mockCommit).toBeCalledWith('setComputedStyles', {
        'font-size': '16px',
      });
    });

    it('clears them without asking the page when nothing is selected', async () => {
      await actions.refreshComputedStyles({
        commit: mockCommit,
        getters: { inspectedSelector: '' },
      });

      expect(mockBridge.getComputedStyles).not.toBeCalled();
      expect(mockCommit).toBeCalledWith('setComputedStyles', {});
    });

    it('drops a read overtaken by a newer one', async () => {
      let resolveFirst: (styles: Record<string, string>) => void = () =>
        undefined;
      mockBridge.getComputedStyles
        .mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
        .mockResolvedValueOnce({ 'font-size': '20px' });

      const first = actions.refreshComputedStyles({
        commit: mockCommit,
        getters: { inspectedSelector: 'h1' },
      });
      await actions.refreshComputedStyles({
        commit: mockCommit,
        getters: { inspectedSelector: 'h1' },
      });
      resolveFirst({ 'font-size': '16px' });
      await first;

      expect(mockCommit).toBeCalledTimes(1);
      expect(mockCommit).toBeCalledWith('setComputedStyles', {
        'font-size': '20px',
      });
    });
  });
});

import { shallowMount } from '@vue/test-utils';
import { SButton } from '@stylebot/components';

import App from './App.vue';
import ToggleStylebot from './components/ToggleStylebot.vue';
import UnsupportedPage from './components/UnsupportedPage.vue';
import {
  disableStyle,
  enableStyle,
  getCommands,
  getCurrentTab,
  getIsStylebotOpen,
  getOption,
  getRestoredPageSupport,
  getStyles,
  openOptions,
} from './utils';

jest.mock('./utils', () => ({
  disableStyle: jest.fn(),
  enableStyle: jest.fn(),
  getCommands: jest.fn(),
  getCurrentTab: jest.fn(),
  getIsStylebotOpen: jest.fn(),
  getOption: jest.fn(),
  getRestoredPageSupport: jest.fn(),
  getStyles: jest.fn(),
  openOptions: jest.fn(),
}));

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const openPopup = async (
  url: string,
  support: 'supported' | 'unsupported' | 'unreachable' = 'supported',
  styles: Array<Record<string, unknown>> = []
) => {
  (getCurrentTab as jest.Mock).mockImplementation(callback =>
    callback({ id: 1, url } as chrome.tabs.Tab)
  );
  (getRestoredPageSupport as jest.Mock).mockResolvedValue(support);
  (getOption as jest.Mock).mockImplementation((_name, callback) =>
    callback('dark')
  );
  (getCommands as jest.Mock).mockImplementation(callback =>
    callback({ stylebot: 'alt+shift+m', style: 'alt+shift+s' })
  );
  (getIsStylebotOpen as jest.Mock).mockImplementation((_tab, callback) =>
    callback(false)
  );
  (getStyles as jest.Mock).mockImplementation((_tab, callback) =>
    callback({ styles, defaultStyle: styles[0] })
  );

  const wrapper = shallowMount(App);
  await flush();
  return wrapper;
};

describe('popup App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it(
    'shows the unsupported-page explanation when the page cannot be styled',
    async () => {
      const wrapper = await openPopup(
        'https://example.com/report.pdf',
        'unsupported'
      );

      expect(wrapper.findComponent(UnsupportedPage).exists()).toBe(true);
      expect(getStyles).not.toHaveBeenCalled();
    }
  );

  it('loads saved styles for a supported page', async () => {
    const style = {
      url: 'example.com',
      css: 'a { color: red; }',
      enabled: true,
      readability: false,
      modifiedTime: '',
    };
    const wrapper = await openPopup('https://example.com/', 'supported', [
      style,
    ]);

    expect(wrapper.find('.style-row').text()).toContain('example.com');
    expect(getStyles).toHaveBeenCalledTimes(1);
  });

  it('passes the editor shortcut to the main action', async () => {
    const wrapper = await openPopup('https://example.com/');

    expect(wrapper.findComponent(ToggleStylebot).props('shortcut')).toBe(
      'alt+shift+m'
    );
  });

  it('enables or disables a style when its checkbox changes', async () => {
    const style = {
      url: 'example.com',
      css: 'a { color: red; }',
      enabled: true,
      readability: false,
      modifiedTime: '',
    };
    const wrapper = await openPopup('https://example.com/', 'supported', [
      style,
    ]);

    await wrapper.find('input[type="checkbox"]').trigger('change');

    expect(disableStyle).toHaveBeenCalledWith('example.com');
    expect(enableStyle).not.toHaveBeenCalled();
  });

  it('opens Options from the popup header', async () => {
    const wrapper = await openPopup('https://example.com/');

    wrapper.findComponent(SButton).vm.$emit('click');

    expect(openOptions).toHaveBeenCalled();
  });
});

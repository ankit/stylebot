import {
  blobToDataUrl,
  dataUrlToBlob,
  getStyleUrlPattern,
  getStyleSite,
  hashCss,
  isPublicSite,
  isShareableStyleUrl,
  matchesCssHash,
  toGallerySite,
} from './utils';

const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';

describe('data URLs', () => {
  it('round-trip a blob', async () => {
    const blob = dataUrlToBlob(PNG_DATA_URL);

    expect(blob.type).toBe('image/png');
    expect(await blobToDataUrl(blob)).toBe(PNG_DATA_URL);
  });
});

describe('toGallerySite', () => {
  it('keeps a bare hostname without www', () => {
    expect(toGallerySite(' WWW.GitHub.com ')).toBe('github.com');
    expect(toGallerySite('docs.python.org')).toBe('docs.python.org');
  });
});

describe('saved style urls', () => {
  it('reads the site from the first hostname in a key, without www', () => {
    expect(getStyleSite('github.com')).toBe('github.com');
    expect(getStyleSite('www.GitHub.com/ankit')).toBe('github.com');
    expect(getStyleSite('^https://chatgpt\\.com/(?!codex)')).toBe(
      'chatgpt.com'
    );
    expect(getStyleSite('*.wikipedia.org/wiki/*')).toBe('wikipedia.org');
    expect(getStyleSite('*')).toBe('*');
  });

  it('has a pattern for any key but a plain hostname', () => {
    expect(getStyleUrlPattern('github.com')).toBeNull();
    expect(getStyleUrlPattern('docs.python.org')).toBeNull();
    expect(getStyleUrlPattern('github.com/ankit')).toBe('github.com/ankit');
    expect(getStyleUrlPattern('*.github.com')).toBe('*.github.com');
    expect(getStyleUrlPattern('^https://chatgpt\\.com/')).toBe(
      '^https://chatgpt\\.com/'
    );
  });
});

describe('isPublicSite', () => {
  const isPublic = (url: string) => isPublicSite(new URL(url));

  it('takes websites on the web', () => {
    expect(isPublic('https://github.com/ankit')).toBe(true);
    expect(isPublic('http://news.ycombinator.com/')).toBe(true);
  });

  it('leaves out local and internal addresses', () => {
    expect(isPublic('http://localhost/')).toBe(false);
    expect(isPublic('http://intranet/')).toBe(false);
    expect(isPublic('http://10.0.0.8/')).toBe(false);
    expect(isPublic('http://[::1]/')).toBe(false);
    expect(isPublic('https://printer.local/')).toBe(false);
    expect(isPublic('https://jira.acme.corp/')).toBe(false);
    expect(isPublic('https://app.test/')).toBe(false);
    expect(isPublic('https://github.com:8443/')).toBe(false);
    expect(isPublic('file:///Users/me/page.html')).toBe(false);
  });
});

describe('isShareableStyleUrl', () => {
  it('takes saved styles for websites on the web', () => {
    expect(isShareableStyleUrl('github.com')).toBe(true);
    expect(isShareableStyleUrl('github.com/ankit*')).toBe(true);
    expect(isShareableStyleUrl('https://news.ycombinator.com/*')).toBe(true);
    expect(isShareableStyleUrl('^https?://(www\\.)?github\\.com')).toBe(true);
  });

  it('leaves out local addresses, IPs, files and other pages', () => {
    expect(isShareableStyleUrl('localhost')).toBe(false);
    expect(isShareableStyleUrl('localhost:3000')).toBe(false);
    expect(isShareableStyleUrl('http://localhost:8080/*')).toBe(false);
    expect(isShareableStyleUrl('192.168.1.1')).toBe(false);
    expect(isShareableStyleUrl('http://10.0.0.8/admin')).toBe(false);
    expect(isShareableStyleUrl('file:///Users/me/page.html')).toBe(false);
    expect(isShareableStyleUrl('chrome-extension://abc/page.html')).toBe(false);
    expect(isShareableStyleUrl('printer.local')).toBe(false);
    expect(isShareableStyleUrl('*')).toBe(false);
  });
});

describe('hashCss', () => {
  it('changes with the CSS and only with it', () => {
    expect(hashCss('a { color: red; }')).toBe(hashCss('a { color: red; }'));
    expect(hashCss('a { color: red; }')).not.toBe(
      hashCss('a { color: blue; }')
    );
  });

  it('ignores whitespace around the CSS', () => {
    expect(hashCss('\na { color: red; }\n')).toBe(hashCss('a { color: red; }'));
  });
});

describe('matchesCssHash', () => {
  const css = 'a {\n  color: red;\n}\n\nb {\n  color: blue;\n}';
  const crlfCss = css.replace(/\n/g, '\r\n');

  it('matches the same CSS whichever line endings either side has', () => {
    expect(matchesCssHash(css, hashCss(css))).toBe(true);
    expect(matchesCssHash(crlfCss, hashCss(crlfCss))).toBe(true);
    expect(matchesCssHash(css, hashCss(crlfCss))).toBe(true);
    expect(matchesCssHash(crlfCss, hashCss(css))).toBe(true);
  });

  it('matches CSS with mixed line endings', () => {
    const mixed = css.replace('\n', '\r\n');

    expect(matchesCssHash(mixed, hashCss(mixed))).toBe(true);
    expect(matchesCssHash(mixed, hashCss(css))).toBe(true);
    expect(matchesCssHash(mixed, hashCss(crlfCss))).toBe(true);
  });

  it('does not match edited CSS', () => {
    const edited = css.replace('red', 'green');

    expect(matchesCssHash(edited, hashCss(css))).toBe(false);
    expect(matchesCssHash(edited, hashCss(crlfCss))).toBe(false);
  });
});

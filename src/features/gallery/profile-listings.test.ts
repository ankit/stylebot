import type { GalleryListing, StyleMap } from '@stylebot/types';

import {
  getListedProfileNames,
  getListedProfiles,
  getListedStyleIds,
  getClaimableInstall,
  getProfileGalleryListing,
  getPublishedProfile,
  getPublishedStatus,
  getSavedProfiles,
} from './profile-listings';
import { hashCss } from './utils';

const NIGHT = 7;
const MINE = 8;

const listing = (styleId: number, version = 1): GalleryListing => ({
  styleId,
  slug: `style-${styleId}`,
  version,
  cssHash: 'abc',
  published: false,
});

const styles: StyleMap = {
  'github.com': {
    css: 'a { color: navy; }',
    enabled: true,
    readability: false,
    modifiedTime: '',
    activeProfile: 'p1',
    profiles: {
      default: { name: '', css: 'a {}' },
      p1: { name: 'Night', galleryListing: listing(NIGHT) },
      p2: { name: 'Mine', css: 'b {}', galleryListing: listing(MINE) },
      p3: { name: 'Mine 2', css: 'c {}', galleryListing: listing(MINE, 2) },
    },
  },
};

describe('profile listings', () => {
  it('lists the profiles a style is listed as, with their css, latest version first', () => {
    expect(getListedProfiles(styles, NIGHT)).toEqual([
      {
        url: 'github.com',
        profileId: 'p1',
        name: 'Night',
        css: 'a { color: navy; }',
        galleryListing: listing(NIGHT),
      },
    ]);
    expect(
      getListedProfiles(styles, MINE).map(({ profileId }) => profileId)
    ).toEqual(['p3', 'p2']);
    expect(getListedProfiles(styles, 99)).toEqual([]);
  });

  it('lists the styles installed or published here, and their profile names', () => {
    expect(getListedStyleIds(styles)).toEqual(new Set([NIGHT, MINE]));
    expect(getListedProfileNames(styles, [NIGHT, MINE, 99])).toEqual({
      [NIGHT]: 'Night',
      [MINE]: 'Mine 2',
    });
  });

  it('reads one profile’s listing', () => {
    expect(getProfileGalleryListing(styles, 'github.com', 'p2')).toEqual(
      listing(MINE)
    );
    expect(
      getProfileGalleryListing(styles, 'github.com', 'default')
    ).toBeNull();
    expect(getProfileGalleryListing(styles, 'other.com', 'p1')).toBeNull();
  });

  describe('a claimable install', () => {
    const CSS = 'a {}';
    const install = (css: string, version: number, published = false) => ({
      name: 'Mine',
      css,
      galleryListing: {
        ...listing(MINE, version),
        cssHash: hashCss(CSS),
        published,
      },
    });
    const withProfiles = (
      profiles: StyleMap[string]['profiles']
    ): StyleMap => ({
      'github.com': {
        ...styles['github.com'],
        activeProfile: 'default',
        profiles: { default: { name: '' }, ...profiles },
      },
    });
    const claimableId = (profiles: StyleMap[string]['profiles']) =>
      getClaimableInstall(withProfiles(profiles), MINE)?.profileId;

    it('is the edited one, else the latest version', () => {
      expect(
        claimableId({ old: install('b {}', 1), latest: install(CSS, 2) })
      ).toBe('old');
      expect(
        claimableId({ old: install(CSS, 1), latest: install(CSS, 2) })
      ).toBe('latest');
    });

    it('is none when a profile is already published as it, or it isn’t installed', () => {
      expect(
        claimableId({ mine: install(CSS, 1, true), copy: install('b {}', 2) })
      ).toBeUndefined();
      expect(claimableId({})).toBeUndefined();
    });
  });

  describe('published styles', () => {
    const published = (
      styleId: number,
      css: string,
      version = 1
    ): GalleryListing => ({
      ...listing(styleId, version),
      cssHash: hashCss(css),
      published: true,
    });

    const publishedStyles: StyleMap = {
      'github.com': {
        css: '',
        enabled: true,
        readability: false,
        modifiedTime: '',
        activeProfile: 'default',
        profiles: {
          default: { name: '' },
          p1: {
            name: 'Dim',
            css: 'a { color: gray; }',
            galleryListing: published(1, 'a { color: gray; }', 3),
          },
          p2: {
            name: 'Edited',
            css: 'b { color: red; }',
            galleryListing: published(2, 'b { color: blue; }', 2),
          },
          p3: {
            name: 'Twice',
            css: 'c {}',
            galleryListing: published(3, 'c {}'),
          },
          p4: { name: 'Night', css: 'd {}', galleryListing: listing(4) },
        },
      },
      'example.com': {
        css: '',
        enabled: true,
        readability: false,
        modifiedTime: '',
        activeProfile: 'default',
        profiles: {
          default: { name: '' },
          p1: {
            name: 'Twice',
            css: 'c {}',
            galleryListing: published(3, 'c {}'),
          },
        },
      },
    };

    it('finds the one profile a style was published from', () => {
      expect(getPublishedProfile(publishedStyles, 2)).toMatchObject({
        url: 'github.com',
        profileId: 'p2',
        css: 'b { color: red; }',
      });
    });

    it('finds none for a style installed, published from several profiles, or not here', () => {
      expect(getPublishedProfile(publishedStyles, 4)).toBeNull();
      expect(getPublishedProfile(publishedStyles, 3)).toBeNull();
      expect(getPublishedProfile(publishedStyles, 99)).toBeNull();
    });

    it('gives the published version of each requested style, and whether it was edited since', () => {
      expect(getPublishedStatus(publishedStyles, [1, 2, 3, 4, 99])).toEqual({
        1: { version: 3, changed: false },
        2: { version: 2, changed: true },
      });
    });
  });

  it('lists profiles with css saved for public websites, with their gallery style and whether they were edited', () => {
    const saved: StyleMap = {
      'github.com': {
        ...styles['github.com'],
        modifiedTime: '9',
        profiles: {
          ...styles['github.com'].profiles,
          p4: { name: 'Empty', css: '  ' },
          p5: {
            name: 'Kept',
            css: 'd {}',
            galleryListing: { ...listing(MINE, 3), cssHash: hashCss('d {}') },
          },
        },
      },
      localhost: { ...styles['github.com'], profiles: undefined },
      'file:///page.html': { ...styles['github.com'], profiles: undefined },
    };

    const byProfileId = getSavedProfiles(saved).sort((a, b) =>
      a.profileId.localeCompare(b.profileId)
    );

    expect(byProfileId).toEqual([
      {
        url: 'github.com',
        profileId: 'default',
        profileName: '',
        modifiedTime: '9',
        gallery: null,
      },
      {
        url: 'github.com',
        profileId: 'p1',
        profileName: 'Night',
        modifiedTime: '9',
        gallery: {
          styleId: NIGHT,
          version: 1,
          slug: `style-${NIGHT}`,
          published: false,
          edited: true,
        },
      },
      expect.objectContaining({ profileId: 'p2' }),
      expect.objectContaining({ profileId: 'p3' }),
      {
        url: 'github.com',
        profileId: 'p5',
        profileName: 'Kept',
        modifiedTime: '9',
        gallery: {
          styleId: MINE,
          version: 3,
          slug: `style-${MINE}`,
          published: false,
          edited: false,
        },
      },
    ]);
  });
});

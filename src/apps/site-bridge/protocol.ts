/*
 * The messages Stylebot's sites and the bridge exchange over postMessage. A
 * page sends `stylebot:<verb>` with an id and gets `stylebot:<verb>:result`
 * back with the same id; the bridge sends `stylebot:event:<what>` unasked.
 * ping → pong and install → installed predate this and stay for stylebot.dev.
 */

import type {
  GalleryDraft,
  GalleryPublishStatus,
  GallerySavedProfile,
} from '@stylebot/types';

// The protocol's version, which the bridge marks on <html>. The gallery shows
// what needs 2, stylebot:styles, stylebot:update and stylebot:claim, only from
// that version on.
export const BRIDGE_VERSION = '2';

export type PingRequest = { type: 'stylebot:ping' };

export type PongReply = { type: 'stylebot:pong' };

export type InstallRequest = {
  type: 'stylebot:install';
  id: string;
  url: string;
  name: string;
  css: string;
};

export type InstalledReply = {
  type: 'stylebot:installed';
  id: string;
  profileName: string | null;
};

// The style's gallery id doubles as the request's.
export type PreviewRequest = { type: 'stylebot:preview'; id: number };

export type PreviewResult = {
  type: 'stylebot:preview:result';
  id: number;
  ok: boolean;
};

export type StatusRequest = {
  type: 'stylebot:status';
  id: string;
  styleIds: Array<number>;
};

export type StatusResult = {
  type: 'stylebot:status:result';
  id: string;
  // The profile name each requested style is installed as, by its id.
  installed: Record<string, string>;
  // On the gallery, the requested styles published from here, by their ids.
  published: Record<string, GalleryPublishStatus>;
};

// Publishes from the requesting tab the edits to a style, by its id, or a
// profile saved here, by its url and id, with an id of the request's own.
export type PublishRequest =
  | { type: 'stylebot:publish'; id: number }
  | { type: 'stylebot:publish'; id: string; url: string; profileId: string };

export type PublishResult = {
  type: 'stylebot:publish:result';
  id: number | string;
  ok: boolean;
};

// Every profile saved here that could go on the gallery.
export type StylesRequest = { type: 'stylebot:styles'; id: string };

export type StylesResult = {
  type: 'stylebot:styles:result';
  id: string;
  styles: Array<GallerySavedProfile>;
};

// Updates the profiles a style, by its id, was installed as to its latest
// version. Edited ones are refused unless their edits are to be dropped.
export type UpdateRequest = {
  type: 'stylebot:update';
  id: number;
  discardEdits?: boolean;
};

export type UpdateResult = {
  type: 'stylebot:update:result';
  id: number;
  ok: boolean;
  // The version the profiles are at now.
  version?: number;
};

export type DraftRequest = { type: 'stylebot:draft'; id: string };

export type DraftResult = {
  type: 'stylebot:draft:result';
  id: string;
  // Null for a draft that's unknown, expired or already published.
  draft: GalleryDraft | null;
};

// The gallery published a draft, by the id its publish page was opened with.
export type PublishedRequest = {
  type: 'stylebot:published';
  id: string;
  styleId: number;
  version: number;
  slug: string;
};

export type PublishedResult = {
  type: 'stylebot:published:result';
  id: string;
  ok: boolean;
};

// The gallery deleted one of its styles; its id doubles as the request's.
export type DeletedRequest = { type: 'stylebot:deleted'; id: number };

export type DeletedResult = {
  type: 'stylebot:deleted:result';
  id: number;
  ok: boolean;
};

// Claims styles as the signed-in account's own, by their ids, so ones only
// installed here can be published from here again.
export type ClaimRequest = {
  type: 'stylebot:claim';
  id: string;
  styleIds: Array<number>;
};

export type ClaimResult = {
  type: 'stylebot:claim:result';
  id: string;
  ok: boolean;
};

// Each request a page can send, and the reply the bridge answers it with.
export type SiteMessages = {
  'stylebot:ping': { request: PingRequest; reply: PongReply };
  'stylebot:install': { request: InstallRequest; reply: InstalledReply };
  'stylebot:preview': { request: PreviewRequest; reply: PreviewResult };
  'stylebot:status': { request: StatusRequest; reply: StatusResult };
  'stylebot:publish': { request: PublishRequest; reply: PublishResult };
  'stylebot:draft': { request: DraftRequest; reply: DraftResult };
  'stylebot:published': { request: PublishedRequest; reply: PublishedResult };
  'stylebot:deleted': { request: DeletedRequest; reply: DeletedResult };
  'stylebot:claim': { request: ClaimRequest; reply: ClaimResult };
  'stylebot:styles': { request: StylesRequest; reply: StylesResult };
  'stylebot:update': { request: UpdateRequest; reply: UpdateResult };
};

export type SiteRequestType = keyof SiteMessages;
export type SiteRequest = SiteMessages[SiteRequestType]['request'];
export type SiteReply = SiteMessages[SiteRequestType]['reply'];

// A style previewed from the page was installed from its preview's tab.
export type InstalledEvent = {
  type: 'stylebot:event:installed';
  id: number;
  profileName: string;
};

const base = require('./manifest.json');

// Chrome and Edge share this manifest.
module.exports = {
  ...base,

  side_panel: { default_path: 'side-panel-default/index.html' },

  permissions: [
    ...base.permissions,
    'favicon',
    'scripting',
    'declarativeNetRequestWithHostAccess',
  ],

  optional_permissions: ['sidePanel', 'nativeMessaging'],

  host_permissions: [...base.host_permissions, '<all_urls>'],

  web_accessible_resources: [
    ...base.web_accessible_resources,
    {
      resources: [
        'cli-inspector/index.js',
        'cli-mode/index.js',
        'cli-mode/index.css',
      ],
      matches: ['<all_urls>'],
    },
  ],
};

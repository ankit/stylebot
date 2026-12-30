const base = require('./manifest.json');

// Chrome and Edge share this manifest.
module.exports = {
  ...base,


  permissions: [
    ...base.permissions,
    'favicon',
    'scripting',
    'declarativeNetRequestWithHostAccess',
  ],


  host_permissions: [...base.host_permissions, '<all_urls>'],

  web_accessible_resources: [
    ...base.web_accessible_resources,
  ],
};

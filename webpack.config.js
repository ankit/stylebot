const fs = require('fs');
const ejs = require('ejs');
const path = require('path');
const webpack = require('webpack');

const { VueLoaderPlugin } = require('vue-loader');
const CopyPlugin = require('copy-webpack-plugin');

const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const ProgressBarPlugin = require('progress-bar-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

const { buildManifest, supportsCLI } = require('./scripts/lib/build-manifest');
const { parseLocaleConfig } = require('./scripts/lib/parse-locale-config');

/**
 * The English messages, whose placeholder order every locale is numbered by.
 */
const englishMessages = () =>
  parseLocaleConfig(
    fs.readFileSync(
      path.join(__dirname, 'src/assets/_locales/en.config'),
      'utf8'
    )
  ).messages;
const { SRC_DIR, packageDirs } = require('./scripts/lib/src-packages');

// Shiki's packages need esbuild; see scripts/webpack/esbuild-bundle-loader.
const shikiModule = path.join(SRC_DIR, 'apps/monaco-iframe/shiki.ts');

const isPreview = process.env.STYLEBOT_PREVIEW === '1';
const isCLISupported = supportsCLI(process.env.BROWSER);
// Lets app code check for the CLI, and minifying drops it where it's false.
const cliDefinitions = {
  'process.env.STYLEBOT_CLI': JSON.stringify(String(isCLISupported)),
};
// A development build can point the styles gallery at another API, such as a
// local Worker, and at another site, such as the gallery's dev server.
const devOnly = name =>
  JSON.stringify(
    process.env.NODE_ENV === 'production' ? '' : process.env[name] ?? ''
  );
const galleryDefinitions = {
  'process.env.STYLEBOT_GALLERY_API_URL': devOnly('STYLEBOT_GALLERY_API_URL'),
  'process.env.STYLEBOT_GALLERY_SITE_URL': devOnly('STYLEBOT_GALLERY_SITE_URL'),
};

// Drive sign-in can't exchange codes or refresh tokens without it, so a
// release built without it would ship with sign-in broken. CI builds only test.
if (!process.env.STYLEBOT_GOOGLE_CLIENT_SECRET) {
  const message =
    'STYLEBOT_GOOGLE_CLIENT_SECRET is not set; Google Drive sign-in will fail in this build.';

  if (process.env.NODE_ENV === 'production' && !process.env.CI) {
    throw new Error(message);
  }
  console.warn(`Warning: ${message}`);
}

// The build's UTC time as YYYYMMDDHHMM, so each Safari build gets a higher number.
const safariBuildNumber = new Date()
  .toISOString()
  .slice(0, 16)
  .replace(/\D/g, '');

const getOutputPath = () => {
  if (isPreview) {
    return `${__dirname}/preview-dist`;
  }

  return process.env.BROWSER
    ? `${__dirname}/${process.env.BROWSER}-dist`
    : `${__dirname}/dist`;
};

// Webpack 4 never empties the output folder, so files an older build wrote
// would end up in a store zip.
if (process.env.NODE_ENV === 'production') {
  fs.rmSync(getOutputPath(), { recursive: true, force: true });
}

// Writes a marker once every compiler has built successfully, so tools like
// scripts/launch-chrome.mjs never see it before manifest.json exists.
const compilersDone = {};

class WriteBuildMarkerPlugin {
  constructor(compilerKey) {
    this.compilerKey = compilerKey;
  }

  apply(compiler) {
    compilersDone[this.compilerKey] = false;

    compiler.hooks.done.tap('WriteBuildMarkerPlugin', stats => {
      if (stats.hasErrors()) {
        return;
      }

      compilersDone[this.compilerKey] = true;

      if (!Object.values(compilersDone).every(Boolean)) {
        return;
      }

      fs.writeFileSync(
        path.join(getOutputPath(), '.build-complete'),
        String(Date.now())
      );
    });
  }
}

const config = {
  stats: 'errors-only',
  mode: process.env.NODE_ENV,
  context: `${__dirname}/src`,
  // Inline sourcemaps in production bloat every content script (see #890).
  devtool: process.env.NODE_ENV === 'production' ? false : 'inline-source-map',

  optimization: {
    // On in development too (webpack enables it only in production), so a
    // side-effect-only import missing from package.json breaks in dev:chrome.
    sideEffects: true,
    minimize: process.env.NODE_ENV === 'production',
    minimizer: [
      new TerserPlugin({
        parallel: true,
        // The monaco-editor package under min/vs is copied in pre-minified
        // (see CopyPlugin below) and uses syntax newer than this project's
        // pinned Terser can parse, so re-minifying it just breaks the build.
        exclude: /monaco-editor\/iframe\/node_modules\/monaco-editor/,
        terserOptions: {
          ecma: 6,
          output: {
            ascii_only: true,
          },
        },
      }),
    ],
  },

  output: {
    publicPath: '/',
    filename: '[name].js',
    path: getOutputPath(),
  },

  resolve: {
    extensions: ['.ts', '.js', '.vue'],
    alias: Object.fromEntries(
      Object.entries(packageDirs()).map(([name, dir]) => [
        `@stylebot/${name}`,
        path.join(SRC_DIR, dir, 'index'),
      ])
    ),
  },

  module: {
    rules: [
      {
        test: /\.vue$/,
        loader: 'vue-loader',
      },
      {
        resourceQuery: /type=style/,
        sideEffects: true,
      },
      {
        test: shikiModule,
        loader: path.resolve(
          __dirname,
          'scripts/webpack/esbuild-bundle-loader'
        ),
      },
      {
        test: /\.ts$/,
        loader: 'ts-loader',
        exclude: [/node_modules/, shikiModule],
        options: {
          transpileOnly: true,
          appendTsSuffixTo: [/\.vue$/],
        },
      },
      {
        test: /\.((c|sa|sc)ss)$/i,
        use: [
          MiniCssExtractPlugin.loader,
          {
            loader: 'css-loader',
            options: { importLoaders: 2 },
          },
          {
            loader: 'postcss-loader',
            options: {
              plugins: () => [
                require('cssnano')({
                  preset: 'default',
                }),
                require('postcss-rem-to-pixel')({
                  propList: ['*'],
                  // The iPhone menu's rems follow the system's text size.
                  selectorBlackList: ['.popup--iphone'],
                }),
              ],
            },
          },
          {
            loader: 'sass-loader',
            options: {
              prependData: `@import "mixins";`,
              sassOptions: {
                includePaths: [path.resolve(__dirname, 'src/ui/scss')],
              },
            },
          },
        ],
      },
    ],
  },

  plugins: [
    new ProgressBarPlugin(),
    new WriteBuildMarkerPlugin('client'),
    new VueLoaderPlugin(),
    new MiniCssExtractPlugin({
      filename: '[name].css',
    }),
    new CopyPlugin({
      patterns: [
        {
          from: 'assets/icon/*.png',
          to: 'img/[name].[ext]',
        },
        {
          from: 'assets/fonts',
          to: 'fonts',
        },
        {
          from: 'features/google-fonts/fonts.json',
          to: 'google-fonts/fonts.json',
        },
        {
          from: 'apps/options/index.html',
          to: 'options.html',
          transform: transformHtml,
        },
        {
          from: 'apps/popup/index.html',
          to: 'popup/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/options/google-sign-in/index.html',
          to: 'google-sign-in/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/editor/window/index.html',
          to: 'editor-window/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/editor/window/appearance-init.js',
          to: 'editor-window/appearance-init.js',
        },
        {
          from: 'apps/side-panel-default/index.html',
          to: 'side-panel-default/index.html',
        },
        {
          from: 'apps/side-panel-default/index.js',
          to: 'side-panel-default/index.js',
        },
        {
          from: 'apps/monaco-iframe/index.html',
          to: 'monaco-editor/iframe/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/monaco-iframe/options-index.html',
          to: 'monaco-editor/iframe/options-index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/monaco-iframe/theme-init.js',
          to: 'monaco-editor/iframe/theme-init.js',
        },
        {
          from: 'apps/monaco-iframe/editor.css',
          to: 'monaco-editor/iframe/editor.css',
        },
        {
          from: '../node_modules/monaco-editor/min/**/*',
          to: 'monaco-editor/iframe/monaco-editor/',
          // The editor only edits CSS. AMO's linter can't parse the TypeScript
          // worker. Ignore patterns only match as absolute paths here.
          globOptions: {
            ignore: [
              'language/{html,json,typescript}/**',
              'assets/{html,json,ts}.worker-*.js',
            ].map(pattern =>
              path.join(__dirname, 'node_modules/monaco-editor/min/vs', pattern)
            ),
          },
        },
        {
          from: '../node_modules/requirejs/require.js',
          to: 'monaco-editor/iframe/node_modules/requirejs/require.js',
        },
        {
          from: 'assets/_locales/*.config',
          to: '_locales/[name]/messages.json',

          transform: raw => {
            const { messages } = parseLocaleConfig(
              raw.toString(),
              englishMessages()
            );

            return JSON.stringify(messages, null, 2);
          },
        },
        {
          from: 'assets/manifest/manifest.json',
          to: 'manifest.json',

          transform: () =>
            JSON.stringify(
              buildManifest({
                browser: process.env.BROWSER,
                nodeEnv: process.env.NODE_ENV,
                preview: isPreview,
                store: process.env.STYLEBOT_STORE,
              }),
              null,
              2
            ),
        },
        // The Safari Xcode project reads its app and extension version from
        // here. App Store Connect needs a new build number for every upload.
        ...(process.env.BROWSER === 'safari'
          ? [
              {
                from: 'assets/manifest/manifest.json',
                to: 'Version.xcconfig',
                transform: content => {
                  const { version } = JSON.parse(content);
                  return `MARKETING_VERSION = ${version}\nCURRENT_PROJECT_VERSION = ${safariBuildNumber}\n`;
                },
              },
            ]
          : []),
      ],
    }),
  ],
};

if (config.mode === 'production') {
  config.plugins = (config.plugins || []).concat([
    new webpack.DefinePlugin({
      'process.env': {
        NODE_ENV: '"production"',
      },
    }),
  ]);
}

function transformHtml(content) {
  return ejs.render(content.toString(), {
    ...process.env,
  });
}

const backgroundPageConfig = {
  ...config,
  entry: {
    'background/index': './apps/background/index.ts',
  },
  plugins: [
    new WriteBuildMarkerPlugin('background'),
    new webpack.DefinePlugin({
      global: 'this',
      ...cliDefinitions,
      ...galleryDefinitions,
      // Google sign-in's Desktop client secret, kept out of the repo.
      'process.env.STYLEBOT_GOOGLE_CLIENT_SECRET': JSON.stringify(
        process.env.STYLEBOT_GOOGLE_CLIENT_SECRET ?? ''
      ),
    }),
  ],
};

const clientConfig = {
  ...config,
  entry: {
    'popup/index': './apps/popup/index.ts',
    'editor/index': './apps/editor/content-script.ts',
    'editor/app': './apps/editor/app.ts',
    options: './apps/options/index.ts',
    'google-sign-in/index': './apps/options/google-sign-in/index.ts',
    'editor-window/index': './apps/editor/window/index.ts',
    'inject-css/index': './apps/content/content-script.ts',
    'site-bridge/index': './apps/site-bridge/content-script.ts',
    'gallery-preview/index': './apps/gallery-preview/index.ts',
    'monaco-editor/iframe/index': './apps/monaco-iframe/index.ts',
    'monaco-editor/iframe/options-index':
      './apps/monaco-iframe/options-index.ts',
    'readability/reader': './apps/reader/reader.ts',
    // The CLI's page inspector and CLI mode's bar, loaded on demand.
    ...(isCLISupported && {
      'cli-inspector/index': './apps/cli-inspector/index.ts',
      'cli-mode/index': './apps/cli-mode/index.ts',
    }),
  },
  // Webpack's `global` shim falls back to `new Function` in the bundles loaded
  // with import(), which a strict page CSP blocks and reports as an issue.
  node: { global: false },
  plugins: [
    ...config.plugins,
    new webpack.DefinePlugin({
      global: 'globalThis',
      ...cliDefinitions,
      ...galleryDefinitions,
    }),
  ],
};

module.exports = [backgroundPageConfig, clientConfig];

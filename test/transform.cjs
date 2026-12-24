const { transformSync } = require('esbuild');
const babel = require('@babel/core');

module.exports = {
  process(sourceText, sourcePath) {
    const extension = sourcePath.split('.').pop();
    // Hoist mocks while JSX is still syntax, before the automatic runtime
    // introduces imports into mock factories. Compile modules in this pass so
    // the later esbuild pass keeps mocked-module loading after the mock calls.
    const transformed = babel.transformSync(sourceText, {
      filename: sourcePath,
      babelrc: false,
      configFile: false,
      presets: [
        [
          '@babel/preset-typescript',
          {
            allExtensions: true,
            isTSX: extension === 'tsx' || extension === 'jsx',
          },
        ],
      ],
      plugins: [
        'babel-plugin-jest-hoist',
        '@babel/plugin-transform-modules-commonjs',
      ],
      sourceMaps: 'inline',
    });
    const result = transformSync(transformed.code, {
      loader: { ts: 'ts', tsx: 'tsx', js: 'jsx', jsx: 'jsx' }[extension],
      format: 'cjs',
      jsx: 'automatic',
      target: 'es2022',
      sourcefile: sourcePath,
      sourcemap: 'inline',
      define: {
        'import.meta.env': JSON.stringify({
          MODE: 'test',
          DEV: false,
          PROD: false,
          BASE_URL: '/',
          VITE_BASE_URL: '/',
        }),
      },
    });

    return { code: result.code };
  },
};

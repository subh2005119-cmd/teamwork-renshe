import { defineConfig, type Plugin } from 'vite';
import { createDemoMiddleware } from './demo/mock-api';
import baseConfig from './vite.config';

function localDemo(): Plugin {
  return {
    name: 'renshe-local-demo',
    apply: 'serve',
    configResolved(config) {
      if (
        config.server.host !== '127.0.0.1' ||
        config.server.port !== 9225 ||
        !config.server.strictPort ||
        Object.keys(config.server.proxy ?? {}).length > 0
      ) {
        throw new Error(
          '本地体验必须在 127.0.0.1:9225 运行，且不能配置 API 代理。',
        );
      }
    },
    configureServer(server) {
      server.middlewares.use(createDemoMiddleware());
    },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [
          {
            tag: 'script',
            attrs: { type: 'module', src: '/demo/demo-runtime.ts' },
            injectTo: 'body-prepend',
          },
        ];
      },
    },
  };
}

export default defineConfig(async (env) => {
  if (env.command !== 'serve' || env.isPreview) {
    throw new Error('模拟环境仅用于本地体验，请使用 npm run demo。');
  }

  const inherited =
    typeof baseConfig === 'function' ? await baseConfig(env) : await baseConfig;

  return {
    ...inherited,
    base: '/',
    define: {
      ...inherited.define,
      'import.meta.env.VITE_BASE_URL': JSON.stringify('/'),
    },
    plugins: [...(inherited.plugins ?? []), localDemo()],
    cacheDir: './node_modules/.vite-demo-cache',
    server: {
      ...inherited.server,
      host: '127.0.0.1',
      port: 9225,
      strictPort: true,
      proxy: {},
      cors: false,
      open: false,
    },
  };
});

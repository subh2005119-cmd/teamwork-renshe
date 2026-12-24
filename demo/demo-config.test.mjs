import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer, resolveConfig } from 'vite';

test('demo is loopback-only and leaves the normal backend configuration intact', async () => {
  const demo = await resolveConfig(
    { configFile: 'vite.demo.config.ts' },
    'serve',
    'demo',
  );
  assert.equal(demo.server.host, '127.0.0.1');
  assert.equal(demo.server.port, 9225);
  assert.equal(demo.server.strictPort, true);
  assert.deepEqual(demo.server.proxy, {});
  assert.equal(demo.server.cors, false);
  assert.ok(demo.plugins.some((plugin) => plugin.name === 'renshe-local-demo'));

  const normal = await resolveConfig({ configFile: 'vite.config.ts' }, 'build');
  assert.equal(
    normal.server.proxy['^/(api|v1)'].target,
    'http://127.0.0.1:9380/',
  );
  assert.ok(
    !normal.plugins.some((plugin) => plugin.name === 'renshe-local-demo'),
  );
});

test('demo cannot become a production build or preview', async () => {
  await assert.rejects(
    resolveConfig({ configFile: 'vite.demo.config.ts' }, 'build'),
    /模拟环境仅用于本地体验/,
  );
  await assert.rejects(
    resolveConfig(
      { configFile: 'vite.demo.config.ts' },
      'serve',
      'demo',
      'development',
      true,
    ),
    /模拟环境仅用于本地体验/,
  );
});

test('CLI overrides cannot expose demo on another interface', async () => {
  await assert.rejects(
    resolveConfig(
      { configFile: 'vite.demo.config.ts', server: { host: '0.0.0.0' } },
      'serve',
      'demo',
    ),
    /本地体验必须在 127.0.0.1:9225/,
  );
});

test('demo router stays at root when a deployment basename is set', async () => {
  const previous = process.env.VITE_BASE_URL;
  process.env.VITE_BASE_URL = '/deployed-app/';
  try {
    const moduleId = '/demo-router-base-probe.js';
    const server = await createServer({
      configFile: 'vite.demo.config.ts',
      mode: 'demo',
      server: { middlewareMode: true, hmr: false },
      optimizeDeps: { noDiscovery: true, include: [] },
      plugins: [
        {
          name: 'demo-router-base-probe',
          resolveId(id) {
            if (id === moduleId) return '\0demo-router-base-probe';
          },
          load(id) {
            if (id === '\0demo-router-base-probe') {
              // The router consumes the app's basename from this expression.
              return "export default import.meta.env.VITE_BASE_URL || '/';";
            }
          },
        },
      ],
    });
    try {
      assert.equal(server.config.base, '/');
      const transformed = await server.transformRequest(moduleId);
      const compiled = await import(
        `data:text/javascript;base64,${Buffer.from(transformed.code).toString('base64')}`
      );
      assert.equal(compiled.default, '/');
    } finally {
      await server.close();
    }

    const normal = await resolveConfig(
      { configFile: 'vite.config.ts' },
      'build',
    );
    assert.equal(normal.base, '/deployed-app/');
    assert.equal(normal.env.VITE_BASE_URL, '/deployed-app/');
    assert.equal(normal.define?.['import.meta.env.VITE_BASE_URL'], undefined);
  } finally {
    if (previous === undefined) delete process.env.VITE_BASE_URL;
    else process.env.VITE_BASE_URL = previous;
  }
});

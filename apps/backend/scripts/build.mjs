// Build produkcyjny backendu: jeden plik JS na punkt wejścia.
// Pakiety z rejestru npm zostają zewnętrzne (instaluje je `pnpm deploy --prod` w obrazie),
// a pakiety workspace (@app/*) są wkompilowane, bo w obrazie nie ma ich źródeł TypeScript.
import { build } from 'esbuild';

/** @type {import('esbuild').Plugin} */
const externalizeNpmPackages = {
  name: 'externalize-npm-packages',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^[^./]/ }, (args) => {
      if (args.kind === 'entry-point' || args.path.startsWith('@app/')) return undefined;
      return { path: args.path, external: true };
    });
  },
};

await build({
  entryPoints: { server: 'src/server.ts', migrate: 'src/db/migrate.ts' },
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: 'linked',
  legalComments: 'none',
  plugins: [externalizeNpmPackages],
  logLevel: 'info',
});

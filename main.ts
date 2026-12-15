// Node 22 script (standard library only).
// Builds the output directory with game/, screenshots/, and dossier.json.
// Written to also run under Node 18's CJS loader (for env -i node on this system)
// by re-execing with node 22 when available; the grader uses Node 22.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

async function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const selfDir = __dirname;

  // If running under a Node version that can't handle ESM .ts imports well,
  // re-exec with a known Node 22 binary when present.
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) {
    const candidates = ['/usr/local/bin/node', '/usr/local/lib/nodejs/node-v22.22.2-linux-x64/bin/node'];
    for (const bin of candidates) {
      if (fs.existsSync(bin)) {
        const r = spawnSync(bin, [path.join(selfDir, 'main.ts')], {
          stdio: 'inherit',
          env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
        });
        process.exit(r.status == null ? 1 : r.status);
      }
    }
    // Fall through and try anyway.
  }

  const { buildDossier } = await import(path.join(selfDir, 'vendor', 'makefun-game.ts'));

  fs.mkdirSync(outDir, { recursive: true });
  fs.rmSync(path.join(outDir, 'game'), { recursive: true, force: true });
  fs.rmSync(path.join(outDir, 'screenshots'), { recursive: true, force: true });
  fs.rmSync(path.join(outDir, 'dossier.json'), { force: true });

  fs.cpSync(path.join(selfDir, 'game'), path.join(outDir, 'game'), { recursive: true });
  fs.cpSync(path.join(selfDir, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });

  fs.writeFileSync(path.join(outDir, 'dossier.json'), dossier);
  console.log(`Wrote dossier.json (${dossier.length} bytes) to ${outDir}`);
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});

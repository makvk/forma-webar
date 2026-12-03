import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readGit = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const remote = readGit(['remote', 'get-url', 'origin']);
const repository = remote.match(/github\.com[/:][^/]+\/([^/]+?)(?:\.git)?$/)?.[1];
if (!repository) throw new Error('origin должен указывать на GitHub-репозиторий проекта.');
const base = process.env.VITE_BASE_PATH || `/${repository}/`;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// Build and validate before touching the publication branch.
execFileSync(npm, ['run', 'build'], { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_BASE_PATH: base } });
execFileSync(npm, ['test'], { cwd: root, stdio: 'inherit' });
const source = readGit(['rev-parse', 'HEAD']);
const temporary = mkdtempSync(join(tmpdir(), 'forma-pages-'));

// Use the existing GitHub CLI login only for these Git calls. No token is
// printed or written to files, and global Git configuration stays untouched.
const auth = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
const git = (args, capture = false) => execFileSync('git', [...auth, ...args], {
  cwd: temporary, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
});

try {
  git(['init', '--initial-branch=gh-pages']);
  git(['remote', 'add', 'origin', remote]);
  const existing = git(['ls-remote', '--heads', 'origin', 'refs/heads/gh-pages'], true).trim();
  if (existing) {
    git(['fetch', '--depth=1', 'origin', 'gh-pages']);
    git(['checkout', '-B', 'gh-pages', 'FETCH_HEAD']);
  }
  for (const entry of readdirSync(temporary)) {
    if (entry !== '.git') rmSync(join(temporary, entry), { recursive: true, force: true });
  }
  for (const entry of readdirSync(join(root, 'dist'))) {
    cpSync(join(root, 'dist', entry), join(temporary, entry), { recursive: true });
  }
  writeFileSync(join(temporary, '.nojekyll'), '');
  git(['add', '--all']);
  const difference = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: temporary });
  if (difference.status === 0) {
    console.log('Ветка gh-pages уже содержит актуальную сборку.');
  } else {
    if (difference.status !== 1) throw new Error('Не удалось проверить сборку перед публикацией.');
    const identity = spawnSync('git', ['var', 'GIT_AUTHOR_IDENT'], { cwd: temporary, stdio: 'ignore' });
    if (identity.status !== 0) {
      git(['config', 'user.name', 'FORMA Pages']);
      git(['config', 'user.email', 'forma-pages@users.noreply.github.com']);
    }
    git(['commit', '-m', `Deploy FORMA from ${source.slice(0, 7)}`]);
    // Never force-push: concurrent changes remain protected by Git.
    git(['push', 'origin', 'HEAD:refs/heads/gh-pages']);
    console.log(`Готовая сборка отправлена в gh-pages (источники: ${source.slice(0, 7)}).`);
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

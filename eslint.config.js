import canon from '@tanaab/canon/lint/eslint';
import { globalIgnores } from 'eslint/config';

export default [
  ...canon,
  globalIgnores([
    '**/{.temp,.tmp,.scratch,.private,.worktrees,temp,cache,_site}/**',
    '**/.agent-system/{repositories,worktrees}/**',
  ]),
];

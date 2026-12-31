#!/usr/bin/env bun
import { appendFileSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const { FIXTURE_OUTPUT: output, FIXTURE_MODE: mode, FIXTURE_LOG: log } = process.env;
const suffix = '2026-11-13T04-00-00-000Z-12345678-1234-4234-8234-123456789abc.tar.gz';
appendFileSync(log, `${JSON.stringify(args)}\n`);
const reply = (value) => process.stdout.write(`${JSON.stringify(value)}\n`);
const managedName = (day) => `emori-nightly-${suffix.replace('11-13', `11-${day}`)}`;
const file = (id, day, fields = {}) => ({
  id,
  name: managedName(day),
  mimeType: 'application/gzip',
  parents: [args[args.indexOf('--parent') + 1]],
  ownedByMe: true,
  ...fields,
});
if (args[0] === 'agent-system') {
  mkdirSync(output, { recursive: true });
  const archive = join(output, `emori-${suffix}`);
  writeFileSync(archive, 'exact completed bytes');
  if (mode === 'create-failure') process.exit(1);
  reply({ status: 'created', agentId: 'emori', archive, settings: { output } });
} else if (args[1] === 'get' && args[2] !== '--fields') {
  reply({
    file: {
      id: args[2],
      mimeType: 'application/vnd.google-apps.folder',
      capabilities: { canAddChildren: true },
      permissions: [{ type: mode === 'public' ? 'anyone' : 'user' }],
    },
  });
} else if (args[1] === 'upload') {
  if (readFileSync(args[2], 'utf8') !== 'exact completed bytes') process.exit(2);
  if (mode === 'upload-failure') process.exit(1);
  if (mode === 'cleanup-failure') {
    unlinkSync(args[2]);
    mkdirSync(args[2]);
  }
  reply(mode === 'upload-unconfirmed' ? { file: {} } : { file: { id: 'new-upload' } });
} else if (args[1] === 'ls') {
  if (!args.includes('--all-drives=false')) process.exit(2);
  const token = args[args.indexOf('--page') + 1];
  const recent = [file('new-upload', '13'), file('newest', '15')];
  if (mode === 'below-cap') {
    reply({ files: recent, nextPageToken: '' });
  } else if (token === 'page-2') {
    if (mode === 'page-failure') process.exit(1);
    reply({
      files: [
        file('second', '09'),
        file('third', '08'),
        file('fourth', '07'),
        file('oldest', '03'),
      ],
      nextPageToken: mode === 'repeated-page' ? 'page-2' : '',
      incompleteSearch: mode === 'incomplete-listing',
    });
  } else {
    reply({
      files: [
        ...recent.filter(({ id }) => mode !== 'upload-not-listed' || id !== 'new-upload'),
        file('old', '04'),
        file('legacy', '01', { name: `emori-${suffix}` }),
        file('manual', '01', { name: 'manual.tar.gz' }),
        file('other-owner', '01', { ownedByMe: false }),
        file('other-folder', '01', { parents: ['different-folder'] }),
        file('other-type', '01', { mimeType: 'text/plain' }),
        file('already-trashed', '01', { trashed: true }),
      ],
      nextPageToken: 'page-2',
    });
  }
} else if (args[1] === 'get') {
  const id = args.at(-1);
  const folder = JSON.parse(readFileSync(log, 'utf8').split('\n')[0])[2];
  reply({
    file: file(id, id === 'old' ? '04' : '03', {
      parents: [folder],
      ownedByMe: mode !== 'ownership-changed',
    }),
  });
} else if (args[1] === 'delete') {
  if (!args.includes('--force') || args.includes('--permanent')) process.exit(2);
  if (mode === 'trash-failure') process.exit(1);
} else process.exit(3);

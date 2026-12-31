import canon from '@tanaab/canon/lint/prettier';

export default {
  ...canon,
  overrides: [
    ...(canon.overrides ?? []),
    { files: '.agent-system/agent.yaml', options: { singleQuote: false } },
  ],
};

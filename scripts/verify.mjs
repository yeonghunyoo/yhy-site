import { execFileSync } from 'node:child_process';

const commands = [
  ['pnpm', ['test']],
  ['pnpm', ['build']],
  ['pnpm', ['check']],
];

for (const [command, args] of commands) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  execFileSync(command, args, { stdio: 'inherit' });
}

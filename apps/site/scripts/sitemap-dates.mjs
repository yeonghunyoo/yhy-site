import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

// workerd에서 Git을 실행할 수 없으므로 Astro 설정을 읽을 때 날짜만 계산한다.
export function sitemapDates() {
  const cwd = new URL('../', import.meta.url);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const dates = {};
  const pages = ':(literal)src/pages/[locale]';
  const projects = 'src/content/projects';
  function add(path, ...files) {
    const date = git('log', '-1', '--format=%cs', '--', ...files);
    if (date) dates[path] = date;
  }
  try {
    if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('shallow clone');
    for (const locale of ['ko', 'en']) {
      const dict = 'src/i18n/' + locale + '.json';
      const suffix = '.' + locale + '.md';
      const root = '/' + locale + '/';
      add(root, pages + '/index.astro', dict, 'src/data', projects + '/*' + suffix);
      add(root + 'privacy/', pages + '/privacy.astro');
      for (const file of readdirSync(new URL(projects, cwd))) {
        if (!file.endsWith(suffix)) continue;
        const slug = file.slice(0, -suffix.length);
        add(root + 'projects/' + slug + '/', projects + '/' + file, projects + '/' + slug,
          pages + '/projects/[slug].astro');
      }
    }
    return dates;
  } catch {
    console.warn('[sitemap] 전체 Git 이력을 읽을 수 없어 lastmod를 생략합니다.');
    return {};
  }
}

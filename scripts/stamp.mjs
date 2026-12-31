// 배포할 때 코드 파일 주소에 판 번호를 붙인다. 브라우저에 남은 옛 파일과 새 파일이 섞이지 않는다. 공유 그림도 메신저가 옛것을 쓰지 않게 붙인다.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
export const stamp = (text, v) => text.replace(/(from '\.\/[\w-]+\.js)'/g, `$1?v=${v}'`).replace(/((?:src|href)="[\w-]+\.(?:js|css))"/g, `$1?v=${v}"`).replace(/(og\.png)"/g, `$1?v=${v}"`);
if (process.argv[1]?.endsWith('stamp.mjs')) { const [, , dir, v] = process.argv; if (!dir || !/^\w+$/.test(v || '')) throw new Error('node scripts/stamp.mjs 폴더 판번호'); for (const f of readdirSync(dir)) if (/\.(js|html)$/.test(f)) writeFileSync(`${dir}/${f}`, stamp(readFileSync(`${dir}/${f}`, 'utf8'), v)); }

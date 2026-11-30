import fs from 'node:fs';
const files=['src/server.ts','src/rules.ts','src/saved-games.ts','src/repository.ts','public/app.js'];
for(const file of files){const s=fs.readFileSync(file,'utf8');if(/\b(console\.log)\b/.test(s)&&file!=='src/server.ts')throw Error(`${file}: stray console.log`);if(s.includes('\t'))throw Error(`${file}: tabs are not allowed`)}
console.log(`Lint passed (${files.length} files).`);

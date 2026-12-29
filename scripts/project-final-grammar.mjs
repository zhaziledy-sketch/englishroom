import fs from 'node:fs';
const questions=JSON.parse(fs.readFileSync('lib/final-grammar-content.json','utf8'));
fs.writeFileSync('lib/final-grammar-public.json',JSON.stringify(questions.map(({answer,why,...q})=>q),null,2)+'\n');
console.log(`Projected ${questions.length} final questions without grading keys.`);

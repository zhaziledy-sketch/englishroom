import fs from 'node:fs';
const topics=JSON.parse(fs.readFileSync('lib/grammar-content.json','utf8'));
const project=questions=>questions.map(({answer,why,...q})=>q);
const publicTopics=topics.map(t=>({...t,questions:project(t.questions),extraPractice:{...t.extraPractice,questions:project(t.extraPractice.questions)}}));
fs.writeFileSync('lib/grammar-public.json',JSON.stringify(publicTopics,null,2)+'\n');
console.log(`Projected ${publicTopics.length} grammar topics and their extra practice without grading keys.`);

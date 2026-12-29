// Controlled inflections of the focus vocabulary: no substring matching or general stemming.
const forms:Record<string,string[]>={
 'get dressed':['get dressed','gets dressed','got dressed','getting dressed'],
 'have breakfast':['have breakfast','has breakfast','had breakfast','having breakfast'],
 'do homework':['do homework','does homework','did homework','doing homework'],
 relax:['relax','relaxes','relaxed','relaxing'],work:['work','works','worked','working'],
 cook:['cook','cooks','cooked','cooking'],read:['read','reads','reading'],swim:['swim','swims','swam','swum','swimming'],
 like:['like','likes','liked','liking'],love:['love','loves','loved','loving'],
 learn:['learn','learns','learned','learnt','learning'],need:['need','needs','needed','needing'],try:['try','tries','tried','trying'],remember:['remember','remembers','remembered','remembering'],
 book:['book','books','booked','booking'],visit:['visit','visits','visited','visiting'],rent:['rent','rents','rented','renting'],
 apples:['apple','apples'],bananas:['banana','bananas'],carrots:['carrot','carrots'],
 bag:['bag','bags'],charger:['charger','chargers'],diary:['diary','diaries'],dictionary:['dictionary','dictionaries'],wallet:['wallet','wallets'],
 receptionist:['receptionist','receptionists'],chef:['chef','chefs'],nurse:['nurse','nurses'],engineer:['engineer','engineers'],teacher:['teacher','teachers'],waiter:['waiter','waiters'],
 armchair:['armchair','armchairs'],carpet:['carpet','carpets'],cupboard:['cupboard','cupboards'],fridge:['fridge','fridges'],bottle:['bottle','bottles'],packet:['packet','packets'],sandwich:['sandwich','sandwiches'],
 'a single room':['a single room','single room','single rooms'],'a double room':['a double room','double room','double rooms'],
 'the lift':['the lift','lift','lifts'],'changing rooms':['changing room','changing rooms'],
 'shop assistant':['shop assistant','shop assistants']
};
const normal=(s:string)=>s.replace(/[’‘]/g,"'").toLowerCase();
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function focusVocabularyFound(terms:string[],text:string):string[]{
 const lower=normal(text);
 return [...new Set(terms)].filter(term=>{
  const clean=normal(term).replace(/[…?.]/g,'').trim();
  const alternatives=clean.includes('(')?[clean.replace(/\s*\(.*\)/,''),clean.match(/\(([^)]+)\)/)![1]]:[clean];
  return alternatives.flatMap(v=>forms[v]??[v]).some(v=>{
   let pattern=escape(v).replaceAll(' ','\\s+');
   if(v.endsWith('homework'))pattern=pattern.replace('\\s+homework','\\s+(?:(?:my|your|his|her|its|our|their)\\s+)?homework');
   // Exclude letters, apostrophes and hyphens so "work-like" and "book's" do not count as the target verb.
   return new RegExp("(?<![a-z'-])"+pattern+"(?![a-z'-])",'i').test(lower);
  });
 });
}

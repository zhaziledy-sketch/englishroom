export const lessonScenes = [
 {n:1,kind:'greetings',title:'Say hello',caption:'Meet someone new. Start a conversation.',words:['Hello!','Nice to meet you!'],colour:'violet'},
 {n:2,kind:'belongings',title:'Your everyday things',caption:'Look around. What is in your bag?',words:['bag','keys','notebook'],colour:'blue'},
 {n:3,kind:'cafe',title:'A warm welcome',caption:'Check in, then order your favourite drink.',words:['Welcome!','Tea, please.'],colour:'peach'},
 {n:4,kind:'work',title:'A day at work',caption:'Talk about jobs and the working day.',words:['work','start','finish'],colour:'blue'},
 {n:5,kind:'routine',title:'Family, habits and daily life',caption:'Describe your family and compare everyday routines.',words:['morning','afternoon','evening'],colour:'peach'},
 {n:6,kind:'actions',title:'Abilities and life today',caption:'Say what you can do. Compare a habit with an action happening now.',words:['usually','today','now'],colour:'mint'},
 {n:7,kind:'music',title:'Make time for fun',caption:'Share your interests and invite a friend.',words:['music','books','friends'],colour:'violet'},
 {n:8,kind:'directions',title:'Shops and city streets',caption:'Choose clothes, then follow a route through the city.',words:['size','left','right'],colour:'mint'},
 {n:9,kind:'yesterday',title:'Selfies and past events',caption:'Describe people in a photo and tell a story about a past day.',words:['was','were','yesterday'],colour:'peach'},
 {n:10,kind:'room',title:'Look around the room',caption:'Describe where things are and what has changed.',words:['before','now'],colour:'violet'},
 {n:11,kind:'shopping',title:'Ready for a picnic',caption:'Make a list of food and drinks.',words:['fruit','water','bread'],colour:'mint'},
 {n:12,kind:'daytrip',title:'A little adventure',caption:'Plan a day out and choose places to visit.',words:['meet','visit','explore'],colour:'blue'},
 {n:13,kind:'practice',title:'A little English every day',caption:'Listen, repeat and try a short conversation.',words:['listen','repeat','speak'],colour:'violet'},
 {n:14,kind:'experience',title:'Films and experiences',caption:'Interview a friend about films and past experiences.',words:['seen','went','interview'],colour:'blue'},
 {n:15,kind:'journey',title:'Time to go',caption:'Enjoy your meal and get ready for your journey.',words:['order','ask','travel'],colour:'peach'},
] as const;
export function sceneForLesson(n:number){return lessonScenes.find(scene=>scene.n===n);}

const clubMoments=[
 {line:"Hi! I'm Aida. What's your name?",prompt:'Introduce yourself to someone new.'},
 {line:'Is this your bag?',prompt:'Describe one thing in your bag.'},
 {line:'A cup of tea, please.',prompt:'Order your favourite drink politely.'},
 {line:'What time do you start work?',prompt:'Ask a friend about their working day.'},
 {line:'We have breakfast together.',prompt:'Compare your morning routines.'},
 {line:'I can ride a bike. What can you do?',prompt:'Say what you can do.'},
 {line:"Let’s play some music!",prompt:'Invite a friend to a club activity.'},
 {line:'Excuse me. How do I get to the shop?',prompt:'Ask for directions and explain a route.'},
 {line:'We had a great time!',prompt:'Tell a friend about a memorable day.'},
 {line:"Let’s put the chair here.",prompt:'Describe where the furniture should go.'},
 {line:'How many apples do we need?',prompt:'Plan food and quantities for your picnic.'},
 {line:'Where are we going to go?',prompt:'Choose a place and make a plan.'},
 {line:'A little practice every day!',prompt:'Say how you practise English.'},
 {line:'Have you seen this film?',prompt:'Ask about an experience, then ask when.'},
 {line:'Could I have the bill, please?',prompt:'Finish a polite café conversation.'},
] as const;
export function momentForLesson(n:number){return Number.isInteger(n)&&n>=1&&n<=15?clubMoments[n-1]:null;}

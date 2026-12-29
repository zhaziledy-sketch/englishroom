import {textbookForLesson,textbookTitle} from './textbook-alignment';
const entries=[
 {n:1,title:'Meet your learning partner',ru:"Introductions and first conversations",file:'File 1',topics:'1A 1B 1C',pages:'6–11',theme:'mint',icon:'chat'},
 {n:2,title:'Describe it and find it',ru:"Objects, colours and instructions",file:'File 2',topics:'2A 2B 2C',pages:'14–19',theme:'peach',icon:'shapes'},
 {n:3,title:'Arrival challenge',ru:"Checking in and ordering a drink",file:'Practical English',topics:'PE1 PE2',pages:'12–13, 28–29',theme:'blue',icon:'coffee'},
 {n:4,title:'What do you do?',ru:"Jobs, routines and questions",file:'File 3',topics:'3A 3B 3C',pages:'22–27',theme:'lilac',icon:'briefcase'},
 {n:5,title:'People and daily routines',ru:"Daily routines and finding a time to meet",file:'File 4',topics:'4A 4B 4C',pages:'30–35',theme:'yellow',icon:'sun'},
 {n:6,title:'Usually and right now',ru:"What is happening right now?",file:'File 5',topics:'5A 5B 5C',pages:'38–43',theme:'mint',icon:'cloud'},
 {n:7,title:'Stories, dates and things we like',ru:"Interests, music and invitations",file:'File 6',topics:'6A 6B 6C',pages:'46–51',theme:'peach',icon:'music'},
 {n:8,title:'City mission',ru:"Shopping and finding your way",file:'Practical English',topics:'PE3 PE4',pages:'44–45, 60–61',theme:'blue',icon:'map'},
 {n:9,title:'Tell me about yesterday',ru:"Talking about yesterday",file:'File 7',topics:'7A 7B 7C',pages:'54–59',theme:'yellow',icon:'clock'},
 {n:10,title:'A room with a mystery',ru:"What has changed in the room?",file:'File 8',topics:'8A 8B 8C',pages:'62–67',theme:'lilac',icon:'house'},
 {n:11,title:'Food, quantities and choices',ru:"Food shopping and a shared budget",file:'File 9',topics:'9A 9B 9C',pages:'70–75',theme:'peach',icon:'coffee'},
 {n:12,title:'Plan a city break',ru:"Planning a short trip",file:'File 10',topics:'10A 10B 10C',pages:'78–83',theme:'mint',icon:'map'},
 {n:13,title:'Use your phone to learn',ru:"Using your phone to learn",file:'File 11',topics:'11A 11B 11C',pages:'86–91',theme:'blue',icon:'phone'},
 {n:14,title:'Have you ever…?',ru:"Sharing life experiences",file:'File 12',topics:'12A 12B 12C',pages:'94–99',theme:'lilac',icon:'chat'},
 {n:15,title:'A meal and a journey',ru:"Final mission: a meal and a journey",file:'Practical English',topics:'PE5 PE6',pages:'76–77, 92–93',theme:'yellow',icon:'flag'}
];

export const catalog=entries.map(c=>({...c,title:textbookTitle('course-'+String(c.n).padStart(2,'0')),ru:textbookForLesson('course-'+String(c.n).padStart(2,'0')).map(u=>u.title).join(' · ')}));

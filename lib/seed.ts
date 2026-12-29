import type { Lesson } from './lesson';
export const initialLesson:Lesson={
 id:'starter-01',revision:0,title:'Meet your learning partner',subtitle:"Start with a conversation",reference:"File 1 · 1A–1C · pp. 6–11",goal:"Introduce yourself, find out your partner’s name and city, and write a short profile.",
 reading:'Hello! My name is Aida. I am from Almaty in Kazakhstan. I am a student. My English class is on Tuesday. My partner is Tom. He is from Bristol in the UK. We are in Class 4.',
 readingQuestions:[{prompt:'Which city is Aida from?',accepted:['Almaty','Almaty, Kazakhstan']},{prompt:'On what day is her English class?',accepted:['Tuesday','on Tuesday']},{prompt:'What class are they in?',accepted:['4','four','class 4']}],
 listeningScript:'Teacher: Hello! What is your name? Student: My name is Mira. Teacher: How do you spell Mira? Student: M-I-R-A. Teacher: Where are you from? Student: I am from Astana. Teacher: Welcome to Class 7. Our class is on Friday.',
 listeningQuestions:[{prompt:'What is the student’s name?',accepted:['Mira']},{prompt:'Which city is the student from?',accepted:['Astana']},{prompt:'On what day is the class?',accepted:['Friday','on Friday']}],
 speakingPrompt:"Do not show your card to your partner. Find out their name, city and class number. A asks first, then B. In a group of three, C asks follow-up questions and completes their own card too. Rotate roles so that everyone asks and answers.",
 writingPrompt:"Write 4–5 sentences about yourself and your partner. Use “I am”, “My name is” and “He/She is”. You may use imaginary details. If you need more support, start with three sentences using the prompts.",
 cards:{A:{name:'Dana',city:'Almaty',classNumber:'2'},B:{name:'Omar',city:'Astana',classNumber:'5'},C:{name:'Lina',city:'Bristol',classNumber:'3'}},
 support:["What's your name?","How do you spell it?","Where are you from?","What class are you in?","My name is … I'm from …","He/She is from …"]
};

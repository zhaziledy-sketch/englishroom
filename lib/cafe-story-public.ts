// Public scene data deliberately contains no scoring key or feedback explanations.
export const cafeStory={id:'story-cafe-v2',lessonId:'course-03',title:'At the café',character:'Ella',role:'Your barista',goal:'Order a black coffee to take away, ask the price and ask to pay by credit card.',menu:[{name:'Black coffee',price:'£3.00'},{name:'Tea with milk',price:'£2.00'},{name:'Orange juice',price:'£2.50'}],turns:[
 {title:'Order your drink',line:'Hello! Welcome to Bloom Café. What would you like?',options:['Can I have a tea with milk, please?','Can I have a black coffee, please?','Where is my hotel room?']},
 {title:'Choose where to drink it',line:'A black coffee. Of course! To have here or take away?',options:['To take away, please.','To have here, please.','At three o’clock.']},
 {title:'Ask the price',line:'Anything else?',options:['You’re welcome.','My name is Dana.','No, thanks. How much is that?']},
 {title:'Ask about payment',line:'That’s three pounds, please.',options:['By bus, please.','Can I pay by credit card?','A room for two nights, please.']}
 ]};
export type CafeStory=typeof cafeStory;
export function storyForLesson(id:string){return id===cafeStory.lessonId?cafeStory:undefined;}
// Keep the barista's later replies consistent with the selected drink.
export function cafeLine(turn:number,answers:readonly (number|string)[]){
 const drink=Number(answers[0]);const price=drink===0?'two':'three';
 if(turn===1)return drink===0?'A tea with milk. Of course! To have here or take away?':drink===1?'A black coffee. Of course! To have here or take away?':'This is a café. Would you like your drink here or to take away?';
 if(turn===2)return 'Anything else?';
 if(turn===3)return `That’s ${price} pounds, please.`;
 return cafeStory.turns[turn]?.line??'';
}

// Correct wording in older saved feedback at display time; keep the saved evidence intact.
export function feedbackCopy(text:string){
 const copy:Record<string,string>={
  'I takes am.':'Use **am** with **I**.',
  'Use am with I.':'Use **am** with **I**.',
  "She is contracts to she's.":"Use the short form **she's** for *she is*.",
  "The short form of she is is she's.":"Use the short form **she's** for *she is*.",
  "Use she's for she is.":"Use the short form **she's** for *she is*.",
  'We changes to our before a noun.':'Use **our** before a noun for something that belongs to us.'
 };
 return (copy[text]??text).replaceAll('. Then Next,','. Next,').replaceAll('. Then Finally,','. Finally,').replaceAll('such as japan.','such as Japan.');
}

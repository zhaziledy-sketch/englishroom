import rubrics from './writing-rubrics-v3.json' with {type:'json'};
export type WritingSignal={label:string;pattern:string};
export type WritingRubric={minimumSentences:number;signals:WritingSignal[];target:WritingSignal};
export const writingRubrics:Record<string,WritingRubric>=rubrics;

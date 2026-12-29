export function fullWritingAvailable(){return !!process.env.OPENAI_API_KEY;}
export async function writingApiKey(){return process.env.OPENAI_API_KEY??'';}

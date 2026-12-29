declare namespace Cloudflare {
  interface Env {
    SECRET_OPENAI_API_KEY?: {get():Promise<string>};
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}

/** Minimal slide context used by the creative engine (full SlideScript not required). */
export interface SlideScriptContext {
  index: number;
  body: string;
  title?: string;
  claim?: string;
  role?: string;
}

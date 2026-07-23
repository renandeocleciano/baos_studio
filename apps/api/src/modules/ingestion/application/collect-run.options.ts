export interface CollectRunOptions {
  limit?: number;
  formula1?: {
    startPage?: number;
    endPage?: number;
    pageDelayMs?: number;
    stopOnEmptyPage?: boolean;
  };
}

export const BAOS_QUEUE_NAMES = {
  COLLECT: 'collect',
  KNOWLEDGE: 'knowledge',
  WORKFLOW: 'workflow',
} as const;

export type BaosQueueName = (typeof BAOS_QUEUE_NAMES)[keyof typeof BAOS_QUEUE_NAMES];

export const DELIVERY_CHANNELS = [
  'instagram',
  'linkedin',
  'x',
  'tiktok',
  'youtube_shorts',
  'youtube_community',
  'threads',
] as const;

export type DeliveryChannel = (typeof DELIVERY_CHANNELS)[number];

export interface DeliveryChannelProfile {
  channel: DeliveryChannel;
  defaultAspectRatio: string;
  minSlides: number;
  maxSlides: number;
  renderSupported: boolean;
}

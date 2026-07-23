import type { DeliveryChannel, DeliveryChannelProfile } from '@baos/domain';

export const DELIVERY_CHANNEL_PROFILES: Record<DeliveryChannel, DeliveryChannelProfile> = {
  instagram: {
    channel: 'instagram',
    defaultAspectRatio: '4:5',
    minSlides: 1,
    maxSlides: 10,
    renderSupported: true,
  },
  linkedin: {
    channel: 'linkedin',
    defaultAspectRatio: '1:1',
    minSlides: 1,
    maxSlides: 10,
    renderSupported: false,
  },
  x: {
    channel: 'x',
    defaultAspectRatio: '16:9',
    minSlides: 1,
    maxSlides: 4,
    renderSupported: false,
  },
  tiktok: {
    channel: 'tiktok',
    defaultAspectRatio: '9:16',
    minSlides: 1,
    maxSlides: 1,
    renderSupported: false,
  },
  youtube_shorts: {
    channel: 'youtube_shorts',
    defaultAspectRatio: '9:16',
    minSlides: 1,
    maxSlides: 1,
    renderSupported: false,
  },
  youtube_community: {
    channel: 'youtube_community',
    defaultAspectRatio: '1:1',
    minSlides: 1,
    maxSlides: 1,
    renderSupported: false,
  },
  threads: {
    channel: 'threads',
    defaultAspectRatio: '4:5',
    minSlides: 1,
    maxSlides: 10,
    renderSupported: false,
  },
};

export function getDeliveryChannelProfile(channel: DeliveryChannel): DeliveryChannelProfile {
  return DELIVERY_CHANNEL_PROFILES[channel];
}

export function isRenderSupportedChannel(channel: DeliveryChannel): boolean {
  return DELIVERY_CHANNEL_PROFILES[channel].renderSupported;
}

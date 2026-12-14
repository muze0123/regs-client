import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

export const MESSAGE_TYPES = ['platform_update', 'security_alert', 'data_sync'] as const;
export type MessageCode = typeof MESSAGE_TYPES[number];
export type AnnouncementKind = 'release' | 'notice';

export interface PlatformMessage {
  id: string; type: MessageCode; announcement: boolean; read: boolean; time: string;
  kind?: AnnouncementKind; platform?: string; version?: string; contentKey?: string;
}

// Until a message service is connected, this module uses typed records matching the source module's page behavior.
const INITIAL_RECORDS: PlatformMessage[] = [
  { id: 'MSG-1', type: 'platform_update', announcement: false, read: false, time: '2026-03-29 18:20:00' },
  { id: 'MSG-2', type: 'security_alert', announcement: false, read: false, time: '2026-03-29 16:04:11' },
  { id: 'MSG-3', type: 'data_sync', announcement: false, read: true, time: '2026-03-28 11:30:00' },
  { id: 'ANN-1', type: 'platform_update', announcement: true, kind: 'release', platform: '天枢', version: 'v1.1.3', contentKey: 'tianshu_113', read: false, time: '2026-03-27 09:15:00' },
  { id: 'ANN-2', type: 'platform_update', announcement: true, kind: 'release', platform: 'LIMS', version: 'v2.4.0', contentKey: 'lims_240', read: true, time: '2026-03-26 15:40:20' },
  { id: 'ANN-3', type: 'platform_update', announcement: true, kind: 'release', platform: 'TARA', version: 'v3.1.2', contentKey: 'tara_312', read: false, time: '2026-03-25 11:20:00' },
  { id: 'ANN-4', type: 'platform_update', announcement: true, kind: 'release', platform: 'VSOC', version: 'v2.0.8', contentKey: 'vsoc_208', read: true, time: '2026-03-24 16:08:30' },
  { id: 'ANN-5', type: 'platform_update', announcement: true, kind: 'release', platform: 'CSMS', version: 'v4.1.5', contentKey: 'csms_415', read: true, time: '2026-03-23 10:05:00' },
  { id: 'ANN-6', type: 'data_sync', announcement: true, kind: 'notice', platform: 'OpenData', contentKey: 'notice_maintenance', read: false, time: '2026-03-22 09:00:00' },
  { id: 'ANN-7', type: 'data_sync', announcement: true, kind: 'notice', platform: 'OpenData', contentKey: 'notice_security', read: true, time: '2026-03-20 14:30:00' },
];

export const useMessagesStore = defineStore('platform-messages', () => {
  const records = ref<PlatformMessage[]>(INITIAL_RECORDS.map((item) => ({ ...item })));
  const unread = computed(() => records.value.filter((item) => !item.read).length);
  return { records, unread };
});

import type { t as text } from '../../app/strings';
import type { MessageCode } from './store';

export function messageTypeLabel(t: typeof text, code: MessageCode) { return t(`mc.types.${code}`); }
export function messageTitleLabel(t: typeof text, code: MessageCode) { return t(`mc.titles.${code}`); }
export function messageDetailLabel(t: typeof text, code: MessageCode) { return t(`mc.details.${code}`); }
export function messageBulletinLabel(t: typeof text, code: string) { return t(`mc.bulletins.${code}`); }

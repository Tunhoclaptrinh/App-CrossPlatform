import { formatStudyDate, isOverdue } from './study';
export { isOverdue };
export const formatDate = (timestamp: string, withTime = false) =>
  formatStudyDate(timestamp, 'vi', withTime);
export const daysLeft = (timestamp: string, now = Date.now()) =>
  Math.ceil((Date.parse(timestamp) - now) / 86400000);
export const formatLastUpdated = (timestamp: string) =>
  `${new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(timestamp))}, ${formatStudyDate(timestamp, 'vi')}`;

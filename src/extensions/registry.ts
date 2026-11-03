import type { ExtensionManifest } from './types';

export const BUILTIN_EXTENSIONS: ExtensionManifest[] = [
  {
    id: 'ext-local-receipt-ocr',
    name: 'On-Device Receipt & Entity Parser',
    nameVi: 'Bộ Bóc Tách Hóa Đơn & Thực Thể Cục Bộ',
    description: 'Trích xuất tức thì số tiền, ngày lập, nhà cung cấp và mã số thuế trực tiếp trên máy trong <30ms, không cần internet.',
    category: 'processor',
    runtime: 'local',
    version: '1.2.0',
    icon: 'Receipt',
    enabled: true,
    author: 'EveSense Edge Lab',
    capabilities: ['offline_ocr', 'vnd_parser', 'instant_preview'],
    standaloneSupported: true,
    selfHostSupported: true,
  },
  {
    id: 'ext-shake-sensor',
    name: 'Hardware Accelerometer Gesture Macro',
    nameVi: 'Cảm Biến Lắc Máy & Macro Gia Tốc',
    description: 'Nhận diện chuyển động lắc máy theo trục không gian 3 chiều để kích hoạt kịch bản tự động hóa rảnh tay.',
    category: 'trigger',
    runtime: 'local',
    version: '1.2.0',
    icon: 'Zap',
    enabled: true,
    author: 'EveSense Hardware Core',
    capabilities: ['accelerometer', 'haptic_feedback', 'shake_macro'],
    standaloneSupported: true,
    selfHostSupported: true,
  },
  {
    id: 'ext-e2ee-vault',
    name: 'E2EE Cryptographic Privacy Vault',
    nameVi: 'Hầm Mã Hóa Đầu Cuối Chuẩn E2EE',
    description: 'Đóng gói toàn bộ sự kiện thành Crypto Envelope chuẩn evesense-e2ee-v1 (AES-256 + HMAC-SHA256, Anti-Replay).',
    category: 'processor',
    runtime: 'local',
    version: '1.2.0',
    icon: 'ShieldCheck',
    enabled: true,
    author: 'EveSense Security Guard',
    capabilities: ['aes_256', 'hmac_sha256', 'anti_replay'],
    standaloneSupported: true,
    selfHostSupported: true,
  },
  {
    id: 'ext-gateway-selfhost',
    name: 'Enterprise Gateway Container Forwarder',
    nameVi: 'Bộ Chuyển Tiếp Docker Gateway Tự Host',
    description: 'Kết nối an toàn đến trạm Gateway nội bộ (Docker Compose, NestJS) để tự điều phối không phụ thuộc bên thứ ba.',
    category: 'forwarder',
    runtime: 'hybrid',
    version: '1.2.0',
    icon: 'Server',
    enabled: true,
    author: 'EveSense Self-Host',
    capabilities: ['docker_gateway', 'n8n_bridge', 'lan_direct'],
    standaloneSupported: false,
    selfHostSupported: true,
  },
  {
    id: 'ext-make-cloud',
    name: 'Make.com Automation Connector',
    nameVi: 'Cầu Nối Tự Động Hóa Make.com',
    description: 'Đẩy dữ liệu đa phương tiện lên kịch bản Make.com để đối soát hóa đơn, ghi Google Sheets và gửi email.',
    category: 'forwarder',
    runtime: 'cloud',
    version: '1.2.0',
    icon: 'Workflow',
    enabled: true,
    author: 'EveSense Cloud Bridge',
    capabilities: ['make_webhook', 'google_sheets_sync', 'ping_filter'],
    standaloneSupported: false,
    selfHostSupported: false,
  },
  {
    id: 'ext-gemini-vision',
    name: 'Gemini Vision Multimodal Reasoning',
    nameVi: 'Trí Tuệ Nhân Tạo Thị Giác Gemini Cloud',
    description: 'Phân tích hình ảnh chuyên sâu bằng Google Gemini AI để bóc tách chi tiết VAT 8% và lập báo cáo tài chính.',
    category: 'processor',
    runtime: 'cloud',
    version: '1.2.0',
    icon: 'Sparkles',
    enabled: true,
    author: 'EveSense AI Core',
    capabilities: ['gemini_vision', 'vat_reconciliation', 'deep_ocr'],
    standaloneSupported: false,
    selfHostSupported: false,
  },
];

export function getExtensionsByCategory(category?: string): ExtensionManifest[] {
  if (!category || category === 'all') return BUILTIN_EXTENSIONS;
  return BUILTIN_EXTENSIONS.filter(ext => ext.category === category);
}

export function getStandaloneReadyExtensions(): ExtensionManifest[] {
  return BUILTIN_EXTENSIONS.filter(ext => ext.standaloneSupported);
}

export function getSelfHostReadyExtensions(): ExtensionManifest[] {
  return BUILTIN_EXTENSIONS.filter(ext => ext.selfHostSupported);
}


const prefix = 'study-room-oss:';
export function loadDeviceValue(key) {
  try { return JSON.parse(localStorage.getItem(prefix + key)); }
  catch { return null; }
}

export function saveDeviceValue(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

export const profiles = loadDeviceValue('profiles') ?? {local: '我的練習'};

export function recordUsage(profile, questions, event = crypto.randomUUID()) {
  const key = 'usage:' + profile;
  const visitor = loadDeviceValue(key) ?? crypto.randomUUID();
  if (!saveDeviceValue(key, visitor)) return;
  const body = JSON.stringify({visitor, event, questions});
  const send = () => fetch('/api/stats', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body, keepalive: true
  });
  // 短暫斷線時沿用同一事件編號，避免重送造成重複計算。
  send().catch(() => send().catch(() => {}));
}

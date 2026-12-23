/* eslint-env browser */
(() => {
  const byId = id => document.getElementById(id);
  const message = byId('message');
  const login = byId('login');
  const management = byId('management');
  if (document.body.dataset.mode === 'preview') {
    message.textContent = 'Bản xem trước đã chạy. Cấu hình Gateway HTTPS và email xác minh để bắt đầu quản lý thiết bị.';
    return;
  }
  if (location.protocol !== 'https:') {
    message.textContent = 'Mở trang này qua URL HTTPS của Gateway để nhập khóa quản trị.';
    return;
  }
  const base = location.pathname.replace(/\/dashboard$/, '');
  let token = '';
  let busy = false;
  login.hidden = false;
  const dialog = byId('confirm');
  byId('cancel-action').addEventListener('click', () => dialog.close('cancel'));
  byId('confirm-action').addEventListener('click', () => dialog.close('confirm'));

  function confirmAction(question) {
    byId('confirm-text').textContent = question;
    dialog.returnValue = '';
    return new Promise(resolve => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
      dialog.showModal();
    });
  }

  async function request(path, body) {
    const response = await fetch(base + '/v1/' + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      credentials: 'omit',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401 || response.status === 403) {
      token = '';
      login.hidden = false;
      management.hidden = true;
      throw new Error('Gateway từ chối khóa quản trị.');
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message === 'membershipBlocked'
        ? 'Email này đang bị chặn.' : 'Gateway chưa thực hiện được thao tác. Hãy tải lại danh sách và thử lại.');
    }
    return data;
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    message.textContent = 'Đang kết nối…';
    try {
      await task();
      message.textContent = '';
    } catch (error) {
      message.textContent = error.message;
    } finally {
      busy = false;
    }
  }

  function action(container, title, path, body, confirmation) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    if (confirmation) button.dataset.danger = '';
    button.addEventListener('click', async () => {
      if (!busy && (!confirmation || await confirmAction(confirmation))) run(async () => {
        await request(path, body);
        await reload();
      });
    });
    container.append(button);
  }

  function text(container, value) {
    const row = document.createElement('p');
    row.textContent = value;
    container.append(row);
  }

  async function reload() {
    const response = await request('admin/devices');
    const devices = response.devices.filter(device => !device.memberBlocked);
    const list = byId('devices');
    list.replaceChildren();
    if (!devices.length) text(list, 'Chưa có thiết bị hoặc yêu cầu.');
    for (const device of devices) {
      const row = document.createElement('article');
      const actions = document.createElement('div');
      actions.className = 'actions';
      const titles = { pending: 'Chờ duyệt', approved: 'Đã cấp quyền', denied: 'Đã từ chối', legacy: 'Cần ghép lại' };
      text(row, (device.deviceName || 'EveSense Mobile') + ' · ' + (device.revokedAt ? 'Đã thu hồi' : titles[device.status]));
      if (device.email) text(row, device.email);
      text(row, device.deviceId);
      if (!device.revokedAt && device.status === 'pending') {
        action(actions, 'Chấp nhận', 'admin/devices/decision', { deviceId: device.deviceId, action: 'approve' });
        action(actions, 'Từ chối', 'admin/devices/decision', { deviceId: device.deviceId, action: 'deny' }, 'Từ chối yêu cầu này?');
      }
      if (!device.revokedAt && device.status === 'approved') {
        action(actions, 'Thu hồi thiết bị', 'admin/devices/revoke', { deviceId: device.deviceId }, 'Thu hồi mã thiết bị ' + device.deviceId + '?');
      }
      if (device.email) action(actions, 'Trục xuất thành viên', 'admin/members/remove-devices',
        { email: device.email }, 'Xóa mọi thiết bị đã xác minh bằng ' + device.email + '? Bạn có thể mời lại email này.');
      row.append(actions);
      list.append(row);
    }
  }

  login.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const input = byId('token');
      token = input.value.trim();
      input.value = '';
      await reload();
      login.hidden = true;
      management.hidden = false;
    });
  });
  byId('refresh').addEventListener('click', () => run(reload));
  byId('invite').addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      byId('sharing').hidden = true;
      byId('pairing-qr').hidden = true;
      const image = byId('pairing-qr-image');
      image.removeAttribute('src');
      byId('pairing-url').value = '';
      const { pairingUrl, qrDataUrl } = await request('pair/invite', { email: byId('email').value.trim() });
      byId('pairing-url').value = pairingUrl;
      if (typeof qrDataUrl === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(qrDataUrl)) {
        image.src = qrDataUrl;
        byId('pairing-qr').hidden = false;
      }
      byId('sharing').hidden = false;
    });
  });
  byId('copy').addEventListener('click', () => run(async () => {
    const input = byId('pairing-url');
    input.select();
    await navigator.clipboard.writeText(input.value);
  }));
})();

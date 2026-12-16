// عامل الخلفية: يستلم إشعارات النظام حتى لو التطبيق مسدود
var V = 'fd-v4';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(['./', 'manifest.json', 'icon.png']); }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// ملفات الصفحة نفسها: من النت أولاً، وإذا ماكو نت من النسخة المحفوظة
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(V).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});

// الرسالة توصل مشفرة وفيها: t العنوان، b النص، tag، leave (طلب إجازة)
self.addEventListener('push', function (e) {
  var m = null;
  try { m = e.data && e.data.json(); } catch (x) {}
  if (!m || !m.t) m = { t: '📨 طلب إجازة جديد', b: 'ولي أمر أرسل طلب إجازة، اضغط حتى تراجعه', tag: 'leave', leave: 1 };
  var o = { body: m.b || '', icon: 'icon.png', badge: 'icon.png', tag: m.tag || 'news', renotify: true, lang: 'ar', dir: 'rtl', data: { leave: !!m.leave, go: m.g || '' } };
  // جولة ١٦١: مكالمة واردة = إشعار يبقى ظاهر ويهتز، وبيه رد ورفض
  if (/^call:/.test(m.g || '')) { o.tag = m.g; o.requireInteraction = true; o.vibrate = [800, 400, 800, 400, 800, 400, 800]; o.actions = [{ action: 'a', title: '📞 رد' }, { action: 'x', title: '✖ رفض' }]; }
  e.waitUntil(self.registration.showNotification(m.t, o));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (e.action === 'x') return;
  var leave = e.notification.data && e.notification.data.leave, go = (e.notification.data && e.notification.data.go) || '';
  if (e.action === 'a' && /^call:/.test(go)) go += '.a';
  var to = leave ? './?leave=1' : go ? './?go=' + encodeURIComponent(go) : './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    // جولة ١٥٩: الإشعار يودي لمكان المنشور
    if (list.length && go && list[0].navigate) return list[0].navigate(to).then(function (w) { return (w || list[0]).focus(); }, function () { return self.clients.openWindow(to); });
    if (list.length) { var w = list[0]; if (leave) w.postMessage({ fd: 'open' }); return w.focus(); }
    return self.clients.openWindow(to);
  }));
});

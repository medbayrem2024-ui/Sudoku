/** مغامرة السودوكو: إشعارات التبرع + إحصاءات مجهولة → Telegram (بلا Google Sheets)
 *  التوكن والمعرّف في Script Properties: TG_TOKEN و TG_CHAT (كما هما الآن). */
var TZ = 'Africa/Tunis';

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.app !== 'sudoku-adventure') return ok_();
    var ev = String(d.event || '').slice(0, 10);
    var method = String(d.method || '').slice(0, 12);
    var amount = Math.max(0, Math.min(100000, Number(d.amount) || 0));
    var ref = String(d.ref || '').slice(0, 40);
    var cache = CacheService.getScriptCache();

    if (ev === 'stat') {
      if (['visit', 'share', 'install', 'level', 'daily'].indexOf(method) < 0) return ok_();
      var r = Number(cache.get('rs') || 0) + 1;
      if (r > 200) return ok_();
      cache.put('rs', String(r), 60);
      var p = PropertiesService.getScriptProperties();
      var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
      sendYesterdayIfNew_(p, today);
      var k = 'S_' + today + '_' + method;
      p.setProperty(k, String((Number(p.getProperty(k)) || 0) + 1));
      if (method === 'level') {
        var mk = 'S_' + today + '_max';
        if (amount > (Number(p.getProperty(mk)) || 0)) p.setProperty(mk, String(amount));
      }
      return ok_();
    }

    if (['attempt', 'copy', 'open', 'confirm'].indexOf(ev) < 0) return ok_();
    var n = Number(cache.get('rate') || 0) + 1;
    if (n > 30) return ok_();
    cache.put('rate', String(n), 60);
    var time = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
    var names = {attempt: 'محاولة دفع', copy: 'نسخ الرقم', open: 'فتح رابط', confirm: 'تأكيد إرسال'};
    var text = '🔔 ' + names[ev] + '\nالوسيلة: ' + method +
      (amount ? '\nالمبلغ: ' + amount + ' دينار' : '') +
      (ref ? '\nالمرسل/العملية: ' + ref : '') + '\n' + time;
    telegram_(text, ev !== 'confirm');
  } catch (err) {}
  return ok_();
}

/** أول حدث في يوم جديد يرسل ملخص اليوم السابق (دون الحاجة إلى مشغّل زمني) */
function sendYesterdayIfNew_(p, today) {
  if (p.getProperty('LAST_REPORT') === today) return;
  var prev = p.getProperty('LAST_DAY');
  p.setProperty('LAST_REPORT', today);
  p.setProperty('LAST_DAY', today);
  if (!prev || prev === today) return;
  var g = function (n) { return Number(p.getProperty('S_' + prev + '_' + n)) || 0; };
  var text = '📊 ملخص ' + prev + '\n👥 زيارات: ' + g('visit') + '\n📲 تثبيتات: ' + g('install') +
    '\n📣 ضغطات مشاركة: ' + g('share') + '\n🧩 مراحل منجزة: ' + g('level') +
    '\n🔝 أعلى مرحلة: ' + g('max') + '\n🔥 تحديات يومية: ' + g('daily');
  telegram_(text, true);
  // تنظيف مفاتيح اليوم الماضي
  ['visit', 'share', 'install', 'level', 'daily', 'max'].forEach(function (n) { p.deleteProperty('S_' + prev + '_' + n); });
}

function telegram_(text, silent) {
  var p = PropertiesService.getScriptProperties();
  var token = p.getProperty('TG_TOKEN'), chat = p.getProperty('TG_CHAT');
  if (!token || !chat) return;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', muteHttpExceptions: true,
    payload: {chat_id: chat, text: text, disable_notification: silent ? 'true' : 'false'}
  });
}

function ok_() { return ContentService.createTextOutput('ok'); }

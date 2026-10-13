#!/usr/bin/env python3
"""
يبني عرض WaterSync التقديمي (presentation/) انطلاقاً من عرض نقاء بعد تكييفه للمياه.
يُشغَّل مرة واحدة؛ الناتج مُدرج في المستودع ويُعدَّل يدوياً بعد ذلك.
"""
import json, re, os, shutil, sys
SRC = sys.argv[1]            # مجلد presentation في نقاء
DST = os.path.join(os.path.dirname(__file__), '..', '..', 'presentation')
SHOTS = sys.argv[2]          # مجلد لقطات الشاشة
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')

# ───────── data.js ─────────
d = open(f'{SRC}/data.js', encoding='utf-8').read()
i = d.index('window.DECK_DATA=') + len('window.DECK_DATA=')
j = d.index('window.ICONS')
deck = json.loads(d[i:j].rstrip().rstrip(';'))
demo = json.load(open(os.path.join(ROOT, 'data-for-testing.json'), encoding='utf-8'))
proj = lambda lat, lng: [round((lng - 34.2186612560552) * 2862.86572229627, 1), round((31.594972249143062 - lat) * 3354.3652741896585, 1)]
delivered = {}
for x in demo['deliveries']: delivered[x['pointId']] = delivered.get(x['pointId'], 0) + x['receipt']['confirmedLiters']
deck['points'] = [proj(p['lat'], p['lng']) + [1 if p['status'] == 'critical' else 0, 1 if delivered.get(p['id'], 0) >= p['demand'] else 0] for p in demo['points']]
deck['stations'] = [proj(s['lat'], s['lng']) for s in demo['stations']]
out = '// Generated from public/data/governorates.json + data-for-testing.json (simulated demo data)\nwindow.DECK_DATA=' + json.dumps(deck, separators=(',', ':')) + ';\n' + d[j:]
open(f'{DST}/data.js', 'w', encoding='utf-8').write(out)

# ───────── index.html ─────────
h = open(f'{SRC}/index.html', encoding='utf-8').read()
def rep(a, b, count=1):
    global h
    if a not in h: print('MISSING:', a[:70]); return
    h = h.replace(a, b, count)
def cut(start_marker, end_marker):
    """يحذف من بداية start_marker حتى قبل end_marker"""
    global h
    a = h.index(start_marker); b = h.index(end_marker, a)
    h = h[:a] + h[b:]
def slide(sid):
    a = h.index(f'<section class="slide')  # placeholder
    return a

# العنوان والألوان
rep('<title>نقاء — العرض</title>', '<title>WaterSync — العرض</title>')
for a, b in [('#0e8a5f', '#0369a1'), ('#3ddc97', '#38bdf8'), ('rgba(14, 138, 95', 'rgba(3, 105, 161'), ('rgba(61, 220, 151', 'rgba(56, 189, 248')]:
    h = h.replace(a, b)

# الإعدادات
a = h.index('window.CONFIG = {'); b = h.index('};', a) + 2
h = h[:a] + """window.CONFIG = {
  // الصور: ضعها في مجلد assets بنفس الأسماء، أو غيّر المسار
  photos: {
    presenter: 'assets/me.png',          // صورة المقدّم
    demo:      'assets/dashboard.png',   // خلفية شريحة العرض العملي
    impact:    'assets/map.png',         // خلفية شريحة الأثر
  },
  presenter: {
    name: 'أنس يوسف الأشقر',
    role: 'طالب هندسة — جامعة الأزهر، غزة',
  },
  // مصادر الأرقام — تظهر بخط صغير أسفل الشريحة، اتركها فارغة لإخفائها
  sources: {},
};""" + h[b:]
rep('<span class="mark">نقاء</span>', '<span class="mark">WaterSync</span>')
rep("`<div class=\"chrome\"><span class=\"sec\">${s.dataset.section}</span><span class=\"mark\">نقاء</span></div>`", "`<div class=\"chrome\"><span class=\"sec\">${s.dataset.section}</span><span class=\"mark\">WaterSync</span></div>`")

# ── الشرائح: حذف شرائح النفايات (سوق فراس، المركبات، المكبات، الخطر الصحي)
cut('<!-- ===================== 03 · سوق فراس', '<!-- ===================== 06 · التحديات')
# ── إدراج شريحة الحاجة
need = '''<!-- ===================== 03 · الحاجة ===================== -->
<section class="slide" id="s-need" data-section="الأزمة">
  <h1 class="in" style="--d:.3s">الماء حاجة يومية،<br><span class="mute">ولا تحتمل الانتظار</span></h1>
  <div class="cols c3">
    <div class="in" style="--d:1.1s">
      <svg class="ic ico"><use href="#i-tent"/></svg>
      <div class="t">المخيمات والإيواء</div>
      <div class="s">تعتمد على الشاحنات لتأمين ماء الشرب والاستخدام</div>
    </div>
    <div class="in" style="--d:1.7s">
      <svg class="ic ico"><use href="#i-hospital"/></svg>
      <div class="t">المستشفيات</div>
      <div class="s">لا تحتمل انقطاع الإمداد ولو ساعات</div>
    </div>
    <div class="in" style="--d:2.3s">
      <svg class="ic ico"><use href="#i-droplets"/></svg>
      <div class="t">محطات محدودة</div>
      <div class="s">لكل محطة سعة وعدد شاحنات، ولا مجال للهدر</div>
    </div>
  </div>
</section>

'''
rep('<!-- ===================== 06 · التحديات', need + '<!-- ===================== 06 · التحديات')

# مقدمة
rep('و<span class="sig">آلاف الأطنان من النفايات</span> حول البيوت والمدارس ومخيمات النزوح', 'ويصل الماء إلى كثيرين عبر الشاحنات: <span class="sig">من يستلم؟ ومتى؟ وأين؟</span>')

# التحديات (الصورة الثالثة: لقطة من النظام)
rep('assets/coordination.jpg', 'assets/trips.png')
rep('كل جهة تعمل بمعزل عن الأخرى', 'عدة جهات تضخ لنفس الحي، وأحياء بلا ماء')

# التنسيق اليدوي
rep('موقع حرج قرب مركز إيواء</div>\n      <div class="ev"><span class="tm num">09:55', 'نقطة حرجة قرب مركز إيواء</div>\n      <div class="ev"><span class="tm num">09:55')
rep('مكب ممتلئ', 'خزان فارغ')
h = h.replace('موقع حرج قرب مركز إيواء', 'نقطة حرجة قرب مركز إيواء')
rep('مع نقاء<small>خطة واحدة تغطي كل المواقع</small>', 'مع ووتر سينك<small>خطة واحدة تغطي كل النقاط</small>')
rep('شاحنتان في الموقع نفسه، وأحياء بلا استجابة', 'شاحنتان إلى النقطة نفسها، وأحياء بلا استجابة')

# الشعار: علامة نصية بدل الصور
def wordmark(color, sub):
    return f'''<svg viewBox="0 0 440 440" role="img" aria-label="WaterSync">
        <g fill="none" stroke="{color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" transform="translate(150 70) scale(6.25)"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" stroke-width="1.1"/></g>
        <text x="220" y="330" text-anchor="middle" font-family="Alexandria, sans-serif" font-weight="700" font-size="64" fill="{color}">WaterSync</text>
        <text x="220" y="385" text-anchor="middle" font-family="Alexandria, sans-serif" font-weight="400" font-size="40" fill="{color}">{sub}</text>
      </svg>'''
rep('<img class="w pop" style="--d:.3s" src="assets/logo.png" alt="" />', '<div class="w pop" style="--d:.3s">' + wordmark('#f1eee7', 'ووتر سينك') + '</div>')
rep('<img class="g fade" style="--d:2.2s" src="assets/logo-green.png" alt="نقاء" />', '<div class="g fade" style="--d:2.2s">' + wordmark('#0369a1', 'ووتر سينك') + '</div>')
rep('منظومة ذكية لدعم القرار وإدارة الاستجابة الطارئة', 'منظومة ذكية لدعم القرار وإدارة توزيع المياه في الأزمات')
h = h.replace('#s-logo .logos img', '#s-logo .logos > div, #s-logo .logos svg').replace('.logos img {', '.logos > div, .logos svg {')
rep('.logos .w { z-index: 0; }', '.logos > div { position: absolute; inset: 0; }\n.logos .w { z-index: 0; }')

# كيف يعمل
rep('مواقع النفايات، المكبات، الشوارع المغلقة، مناطق الخطر', 'نقاط التوزيع، المحطات، الشوارع المغلقة، مناطق الخطر')
rep('مكباتها، عدد شاحناتها، وسعة كل شاحنة', 'محطاتها وشاحناتها وسعة كل شاحنة')
rep('لا ازدواج في المواقع، ولا حيّ بلا استجابة', 'لا ازدواج في النقاط، ولا حيّ بلا استجابة')
rep('ينفّذ المسار ويؤكد الجمع من الميدان', 'ينفّذ المسار ويؤكد التسليم من الميدان')

# منطق المسار
rep('نفايات المستشفيات أولًا', 'المستشفيات أولًا')
rep('سعة الشاحنة والكمية', 'سعة الشاحنة وكمية الطلب')
rep('>المكب</text>', '>المحطة</text>'); h = h.replace('المكب</text>', 'المحطة</text>')
rep('>التفريغ</text>', '>العودة</text>'); h = h.replace('التفريغ</text>', 'العودة</text>')
rep('<span>حمولة الشاحنة</span>', '<span>المياه في الشاحنة</span>')
# الحمولة تنقص مع كل تسليم ثم تُعبّأ من جديد
rep("{ at: [360, 190], load: 35, hospital: true },\n        { at: [840, 190], load: 70, label: '2' },\n        { at: [960, 410], load: 100, label: '3' },",
    "{ at: [360, 190], load: 65, hospital: true },\n        { at: [840, 190], load: 30, label: '2' },\n        { at: [960, 410], load: 0, label: '3' },")
rep("bar.style.width = '0%'; bar.style.background = ''; v.textContent = '0%';", "bar.style.width = '100%'; bar.style.background = ''; v.textContent = '100%';")
rep("const full = stops[i].load === 100;\n            v.textContent = full ? 'ممتلئة — إلى التفريغ' : stops[i].load + '%';", "const full = stops[i].load === 0;\n            v.textContent = full ? 'فارغة — عودة للمحطة' : stops[i].load + '%';")
rep("bar.style.width = '0%'; bar.style.background = '';\n            v.textContent = 'تم التفريغ';", "bar.style.width = '100%'; bar.style.background = '';\n            v.textContent = 'تعبئة جديدة';")
h = h.replace('<div class="bar"><i id="load-bar"></i></div>', '<div class="bar"><i id="load-bar" style="width:100%"></i></div>').replace('id="load-v">0%</span>', 'id="load-v">100%</span>')

# العرض العملي
rep('هكذا يعمل نقاء', 'هكذا يعمل ووتر سينك')
rep('ما يميز نقاء', 'ما يميز ووتر سينك'); h = h.replace('data-section="ما يميز نقاء"', 'data-section="ما يميز ووتر سينك"')

# مرن: نفس المنطق، مهمة مختلفة
a = h.index('<div class="modes">'); b = h.index('</div>', h.index('شحنة مساعدات', a)) + 6
h = h[:a] + '''<div class="modes">
        <div class="mode in" style="--d:.8s"><svg class="ic"><use href="#i-droplets"/></svg>شاحنة مياه<i>←</i><svg class="ic"><use href="#i-tent"/></svg>مخيم نزوح</div>
        <div class="mode in" style="--d:1s"><svg class="ic"><use href="#i-package"/></svg>شحنة مساعدات<i>←</i><svg class="ic"><use href="#i-building-2"/></svg>مركز إيواء</div>
        <div class="mode in" style="--d:1.2s"><svg class="ic"><use href="#i-trash-2"/></svg>شاحنة نفايات<i>←</i><svg class="ic"><use href="#i-map-pin"/></svg>موقع حرج</div>
      </div>''' + h[b:]
rep("const modes = [['trash-2', 'map-pin'], ['droplets', 'tent'], ['package', 'building-2']];", "const modes = [['droplets', 'tent'], ['package', 'building-2'], ['trash-2', 'map-pin']];")
rep('<use href="#i-trash-2"/></svg></g>`;', '<use href="#i-droplets"/></svg></g>`;')
rep("$('use', $('.ic', b)).setAttribute('href', '#i-map-pin');", "$('use', $('.ic', b)).setAttribute('href', '#i-tent');")

# البعد الإنساني (لقطات من النظام بدل صور النفايات)
rep('assets/medical-waste.png', 'assets/map-zoom.png')
rep('assets/shelter.jpg', 'assets/trips.png'); rep('<div class="pic shelter">', '<div class="pic">')
rep('assets/driver3.jpg', 'assets/driver1.png')
rep('نفاياتها تتصدر كل خطة', 'تتصدر كل خطة تزويد')

# الجهات المشرفة
rep('الموارد تتجه إلى <b>حيث الاحتياج الفعلي</b>', 'المياه تتجه إلى <b>حيث الاحتياج الفعلي</b>')
rep("const ratio = [.72, .29, .71, .52, .59];", "const ratio = [.73, .62, .56, .52, .70];")
rep("const hot = 4;", "const hot = 2;")
rep("// completion per governorate, from the report screenshot", "// نسبة الإنجاز لكل محافظة من تقرير الملخص العام")
rep("// Gaza: largest remaining tonnage in the report", "// دير البلح: أكبر كمية متبقية في التقرير")

# الخطوات القادمة
rep('مع بلدية أو مجلس خدمات مشترك', 'مع مصلحة المياه أو مؤسسة إغاثية')
rep('توزيع المياه والمساعدات', 'إدارة النفايات والمساعدات')

# الختام
rep('<img class="pop" style="--d:6.2s" src="assets/logo-green.png" alt="نقاء" />', '<div class="pop wm-end" style="--d:6.2s">' + wordmark('#0369a1', 'ووتر سينك') + '</div>')
h = h.replace('.end img', '.end img, .end .wm-end').replace('</style>', '.wm-end { width: 360px; height: 360px; margin: 0 auto; }\n.wm-end svg { width: 100%; height: 100%; }\n</style>', 1)
# تهدئة الخلفيات: طبقة تعتيم أقوى خلف العناوين وموضع علامة التقرير
h = h.replace('</style>', '''
#s-demo .photo { --shade: radial-gradient(ellipse 80% 60% at center, rgba(241, 238, 231, .97) 0%, rgba(241, 238, 231, .93) 70%, rgba(241, 238, 231, .85) 100%); }
#s-demo .photo img { filter: blur(2px) saturate(.7); }
#s-impact .photo { --shade: linear-gradient(0deg, rgba(10, 10, 9, .96) 0%, rgba(10, 10, 9, .8) 45%, rgba(10, 10, 9, .45) 100%); }
#s-impact .photo img { filter: grayscale(.6) brightness(.8); }
.mark { left: 51.3% !important; top: 41.9% !important; width: 46.1% !important; height: 3% !important; }
.zoom { transform-origin: 75% 43% !important; }
.zoom.in-on { transform: scale(1.7); }
</style>''', 1)
open(f'{DST}/index.html', 'w', encoding='utf-8').write(h)
print('ok')

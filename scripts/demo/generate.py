#!/usr/bin/env python3
"""
توليد بيانات العرض التجريبية لـ WaterSync (محاكاة — ليست بيانات ميدانية).

المدخلات:  scripts/demo/base.json (محطات ونقاط حقيقية المواقع) + public/data/*.json
المخرجات:  data-for-testing.json (يُستورد من المحرر > استيراد)

    python3 scripts/demo/generate.py
"""
import json, math, random, os
from datetime import datetime, timedelta, timezone

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
rnd = random.Random(2026)
TRUCK = 15000  # لتر — يطابق TRUCK_CAPACITY في التطبيق

def load(p): return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
base = load('scripts/demo/base.json')
neigh = load('public/data/neighborhoods.json')['features']
buffer_gj = load('public/data/buffer_zone.json')

# ───────── جغرافيا ─────────
def rings(geom):
    if geom['type'] == 'Polygon': return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon': return geom['coordinates']
    return []
def pip_ring(x, y, ring):
    ins = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][:2]; xj, yj = ring[j][:2]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: ins = not ins
        j = i
    return ins
def in_poly(x, y, polys):
    return any(pip_ring(x, y, p[0]) and not any(pip_ring(x, y, h) for h in p[1:]) for p in polys)
def bbox(polys):
    xs = [c[0] for p in polys for c in p[0]]; ys = [c[1] for p in polys for c in p[0]]
    return min(xs), min(ys), max(xs), max(ys)
def hav(a, b, c, d):
    R = 6371; p = math.pi / 180
    h = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

buf_polys = [r for f in buffer_gj['features'] for r in rings(f['geometry'])] if 'features' in buffer_gj else rings(buffer_gj['geometry'])
nb = [(f['properties'].get('NAME', ''), rings(f['geometry'])) for f in neigh]

stations = base['stations']
points = base['points']

# ───────── نسخة خفيفة: 5 محطات و40 نقطة موزّعة لخدمة السيناريوهات ─────────
STATION_TAILS = ['947381', '968349', '103725', '106797', '066925']  # الشاطئ، زمزم، الفرقان، خان يونس، رفح
POINT_TAILS = [
  # غزة غرباً: مستشفيات ومخيمات قرب الشاطئ (سيناريو الإغلاق والتحليل المكاني)
  '632931', '654796', '665031', '671353', '900869', '015737', '067098', '244625', '286267', '302537', '942020', '971228', '011869', '860637',
  # الشمال: عمق شرقي يعتمد على شارع واحد (سيناريو إعادة الحساب)
  '658641', '997700', '317914', '334410', '585661',
  # دير البلح والنصيرات
  '778171', '044762', '903575', '987461', '574796', '639708', '632652', '648549',
  # خان يونس
  '670168', '096259', '407897', '388385', '914557', '917252', '832709', '468504', '380025',
  # رفح: نقطتان معزولتان (فجوة تغطية في التحليل المكاني)
  '091233', '115013', '452931', '436715',
]
def pick(items, tails):
    out = [next(i for i in items if i['id'].endswith(t)) for t in tails]
    assert len({i['id'] for i in out}) == len(tails)
    return out
stations = pick(stations, STATION_TAILS)
points = pick(points, POINT_TAILS)
anchors = [(s['lat'], s['lng'], s['governorate']) for s in stations] + [(p['lat'], p['lng'], p['governorate']) for p in points]
def gov_of(lat, lng): return min(anchors, key=lambda a: hav(lat, lng, a[0], a[1]))[2]

# ───────── المؤسسات ─────────
INST = {
  'unrwa': ('demo-unrwa', 'وكالة الأونروا', '#0369a1'),
  'ir':    ('demo-islamic-relief', 'الإغاثة الإسلامية', '#16a34a'),
  'icrc':  ('demo-icrc', 'الصليب الأحمر', '#dc2626'),
  'cmwu':  ('inst-cmwu', 'مصلحة مياه بلديات الساحل', '#7c3aed'),
  'jsc':   ('inst-jsc', 'مجلس الخدمات المشترك', '#ca8a04'),
}
CONTRACTS = {  # حسب المحطة (آخر 6 أرقام): [(مؤسسة، شاحنات)]
  '947381': [('unrwa', 3), ('cmwu', 2)],
  '968349': [('ir', 2), ('icrc', 1)],
  '103725': [('unrwa', 2), ('jsc', 2)],
  '106797': [('icrc', 2), ('cmwu', 2)],
  '066925': [('ir', 2), ('jsc', 1)],
}
for s in stations:
    s['institutions'] = []
    for key, trucks in CONTRACTS[s['id'][-6:]]:
        iid, name, color = INST[key]
        s['institutions'].append({'id': iid, 'name': name, 'color': color, 'trucks': trucks, 'stationIds': [s['id']]})
    s['trucks'] = sum(i['trucks'] for i in s['institutions'])
    s['dailyCapacity'] = s['trucks'] * TRUCK
    s['usedCapacity'] = 0
    s['remainingCapacity'] = s['dailyCapacity']

# تنويع الطلب على النقاط الحقيقية الموجودة (المستشفيات أعلى)
for p in points:
    if p['id'].startswith('pt_demo'): continue
    p['demand'] = {'hospital': 30000, 'camp': 45000, 'shelter': 15000, 'residential': 15000}[p['type']]
    p['capacity'] = p['demand']
    p['population'] = {'hospital': rnd.randint(400, 1500), 'camp': rnd.randint(1200, 3500), 'shelter': rnd.randint(200, 900), 'residential': rnd.randint(300, 1500)}[p['type']]

# ───────── سجلات التسليم ─────────
NOW = datetime(2026, 5, 31, 14, 0, tzinfo=timezone.utc)
DRIVERS = ['حسن الفرا', 'وائل قشطة', 'محمد أبو سعدة', 'يوسف النجار', 'سامي الغول', 'خالد عابد', 'إبراهيم شحادة', 'رائد المصري']
RECEIVERS = ['لجنة المخيم', 'مشرف الخزان', 'إدارة المركز', 'لجنة الحي', 'مسؤول المياه']
iso = lambda d: d.strftime('%Y-%m-%dT%H:%M:%SZ')

def station_for(p):
    return min(stations, key=lambda s: hav(p['lat'], p['lng'], s['lat'], s['lng']))

deliveries = []
load = {}  # (محطة، يوم) -> لترات، حتى لا يتجاوز وارد المحطة سعتها اليومية
for p in points:
    p.update({'currentFill': 0, 'remainingCapacity': p['capacity'], 'totalReceived': 0, 'visitedByTrucks': [], 'missedCount': 0,
              'stationId': None, 'reservedBy': None, 'reservedAt': None, 'reservedUntil': None, 'reservationStatus': 'available',
              'lastSupply': None})
    mode = rnd.random()
    # ≈ 45% مُزوَّدة بالكامل، 25% جزئياً، 30% بلا تسليم
    if mode < 0.45: target = p['demand']
    elif mode < 0.70: target = int(p['demand'] * rnd.uniform(0.3, 0.8) / 500) * 500
    else: target = 0
    home = station_for(p)
    sent = 0
    while sent < target:
        amount = min(TRUCK, target - sent, p['demand'] - sent)
        if amount <= 0: break
        # أغلب العمليات حديثة: توزيع أسّي على آخر 9 أيام
        age_h = min(9 * 24 - 1, rnd.expovariate(1 / 56))
        # اختر محطة (الأقرب أولاً) ويوماً فيه سعة متبقية
        cands = sorted(stations, key=lambda x: hav(p['lat'], p['lng'], x['lat'], x['lng']))
        st = None
        for day_shift in range(0, 9):
            day = int((age_h + day_shift * 24) // 24)
            if day > 8: break
            for c in cands:
                if load.get((c['id'], day), 0) + amount <= 0.6 * c['dailyCapacity']:
                    st = c; break
            if st: age_h = min(9 * 24 - 1, age_h + day_shift * 24); break
        if not st: break
        load[(st['id'], int(age_h // 24))] = load.get((st['id'], int(age_h // 24)), 0) + amount
        inst = rnd.choice(st['institutions'])
        t_un = NOW - timedelta(hours=age_h)
        t_load = t_un - timedelta(minutes=rnd.randint(35, 95))
        did = len(deliveries) + 1
        rec_l = amount if rnd.random() < 0.85 else int(amount * rnd.uniform(0.9, 0.98) / 100) * 100
        deliveries.append({
            'id': f'dlv_demo_{did:04d}', 'tripId': f'trip_demo_{did:04d}', 'pointId': p['id'], 'institutionId': inst['id'],
            'driverId': rnd.choice(DRIVERS), 'stationId': st['id'], 'liters': amount, 'status': 'verified',
            'loadedAt': iso(t_load), 'loadedGPS': [st['lat'], st['lng']], 'unloadedAt': iso(t_un), 'unloadedGPS': [p['lat'], p['lng']],
            'receipt': {'receiverName': rnd.choice(RECEIVERS), 'confirmedLiters': rec_l, 'notes': '', 'confirmedAt': iso(t_un), 'confirmedGPS': [p['lat'], p['lng']]},
            'createdAt': iso(t_un), 'pendingSync': False,
        })
        sent += amount
        p['lastSupply'] = max(p['lastSupply'] or '', iso(t_un))
        p['stationId'] = st['id']; p['reservedBy'] = inst['id']
    deliv = sum(d['receipt']['confirmedLiters'] for d in deliveries if d['pointId'] == p['id'])
    p['totalReceived'] = deliv
    p['remainingCapacity'] = max(0, p['demand'] - deliv)
    if deliv >= p['demand']: p['status'] = 'supplied'; p['reservationStatus'] = 'verified'
    elif deliv > 0: p['status'] = 'warning'; p['reservationStatus'] = 'delivered'
    else:
        p['status'] = 'critical'; p['missedCount'] = rnd.choice([0, 0, 1, 2, 3, 4])
        if rnd.random() < 0.35:  # حجز مبدئي دون تسليم بعد
            st = home; inst = rnd.choice(st['institutions'])
            p['reservedBy'] = inst['id']; p['stationId'] = st['id']; p['reservationStatus'] = 'reserved'
            p['reservedAt'] = iso(NOW - timedelta(hours=rnd.randint(1, 20)))
            p['reservedUntil'] = iso(NOW + timedelta(hours=rnd.randint(2, 10)))
        else: p['reservedBy'] = None; p['stationId'] = None
    if p['lastSupply'] == '': p['lastSupply'] = None

deliveries.sort(key=lambda d: d['createdAt'])
for i, d in enumerate(deliveries, 1):
    d['id'] = f'dlv_demo_{i:04d}'; d['tripId'] = f'trip_demo_{i:04d}'

def circ(n, name, lat, lng, r, active):
    return {'id': f'c1000000-0000-0000-0000-{n:012d}', 'name': name, 'type': 'danger', 'lat': lat, 'lng': lng, 'radius': r, 'active': active, 'shape': 'circle'}
zones = [
  # مناطق خطر دائمة (مفعّلة)
  circ(1, 'منطقة خطر — شمال شرق غزة', 31.55, 34.5, 800, True),
  circ(2, 'منطقة خطر — شرق غزة', 31.48, 34.49, 600, True),
  # إغلاقات شوارع مفعّلة: تُظهر التفاف الرحلات فوراً
  circ(3, 'إغلاق شارع صلاح الدين — جنوب الفرقان', 31.4342, 34.3856, 110, True),
  circ(4, 'إغلاق شارع الوحدة — شرق زمزم', 31.5081, 34.4612, 100, True),
  # إغلاقات جاهزة للتفعيل أثناء العرض (سيناريو الإغلاق المتعدد وإعادة الحساب)
  circ(5, 'إغلاق شارع صلاح الدين — ميدان فلسطين', 31.5051, 34.4693, 110, False),
  circ(6, 'إغلاق شارع عمر بن الخطاب — شرق الشاطئ', 31.5337, 34.4639, 100, False),
  circ(7, 'إغلاق شارع صلاح الدين — شمال خان يونس', 31.3771, 34.3333, 120, False),
]

out = {
  'exportDate': iso(NOW),
  'demo': {'rebaseDates': True, 'note': 'نسخة خفيفة (5 محطات، 40 نقطة) — بيانات محاكاة للعرض والتجربة — مواقع المحطات والنقاط حقيقية، والكميات والتسليمات مولَّدة. تُزاح التواريخ عند الاستيراد لتكون آخر عملية تسليم قبل دقائق'},
  'stations': stations, 'points': points, 'exclusionZones': zones, 'deliveries': deliveries,
}
with open(os.path.join(ROOT, 'data-for-testing.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
from collections import Counter
print('stations', len(stations), 'points', len(points), 'deliveries', len(deliveries), 'zones', len(zones))
print(Counter(p['status'] for p in points), Counter(p['type'] for p in points), Counter(p['governorate'] for p in points))
print('liters delivered', sum(d['liters'] for d in deliveries))

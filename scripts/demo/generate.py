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
CONTRACTS = {  # حسب المحافظة: (مؤسسة، شاحنات)
  'غزة':       [('unrwa', 3), ('cmwu', 2), ('icrc', 1)],
  'شمال غزة':  [('ir', 2), ('cmwu', 2)],
  'دير البلح': [('unrwa', 2), ('jsc', 2)],
  'خان يونس':  [('icrc', 2), ('cmwu', 2)],
  'رفح':       [('ir', 2), ('jsc', 1)],
}
by_gov = {}
for s in stations: by_gov.setdefault(s['governorate'], []).append(s)
for gov, lst in by_gov.items():
    for i, s in enumerate(lst):
        picks = CONTRACTS[gov][i % len(CONTRACTS[gov]):][:2] or CONTRACTS[gov][:2]
        if len(picks) < 2: picks = picks + [CONTRACTS[gov][0]] if CONTRACTS[gov][0] not in picks else picks
        s['institutions'] = []
        for key, trucks in picks:
            iid, name, color = INST[key]
            s['institutions'].append({'id': iid, 'name': name, 'color': color, 'trucks': trucks, 'stationIds': [s['id']]})
        s['trucks'] = sum(i['trucks'] for i in s['institutions'])
        s['dailyCapacity'] = s['trucks'] * TRUCK
        s['usedCapacity'] = 0
        s['remainingCapacity'] = s['dailyCapacity']

# ───────── نقاط إضافية ─────────
TARGET = 150
def sample_point():
    for _ in range(400):
        name, polys = rnd.choice(nb)
        x0, y0, x1, y1 = bbox(polys)
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if in_poly(x, y, polys) and not in_poly(x, y, buf_polys): return name, y, x
    return None
kinds = [('camp', 0.45, 'مخيم إيواء'), ('shelter', 0.25, 'مركز إيواء'), ('residential', 0.30, 'تجمع سكني')]
n = 0
while len(points) < TARGET:
    s = sample_point()
    if not s: continue
    nm, lat, lng = s
    if sum(1 for q in points if q['governorate'] == gov_of(lat, lng)) >= 40: continue
    r = rnd.random(); acc = 0
    for t, w, label in kinds:
        acc += w
        if r <= acc: break
    n += 1
    demand = {'camp': rnd.choice([15000, 30000, 45000, 60000]), 'shelter': rnd.choice([15000, 15000, 30000]), 'residential': rnd.choice([7500, 15000, 15000, 22500])}[t]
    points.append({
        'id': f'pt_demo_{n:03d}', 'name': f'{label} — {nm}', 'type': t, 'lat': round(lat, 7), 'lng': round(lng, 7),
        'governorate': gov_of(lat, lng), 'neighborhood': nm,
        'population': {'camp': rnd.randint(800, 3500), 'shelter': rnd.randint(150, 900), 'residential': rnd.randint(300, 1500)}[t],
        'demand': demand, 'capacity': demand,
    })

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
    c = [s for s in stations if s['governorate'] == p['governorate']] or stations
    return min(c, key=lambda s: hav(p['lat'], p['lng'], s['lat'], s['lng']))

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
        cands = sorted([x for x in stations if x['governorate'] == p['governorate']] or stations, key=lambda x: hav(p['lat'], p['lng'], x['lat'], x['lng']))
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

zones = [
  {'id': 'c1000000-0000-0000-0000-000000000001', 'name': 'منطقة خطر — شمال غزة', 'type': 'danger', 'lat': 31.55, 'lng': 34.5, 'radius': 800, 'active': True, 'shape': 'circle'},
  {'id': 'c1000000-0000-0000-0000-000000000002', 'name': 'منطقة مغلقة — شرق غزة', 'type': 'danger', 'lat': 31.48, 'lng': 34.49, 'radius': 600, 'active': True, 'shape': 'circle'},
  {'id': 'c1000000-0000-0000-0000-000000000003', 'name': 'منطقة مغلقة — شرق خان يونس', 'type': 'danger', 'shape': 'rectangle', 'active': True, 'lat': 31.3445, 'lng': 34.3345, 'bounds': [[31.3395, 34.33], [31.3495, 34.339]]},
  {'id': 'c1000000-0000-0000-0000-000000000004', 'name': 'نطاق خطر — جنوب رفح', 'type': 'danger', 'shape': 'circle', 'active': True, 'lat': 31.2835, 'lng': 34.262, 'radius': 450},
]

out = {
  'exportDate': iso(NOW),
  'demo': {'rebaseDates': True, 'note': 'بيانات محاكاة للعرض والتجربة — مواقع المحطات والنقاط حقيقية، والكميات والتسليمات مولَّدة. تُزاح التواريخ عند الاستيراد لتكون آخر عملية تسليم قبل دقائق'},
  'stations': stations, 'points': points, 'exclusionZones': zones, 'deliveries': deliveries,
}
with open(os.path.join(ROOT, 'data-for-testing.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
from collections import Counter
print('stations', len(stations), 'points', len(points), 'deliveries', len(deliveries), 'zones', len(zones))
print(Counter(p['status'] for p in points), Counter(p['type'] for p in points), Counter(p['governorate'] for p in points))
print('liters delivered', sum(d['liters'] for d in deliveries))

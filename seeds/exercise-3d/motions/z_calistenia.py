"""Calisthenics that talktofit-3d-exercises does not have: levers, planches, handstands, balances.

Written like the other sets: key poses, timing, what the hands hold. Nothing is taken from a video or from motion capture."""
from lib import *
import numpy as np
import mistakes
from mistakes import M, add, each, half, num, TEMPO, LR
from sets.a_squat import UP_, SIDES_
from sets.l_pulls import rack, H, OV
from sets.m_core import matf
from gear import FRAME, STEEL, PAD, DARK, RUBBER, WOOD, BAND, STRAP, BLUE

# --- every exercise here names its own mistakes
_of = mistakes.of
mistakes.of = lambda e: e['wrong'] if 'wrong' in e else _of(e)
def cal(name, m, keys, sec, times, base, wrong=(TEMPO,), **kw): ex(name, m, keys, sec, times, base, **kw); ALL[-1]['wrong'] = list(wrong)
W = lambda id_, label, region, view, *c: M(id_, label, region, view, *c)

# --- balance: the weight of the body stays over (or under) the hands, and the arms keep their length
A_ = .55
def straight_(f, w, pose):
    """How straight the arms are: 1 is fully straight. Measured to where the hands have to be, so that it also works out of reach."""
    b = f.b; out = []; assert np.isfinite(w['hips']).all(), 'the pose ran away'
    for k in 'LR': at, q, _ = pose['hands'][k]; sh = w['shoulder' + k]; out.append(np.linalg.norm(at - q(unit(at - sh)) @ b.grip[k] - sh) / b.arm)
    return A_ * sum(out) / 2 * f.S
def hands_(pose): return (pose['hands']['L'][0] + pose['hands']['R'][0]) / 2
def over(f, w, M_, pose): return V((w['shoulderL'] + w['shoulderR'])[0] / 2, straight_(f, w, pose), f.b.com(w, [])[2] - hands_(pose)[2])
def under(f, w, M_, pose): return V((w['shoulderL'] + w['shoulderR'])[0] / 2, -straight_(f, w, pose), f.b.com(w, [])[2] - hands_(pose)[2])
def tall(f, w, M_, pose): return V((w['shoulderL'] + w['shoulderR'])[0] / 2, straight_(f, w, pose), (w['shoulderL'] + w['shoulderR'])[2] / 2)
def arm_(r, z=0, x=0): return (x, A_ * r, z)
def hung_(r, z=0, x=0): return (x, -A_ * r, z)
ELBOWS = W('bent', 'Elbows bend', 'elbows', 'side', each(lambda k, x: k.update(pin=num(k['pin']) * V(1, .86, 1))))
def still(k, **d): return [k, {**k, **{n: k.get(n, 0) + v for n, v in d.items()}}]      # a hold breathes a little

# --- levers on the bar
LEV = dict(bar=(H, 0), gw=.165, th=OV, el=(1, 0, -.2), pin=hung_(.993), ha=1, ap=30, nod=6)
LEVK = dict(arm='bar', barf='w', root='pin', at=under, leg='fk', rig='grip', gear=rack, camera=(1, .06, .35))
FLM = 'la co.8 ub.6 rd.5 tr.4 fa.4'; HIPS_ = W('sag', 'Hips sag', 'hips', 'side', add(1, 1, lean=20))
def lever(name, m, k, wrong=(HIPS_, ELBOWS), **b): cal(name, m, still(k, lean=1.5), 4.0, HOLD, {**LEV, **b}, wrong, **LEVK)
lever('Tuck Front Lever', FLM, dict(lean=-90, bend=22, hf=128, kb=128))
lever('Advanced Tuck Front Lever', FLM, dict(lean=-90, bend=2, hf=92, kb=100))
lever('Single Leg Front Lever', FLM, dict(lean=-90, bend=2, hfL=104, kbL=118, hfR=2, kbR=3))
lever('Straddle Front Lever', FLM + ' ab.4', dict(lean=-90, hf=2, kb=3, ha=38))
lever('Front Lever', FLM, dict(lean=-90, hf=1, kb=3))
BL = dict(el=(1, 0, .2), nod=-8); BLM = 'la ch.6 fd.6 bi.6 co.6 lb.5 g.4'; DROP = W('sag', 'Hips drop', 'hips', 'side', add(1, 1, lean=-20))
lever('Tuck Back Lever', BLM, dict(lean=-270, bend=14, hf=122, kb=128), (DROP, ELBOWS), **BL)
lever('Advanced Tuck Back Lever', BLM, dict(lean=-270, hf=90, kb=100), (DROP, ELBOWS), **BL)
lever('Straddle Back Lever', BLM, dict(lean=-270, hf=-2, kb=3, ha=38), (DROP, ELBOWS), **BL)
lever('Back Lever', BLM, dict(lean=-270, hf=-3, kb=3), (DROP, ELBOWS), **BL)
lever('German Hang', 'bi ch.7 fd.8 la.4', dict(lean=-287, bend=-4, hf=62, kb=8), (ELBOWS,), **BL)
cal('Skin the Cat', 'la co.8 fd.6 ub.5 bi.4', [dict(lean=0, hf=0, kb=6), dict(lean=-50, bend=18, hf=125, kb=125), dict(lean=-118, bend=24, hf=138, kb=132), dict(lean=-180, bend=24, hf=138, kb=130), dict(lean=-240, bend=14, hf=128, kb=122), dict(lean=-284, bend=0, hf=72, kb=40), dict(lean=-284, bend=0, hf=68, kb=34), dict(lean=-240, bend=14, hf=128, kb=122), dict(lean=-180, bend=24, hf=138, kb=130), dict(lean=-118, bend=24, hf=138, kb=132), dict(lean=-50, bend=18, hf=125, kb=125)], 8.0, None, LEV, (TEMPO,), flow=True, **LEVK)

# --- on two small bars
def parallettes(g):
    for s, k in SIDES_:
        x, y, z = g.grip(k, 0); g.tube([x, y, z - .19], [x, y, z + .19], .017); [(g.beam([x, .02, z + d], [x, y, z + d], .03), g.box([x, .012, z + d], [.20, .024, .04])) for d in (-.15, .15)]
PY = .17; PAR = {'h': (.235, PY, 0), 'th': (0, 0, 1), 'el': (.3, 0, -1), 'ha': 1, 'ap': 30, 'nod': -14, 'sh': (0, 0, .015)}
PARK = dict(arm='ik', hand='w', root='pin', at=over, leg='fk', rig='grip', gear=parallettes, camera=(1, .2, .45))
PLM = 'fd ch.7 co.8 tr.6 bi.5 fa.4'; SAGP = W('sag', 'Hips sag', 'hips', 'side', add(1, 1, lean=-15)); PIKEP = W('pike', 'Hips are too high', 'hips', 'side', add(1, 1, lean=16))
def planche(name, m, k, wrong=(PIKEP, ELBOWS), **b): cal(name, m, still(k, lean=1), 4.0, HOLD, {**PAR, 'pin': arm_(.992), **b}, wrong, **PARK)
planche('Tuck Planche', PLM, dict(lean=88, bend=28, hf=128, kb=130))
planche('Advanced Tuck Planche', PLM, dict(lean=90, bend=4, hf=92, kb=96))
planche('Straddle Planche', PLM + ' g.5', dict(lean=90, hf=-1, kb=3, ha=42), (SAGP, ELBOWS))
planche('Full Planche', PLM + ' g.5', dict(lean=90, hf=-1, kb=3), (SAGP, ELBOWS))
def planche_push(name, k, wrong, sec=3.2, lo=.66): cal(name, 'fd ch.9 tr.9 co.7', [dict(k, pin=arm_(.99)), dict(k, pin=arm_(lo))], sec, LOWER, {**PAR, 'el': (.35, .1, -1)}, wrong, **PARK)
planche_push('Tuck Planche Push-Up', dict(lean=88, bend=24, hf=130, kb=134), (half('Only half of the way', 'elbows', .5), PIKEP))
planche_push('Planche Push-Up', dict(lean=90, hf=-1, kb=3), (half('Only half of the way', 'elbows', .5), PIKEP), lo=.84)

# L-sits: the shoulders are pushed down
LS = {**PAR, 'nod': 0, 'sh': (0, -.02, 0), 'pin': arm_(.992), 'h': (.235, .46, 0)}; LSM = 'co hf.9 q.5 tr.5 la.4'
SHR = W('shrug', 'Shoulders sink to the ears', 'shoulders', 'home', add(1, 1, sh=(0, .06, 0)), add(1, 1, pin=(0, 0, 0))); LEGD = W('legs', 'Legs drop', 'hips', 'side', add(1, 1, hf=-24))
cal('Tuck L-Sit', LSM, still(dict(lean=-6, bend=22, hf=140, kb=146), lean=1), 4.0, HOLD, LS, (LEGD, ELBOWS), **PARK)
cal('Single Leg L-Sit', LSM, alt(dict(lean=-5, bend=20, hf=138, kb=144), dict(lean=-3, bend=14, hfL=94, kbL=4, hfR=136, kbR=144)), 6.0, ALT, LS, (LEGD, ELBOWS), **PARK)
cal('V-Sit', LSM, still(dict(lean=-24, bend=16, hf=138, kb=4), lean=1), 4.0, HOLD, LS, (LEGD, ELBOWS), **PARK)

# --- handstands. The chest looks to -z, the fingers to +z
HS = {'h': (.235, 0, 0), 'el': (.5, 0, -1), 'pin': arm_(.99), 'lean': 180, 'hf': 0, 'kb': 3, 'ha': 1, 'ap': 48, 'nod': -12}
HSK = dict(arm='flat', root='pin', at=over, leg='fk', camera=(1, .1, .45)); HSM = 'fd sd.7 tp.8 tr.6 co.7 fa.5'
ARCH = W('arch', 'Lower back arches', 'back', 'side', add(1, 1, bend=22, lean=-14, hf=-12)); 
def hwall(z): return lambda g: g.box([0, 1.1 * g.S, z * g.S + .03 * np.sign(z)], [1.3, 2.2 * g.S, .06], 0xDDE2E6, .01)
cal('Freestanding Handstand', HSM, still(dict(lean=179), lean=2), 4.0, HOLD, HS, (ARCH, ELBOWS), **HSK)
WH = dict(HSK, at=tall)
cal('Wall Handstand', HSM, still(dict(lean=189.5, pin=arm_(.99, -.02)), bend=1), 4.0, HOLD, HS, (ARCH, W('bent', 'Elbows bend', 'elbows', 'side', add(1, 1, pin=(0, -.10, 0)))), **{**WH, 'camera': (1, .1, -.35)}, gear=hwall(.255))
cal('Chest to Wall Handstand', HSM, still(dict(lean=172, pin=arm_(.99)), bend=1), 4.0, HOLD, {**HS, 'nod': 0}, (W('pike', 'Hips pike away from the wall', 'hips', 'side', add(1, 1, lean=14, hf=26)), W('bent', 'Elbows bend', 'elbows', 'side', add(1, 1, pin=(0, -.10, 0)))), **{**WH, 'camera': (1, .1, .3)}, gear=hwall(-.34))
def hspu(name, hands=HS['h'], lo=.70, sec=3.4, times=LOWER, gear=None, **kw):
    cal(name, 'fd sd.7 tr.9 tp.6 co.4', [dict(pin=arm_(.99, -.01), lean=190), dict(pin=arm_(lo, .085), lean=187)], sec, times, {**HS, 'h': hands, 'el': (.55, 0, -1), 'nod': -20}, (ARCH, W('flare', 'Elbows flare out', 'elbows', 'home', mistakes.put(1, .2, el=(1, 0, 0))), half('Only half of the way', 'elbows', .5)), **{**WH, 'camera': (1, .1, -.35), 'gear': gear or hwall(.285), **kw})
hspu('Wall Handstand Push-Up'); hspu('Wall Handstand Push-Up Negative', sec=5.2, times=[(0, 0), (.04, 0), (.72, 1), (.78, 1), (.97, 0), (1, 0)])
cal('Freestanding Handstand Push-Up', 'fd sd.7 tr.9 tp.6 co.6', [dict(pin=arm_(.99), lean=180), dict(pin=arm_(.70), lean=170)], 3.6, LOWER, {**HS, 'el': (.5, 0, -1), 'nod': -20}, (ARCH, half('Only half of the way', 'elbows', .5)), **HSK)

# --- arm balances
CR = {'h': (.20, 0, 0), 'ha': 24, 'hr': 20, 'ap': 30, 'nod': -26, 'el': (.55, .15, -1)}; CRK = dict(arm='flat', root='pin', at=over, leg='fk', camera=(.9, .2, .7)); CRM = 'fd tr.7 co.8 fa.6 ch.4'
HEADD = W('neck', 'Head drops forward', 'neck', 'side', add(1, 1, nod=36))
cal('Crow Pose', CRM, still(dict(lean=112, bend=22, hf=132, kb=136, pin=arm_(.82)), lean=1.5), 4.0, HOLD, CR, (HEADD,), **CRK)
cal('Crane Pose', CRM, still(dict(lean=128, bend=30, hf=140, kb=138, pin=arm_(.985)), lean=1.5), 4.0, HOLD, CR, (HEADD, ELBOWS), **CRK)
cal('Elbow Lever', 'co tr.6 fd.6 lb.6 g.6 fa.6', still(dict(lean=90, bend=-4, hf=-3, pin=arm_(.72)), lean=1), 4.0, HOLD, {'h': (.15, 0, 0), 'hy': -125, 'el': (-.25, .2, -1), 'kb': 3, 'ha': 1, 'ap': 34, 'nod': -18}, (W('sag', 'Legs sink', 'hips', 'side', add(1, 1, hf=22)),), **{**CRK, 'camera': (1, .2, .5)})

# =============================================================== the bar
def post_bar(k='L', w=.78): return lambda g: (lambda y, z: (g.tube([-w, y, z], [w, y, z], .0155), [(g.beam([s * w, 0, z], [s * w, y + .06, z], .07), g.box([s * w, .025, z], [.08, .05, 1.0])) for s in (-1, 1)]))(*g.grip(k, 0)[1:])
PULLM = 'la ub.8 bi.8 rd.4 fa.6 co.4'; PB = {'bar': (H, 0), 'th': OV, 'el': (.7, -1, -.1), 'hf': -2, 'kb': 24, 'ha': 1, 'ap': 30, 'nod': -6}; PBK = dict(arm='bar', barf='w', root='pin', at='shoulders', leg='fk', rig='grip', gear=post_bar(w=.86), camera=(.45, .08, 1))
KICK = W('kick', 'Legs kick to help', 'hips', 'side', add(1, 0, hf=46, kb=30)); CHIN_ = half('Chin stays below the bar', 'elbows', .5)
AL, AT = dict(pin=(0, H - .475, 0), lean=-2), dict(pin=(-.165, H - .15, -.17), lean=-12, elR=(.4, -1, .2), nod=-12)
cal('Archer Pull-Up', PULLM, alt(AL, AT), 6.4, ALT, {**PB, 'gw': .31}, (CHIN_, KICK, TEMPO), **PBK)
TC = dict(pin=(0, H - .15, -.17), lean=-12, nod=-12)
cal('Typewriter Pull-Up', PULLM, [AL, TC, AT, TC, mirror({**PB, **AT}), TC], 7.0, [0, .18, .36, .54, .72, .86], {**PB, 'gw': .31}, (KICK, TEMPO), flow=True, **PBK)
def long_bar(g): y = g.grip('L', 0)[1]; x = g.grip('L', 0)[0]; z = g.mid(0)[2]; g.tube([x, y, z - .78], [x, y, z + .78], .0155); [(g.beam([x, 0, z + s * .78], [x, y + .06, z + s * .78], .07), g.box([x, .025, z + s * .78], [1.0, .05, .08])) for s in (-1, 1)]
cal('Commando Pull-Up', PULLM + ' ob.4', alt(dict(pin=(0, H - .60, 0)), dict(pin=(-.18, H - .25, -.02), lean=-4, side=3)), 6.0, ALT, {'hL': (0, H, .065), 'hR': (0, H, -.065), 'th': (0, 0, -1), 'el': (1, -.7, 0), 'hf': 8, 'kb': 40, 'ha': 1, 'ap': 30}, (CHIN_, KICK, TEMPO), arm='ik', hand='w', root='pin', at='shoulders', leg='fk', rig='grip', gear=long_bar, camera=(1, .08, .55))
OA = {'hL': (.13, H, 0), 'thL': OV, 'elL': (.5, -1, .2), 'hR': (-.10, H - .135, .012), 'thR': (0, .9, .5), 'elR': (.7, -1, .3), 'hf': 10, 'kb': 40, 'ha': 2, 'ap': 30, 'nod': -6}; OAK = dict(arm='ik', hand='w', soft=True, root='pin', at='shoulders', leg='fk', rig='grip', gear=post_bar(), camera=(.5, .08, 1))
cal('Assisted One-Arm Pull-Up', 'la bi.9 ub.7 fa.8 co.5', [dict(pin=(.055, H - .715, .0), lean=-2), dict(pin=(.04, H - .085, -.17), lean=-10)], 3.8, LOWER[:0] + (.05, .44, .50, .93), OA, (CHIN_, KICK, TEMPO), **OAK)
cal('One-Arm Pull-Up', 'la bi.9 ub.7 fa.9 co.6', [dict(pin=(.06, H - .735, .0), lean=-2, side=-3), dict(pin=(.05, H - .085, -.17), lean=-10)], 4.0, (.05, .44, .50, .93), {**OA, 'uR': (.35, -1, .1), 'elR': (.5, 0, -1), 'ebR': 30, 'twR': 90}, (CHIN_, KICK, TEMPO), **{**OAK, 'arm': 'fk', 'armL': 'ik'})
SWG = dict(hf=0, kb=5, ap=34, ha=1); cal('Hollow to Arch Swing', 'co la.6 hf.5 g.5 lb.5', [dict(bar=(.735, -.11), lean=15, bend=12, hf=20), dict(bar=(.735, .12), lean=-10, bend=-16, hf=-24, nod=-6)], 1.9, [0, .5], {**SWG, 'pin': (0, H, 0), 'gw': .165, 'th': OV, 'el': (1, -.7, -.1)}, (W('knees', 'Knees bend', 'knees', 'side', add(1, 1, kb=42)), W('small', 'Only the legs move', 'torso', 'side', lambda K, w: [k.update(bend=0, lean=0) for k in K])), flow=True, arm='bar', barf='sh', root='pin', at='hands', leg='fk', rig='grip', gear=rack, camera=(1, .08, .5))
cal('Front Lever Raise', FLM, [dict(lean=0, hf=0, kb=5), dict(lean=-90, hf=1, kb=3)], 4.2, (.05, .44, .52, .94), LEV, (ELBOWS, half('Only half of the way', 'hips', .5, 'side')), **LEVK)
WIPE = dict(lean=-72, bend=14, hf=152, kb=5); cal('Hanging Windshield Wipers', 'ob co hf.7 la.7 fa.4', [dict(pturn=46, twist=-28, **WIPE), dict(pturn=-46, twist=28, **WIPE)], 4.0, [(0, 0), (.06, 0), (.46, 1), (.56, 1), (.96, 0), (1, 0)], {**LEV, 'pin': hung_(.94)}, (W('knees', 'Knees bend', 'knees', 'home', add(1, 1, kb=45)), W('legs', 'Legs drop', 'hips', 'side', add(1, 1, hf=-38)), TEMPO), **{**LEVK, 'camera': (.45, .08, 1)})
# --- under a low bar
from sets.k_rows import under_bar, hang_under
under_bar('Archer Inverted Row', 'ub la.8 rd.7 bi.7 co.5', gw=.31); e = ALL[-1]; lo_, hi_ = e['spec']['keys']; e['spec'].update(keys=alt(lo_, {**hi_, 'pside': 6, 'lean': hi_['lean'] - 1}), times=ALT); e['seconds'] = 6.0; e['camera'] = (.7, .3, 1); e['wrong'] = [W('sag', 'Hips sag', 'hips', 'side', add(1, 1, hf=12, lean=4)), half('Chest stays away from the bar', 'elbows', .5), TEMPO]

# =============================================================== bands and towels, standing
SD = dict(fw=.085, fo=10, drop=.012, lean=0); TOWEL = 0xC9CED1
def between(color=BAND, w=.03): return lambda g: (g.stretch(lambda i: g.grip('L', i), lambda i: g.grip('R', i), w, color), [g.handle(k, .045, color) for k in 'LR'])
SH_ = mistakes.shrug(.045, .3); AP = [dict(u=(.10, .0, 1), el=(1, -.3, 0), eb=10), dict(u=(1, .0, .16), el=(0, -.3, -1), eb=8, sh=(0, 0, -.02))]
cal('Towel Pull-Apart', 'rd ub.9 tp.5 sd.3', AP, 3.2, REP, {**SD, 'tw': 178}, (SH_, mistakes.bent(50), TEMPO), rig='grip', gear=between(TOWEL, .05), camera=(.6, .22, 1))
cal('Band Pull-Apart', 'rd ub.9 tp.5 sd.3', AP, 3.2, REP, {**SD, 'tw': 178}, (SH_, mistakes.bent(50), TEMPO), rig='grip', gear=between(), camera=(.6, .22, 1))
def feet_bands(g): [(g.stretch(lambda i, k=k: g.sole(k, i, -.01, -.02), lambda i, k=k: g.grip(k, i), .022), g.handle(k, .045, BAND)) for k in 'LR']
cal('Band Y Raise', 'sd fd.7 tp.8 ub.6', [dict(u=(.10, -1, .22), el=(1, 0, -.3)), dict(u=(.52, .95, .42), el=(.8, -.2, -.6))], 3.4, REP, {**SD, 'eb': 8, 'tw': 92}, (SH_, mistakes.arch(-20, .2), TEMPO), rig='grip', gear=feet_bands, camera=(.6, .2, 1))
cal('Band Side Triceps Extension', 'tr rd.4 sd.4', [dict(eb=128), dict(eb=8)], 3.0, REP, {**SD, 'u': (1, -.03, .16), 'el': (.05, .0, -1), 'tw': 178}, (W('drop', 'Elbows drop', 'elbows', 'front', add(1, .8, u=(0, -.5, 0))), half('Arms do not straighten', 'elbows', .5), TEMPO), rig='grip', gear=between(), camera=(.5, .2, 1))
def feet_row(g): g.mat(-.45, 1.1); [(g.stretch(lambda i, k=k: g.sole(k, i, .004, .0), lambda i, k=k: g.grip(k, i), .022), g.handle(k, .045, BAND)) for k in 'LR']
SITL = dict(hf=90, kb=6, ap=-6, ha=3)
cal('Band Seated Row', 'ub la.9 bi.7 rd.6', [dict(h=(-.06, -.24, .50), lean=3), dict(h=(.015, -.27, .07), lean=-6, sh=(0, -.01, -.025))], 3.0, REP, {**SITL, 'hip': (0, .114, 0), 'th': (0, 1, .1), 'el': (.25, -.3, -1)}, (mistakes.slouch(24), mistakes.swing(-16, 8), SH_), root='fix', leg='fk', lf='w', arm='ik', rig='grip', gear=feet_row, camera=(1, .22, .6))
def towel_feet(k='L'): return lambda g: (g.stretch(lambda i: g.grip('L', i), lambda i: g.grip('R', i), .05, TOWEL), [g.handle(q, .045, TOWEL) for q in 'LR'])
cal('Towel Squat Row', 'q g.9 ub.8 la.6 bi.5', [dict(drop=.01, lean=4, h=(-.02, -.02, .55)), dict(drop=.215, lean=26, h=(.03, -.20, .14), sh=(0, 0, -.02))], 3.6, REP, {'fw': .10, 'fo': 14, 'kn': (.35, 0, 1), 'th': (-1, 0, 0), 'el': (.7, -.5, -1)}, (mistakes.knees(), mistakes.back(26, 0), TEMPO), root='bal', arm='ik', rig='grip', gear=towel_feet(), camera=(.8, .2, 1))
cal('Towel Bent-Over Row', 'ub la.9 rd.7 bi.6 lb.4', [dict(h=(-.02, -.56, .08)), dict(h=(.03, -.22, .02), sh=(0, 0, -.02))], 3.2, REP, {'fw': .085, 'fo': 8, 'drop': .05, 'lean': 50, 'nod': -12, 'th': (-1, 0, 0), 'el': (.5, .3, -1)}, (mistakes.back(28, 1.), SH_, half('Elbows stop too early', 'elbows', .5)), root='bal', arm='ik', rig='grip', gear=towel_feet(), camera=(1, .2, .6))

# =============================================================== push-ups
PUM = 'ch tr.8 fd.8 co.5'; PL_ = dict(kb=3, ha=2, hf=0, nod=-10); FEET_ = [('foot', 'lean', None, 0)]; SAG_ = W('sag', 'Hips sag', 'hips', 'side', add(1, 1, lean=-9, hf=-17)); PIK_ = W('pike', 'Hips are too high', 'hips', 'side', add(1, 1, lean=11, hf=22))
LK = dict(arm='flat', root='pin', at=tall, leg='fk', ground=FEET_, camera=(1, .2, .4))
cal('Planche Lean', 'fd ch.6 co.8 tr.5 bi.4', [dict(pin=arm_(.99, .20)), dict(pin=arm_(.99, .25))], 4.0, HOLD, {**PL_, 'h': (.21, 0, 0), 'hy': -35, 'el': (.5, 0, -1), 'lean': 79, 'ap': 24, 'sh': (0, 0, .02)}, (SAG_, PIK_, W('bent', 'Elbows bend', 'elbows', 'side', add(1, 1, pin=(0, -.08, 0)))), **LK)
cal('Pseudo Planche Push-Up', 'fd ch.9 tr.8 co.6', [dict(pin=arm_(.99, .17), lean=79, ap=12), dict(pin=arm_(.60, .22), lean=92, ap=24)], 3.2, LOWER, {**PL_, 'h': (.23, 0, 0), 'hy': -100, 'el': (.45, .2, -1)}, (SAG_, PIK_, half('Only half of the way', 'elbows', .5)), **LK)
TZ = -.27 - 1.355
cal('Tiger Bend Push-Up', 'tr fd.7 ch.6 co.6', [dict(lean=79, ap=-12 + 0, el=(.15, -.2, -1)), dict(lean=87.2, ap=-20, el=(.12, -1, -.5))], 3.6, LOWER, {**PL_, 'h': (.19, 0, 0), 'pin': (0, 0, TZ)}, (SAG_, PIK_, W('flare', 'Elbows flare out', 'elbows', 'high', mistakes.put(.9, .3, el=(1, -.3, -.2)))), arm='flat', root='pin', at='tips', leg='fk', camera=(1, .2, .4))
HP = {'h': (.23, 0, .085), 'el': (.6, .3, -.8), 'fw': .075, 'fo': 2, 'fp': 48, 'fz': -.98, 'kn': (.05, -.2, 1)}
cal('Hindu Push-Up', 'fd ch.9 tr.9 co.6 lb.5', [dict(lean=132, hip=(0, .858, -.43), nod=-10), dict(lean=122, hip=(0, .66, -.33), nod=-20), dict(lean=94, hip=(0, .33, -.22), nod=-16), dict(lean=66, bend=-22, hip=(0, .215, -.17), nod=-10), dict(lean=58, bend=-34, hip=(0, .205, -.15), nod=-10), dict(lean=100, bend=-4, hip=(0, .55, -.28), nod=-10)], 4.8, [0, .17, .34, .48, .62, .82], HP, (W('flare', 'Elbows flare out', 'elbows', 'high', mistakes.put(.9, .3, el=(1, .1, 0))), TEMPO), root='fix', arm='flat', flow=True, camera=(1, .22, .4))
ONEA = {'hL': (.06, 0, 0), 'hyL': 0, 'elL': (.55, -1, -.25), 'uR': (.42, -1, -.42), 'elR': (1, .1, -.5), 'ebR': 96, 'twR': 110, 'kb': 3, 'ha': 17, 'nod': -10}
from sets.g_push import bench_x
def one_push(name, hy=0, gear=None, lo=.60):
    cal(name, 'ch tr.9 fd.8 co.8 ob.6', [dict(pin=arm_(.985, .0, .10), lean=72 if not hy else 54, ap=12), dict(pin=arm_(lo, .03, .08), lean=86 if not hy else 66, ap=18)], 3.6, LOWER, {**ONEA, 'hL': (.06, hy, 0)}, (W('twist', 'Trunk turns with the arm', 'torso', 'home', add(1, .3, twist=-20)), SAG_, half('Only half of the way', 'elbows', .5)), arm='fk', armL='flat', af='c', root='pin', at=one_arm, leg='fk', ground=FEET_, gear=gear, camera=(.9, .3, .6))
def one_arm(f, w, M_, pose): at, q, _ = pose['hands']['L']; sh = w['shoulderL']; return V((w['shoulderL'] + w['shoulderR'])[0] / 2, A_ * np.linalg.norm(at - q(unit(at - sh)) @ f.b.grip['L'] - sh) / f.b.arm * f.S, sh[2])
one_push('One-Arm Push-Up'); one_push('Incline One-Arm Push-Up', .44, bench_x(.44))
def blocks(g): hwall(.285)(g); [g.box([g.grip(k, 0)[0], .07, .03], [.20, .14, .30], WOOD, .012) for k in 'LR']
hspu('Deficit Handstand Push-Up', hands=(.235, .14, 0), lo=.52, gear=blocks)
cal('Plank Shoulder Taps', 'co fd.6 ob.7 tr.4', alt(dict(), dict(flL=0, hL=(-.28, -.06, .05), thL=(0, .2, 1), elL=(.6, -1, .1), side=0, pside=0)), 4.6, ALT, {**PL_, 'ha': 7, 'fl': 1, 'hw': (.19, 0, 0), 'hy': 0, 'th': (0, .2, 1), 'el': (.6, .1, -.8), 'lean': 76.5, 'ap': -12, 'pin': (0, 0, -1.37)}, (W('twist', 'Hips turn with the arm', 'hips', 'home', add(1, 0, pturn=18)), SAG_, PIK_), arm='mix', palm=True, rig='palm-bend', root='pin', at='tips', leg='fk', gear=matf(-1.6, .35), camera=(.8, .25, .9))

# --- into the handstand
cal('Handstand Kick-Up', HSM + ' h.4', [dict(lean=122, bend=6, hfL=112, kbL=22, apL=0, hfR=34, kbR=6, pin=arm_(.98, -.10)), dict(lean=158, hfL=62, kbL=34, hfR=2, kbR=4, pin=arm_(.99, -.03)), dict(lean=179, pin=arm_(.99, 0)), dict(lean=179, pin=arm_(.99, 0)), dict(lean=158, hfL=56, kbL=20, hfR=2, kbR=4, pin=arm_(.99, -.03))], 4.4, [0, .22, .40, .62, .82], HS, (ARCH, W('bent', 'Elbows bend', 'elbows', 'side', add(1, 1, pin=(0, -.08, 0)))), flow=True, ground=[('footL', 'hfL', None, 0, [0])], **{k: v for k, v in WH.items()})
def press_hs(name, ha): cal(name, HSM + ' hf.5', [dict(lean=142, bend=26, hf=142, ap=0, pin=arm_(.99)), dict(lean=160, bend=12, hf=92, ha=ha, pin=arm_(.99)), dict(lean=179, pin=arm_(.99)), dict(lean=179, pin=arm_(.99)), dict(lean=160, bend=12, hf=92, ha=ha, pin=arm_(.99))], 6.0, [0, .26, .46, .60, .80], HS, (ELBOWS, TEMPO), flow=True, **HSK)
press_hs('Pike Press to Handstand', 2); press_hs('Straddle Press to Handstand', 58)

# =============================================================== legs, bridge, core
from sets.b_lunge import ONE_
def ank(hf, kb, x=.10): a, b = np.radians(hf), np.radians(hf - kb); return (x, -.425 * np.cos(a) - .40 * np.cos(b), .425 * np.sin(a) + .40 * np.sin(b))
cal('Shrimp Squat', 'q g.9 ca.4 co.4', [dict(drop=.01, lean=6, hfL=-4, kbL=128, u=(.14, -.25, 1), eb=14), dict(drop=.252, lean=42, hfL=-10, kbL=126, u=(.10, .05, 1), eb=8)], 4.2, LOWER, {**ONE_, 'apL': 30, 'haL': 0, 'el': (.9, -.5, 0), 'tw': 95}, (W('knees', 'Knee caves in', 'knees', 'front', add(1, .1, kn=(-.5, 0, 0))), half('Not deep enough', 'hips', .55, 'side'), TEMPO), legL='fk', lf='w', root='balx', stand='R', arm='fk', rig='palm', camera=(-.9, .18, .8))
from sets.d_hinge import bridge
MARCH = dict(fyL=.50, fzL=-.26, fpL=6)
cal('Glute Bridge March', 'g h.7 co.7 hf.5', alt(down_(27), {**down_(27), **MARCH}), 4.4, ALT, {**BRIDGE, **PALMS}, (W('sag', 'Hips drop', 'hips', 'side', add(1, 0, lean=10)), W('side', 'Hips tip to one side', 'hips', 'front', lambda K, w: [k.update(pside=float(k['pside']) + (9 if float(k['fyL']) > .1 else -9 if float(k['fyR']) > .1 else 0)) for k in K]), TEMPO), rig='palm-flat', gear=matf(-1.45, .3), **{k: v for k, v in ONBACK.items()})
cal('Lying Windshield Wipers', 'ob co hf.6', [dict(haL=52, haR=-52, pturn=26, twist=-26), dict(haL=-52, haR=52, pturn=-26, twist=26)], 4.0, [(0, 0), (.06, 0), (.46, 1), (.56, 1), (.96, 0), (1, 0)], {'lean': -90, 'nod': 4, 'hf': 176, 'kb': 6, 'ap': 20, 'u': (1, .05, -.10), 'el': (0, -.2, -1), 'eb': 6, 'tw': 176, 'hip': (0, 0, 0)}, (W('knees', 'Knees bend', 'knees', 'home', add(1, 1, kb=45)), TEMPO), root='rest', on=('chest',), leg='fk', lf='w', af='c', rig='palm', gear=matf(-1.0, .5), camera=(.5, .35, 1))
from sets.m_core import sidep, UPARM, SP
sidep('Side Plank Rotation', 'ob co.9 ab.5 fd.4', [dict(uR=(.0, 1, .02), twist=0), dict(uR=(-.35, -.55, .25), ebR=20, twist=42, look=8)], 4.2, REP, dict(elR=(1, 0, -.2), ebR=5, twR=90)); ALL[-1]['wrong'] = [W('sag', 'Hips drop', 'hips', 'front', add(1, 1, side=16, pside=-9, haL=0)), half('Not far enough', 'torso', .5), TEMPO]
from sets.e_glutes import SUP
cal('Superman Swimmers', 'lb g.8 ub.6 rd.5 h.4', [dict(uL=(.20, 1, -.42), uR=(.20, 1, .02), hfR=-22, hfL=-8), dict(uL=(.20, 1, .02), uR=(.20, 1, -.42), hfR=-8, hfL=-22)], 1.5, [0, .5], {**SUP, 'bend': -17, 'nod': -8}, (W('neck', 'Head is thrown back', 'neck', 'side', add(1, 1, nod=-34)), TEMPO), flow=True, root='rest', on=('pelvis', 'chest', 'thigh'), leg='fk', af='c', rig='palm', camera=(1, .28, .5), gear=matf(-1.0, 1.15))

# =============================================================== stretches and mobility
from sets.q_mobility import SLOW, BY, LYB, LYW, SITF
from sets.d_hinge import PALMS
LOWB = W('round', 'Lower back rounds', 'back', 'side', add(0, 1, bend=26)); ARCHB = W('arch', 'Lower back arches', 'back', 'side', add(.3, 1, bend=-16, lean=8)); HALF = lambda where='hips': half('Not far enough', where, .5, 'side')
ST = dict(fw=.060, fo=6, drop=.008, lean=0)
def st(name, m, a, b, base, wrong, sec=6.0, times=SLOW, **kw): cal(name, m, [a, b], sec, times, base, wrong, **{'rig': 'palm', 'camera': (.8, .2, 1), **kw})
cal('Scapular Push-Up', 'tp ub.9 ch.4 co.5', [dict(pin=arm_(.975), sh=(0, 0, -.035)), dict(pin=arm_(.975, 0), sh=(0, 0, .045))], 3.2, REP, {**PL_, 'h': (.20, 0, 0), 'hy': -10, 'el': (.5, 0, -1), 'lean': 76, 'ap': 12}, (SAG_, W('bent', 'Elbows bend', 'elbows', 'side', add(0, 1, pin=(0, -.10, 0))), TEMPO), **LK)
# a post at the side: one hand holds it, the hips go the other way
def post(g): x, y, z = g.grip('L', 0); g.tube([x, 0, z], [x, 2.15, z], .022); g.box([x, .02, z], [.36, .04, .36])
st('Standing Lat Stretch', 'la ob.7 ub.4', dict(hip=(0, 0, 0), lean=4), dict(hip=(0, 0, -.25), lean=66, bend=6, drop=.045, nod=8), {**ST, 'hL': (.03, 1.10, .62), 'hR': (.03, 1.22, .62), 'th': (0, 1, 0), 'el': (.8, -.5, 0)}, (HALF(), W('knees', 'Knees bend', 'knees', 'side', add(0, 1, drop=.10))), root='high', arm='ik', hand='w', soft=True, rig='grip', gear=post, camera=(1, .18, .6))
# lying on the back, the hands on the belly
cal('Deep Breathing', 'co', [dict(bend=2, sh=(0, 0, 0)), dict(bend=-7, sh=(0, .016, .016))], 8.0, [(0, 0), (.04, 0), (.34, 1), (.52, 1), (.96, 0), (1, 0)], {**LYB, 'hf': 140, 'kb': 100, 'ap': -4, 'ha': 5, 'hip': (0, 0, 0), 'u': (.36, -1, .03), 'el': (1, -.1, -.1), 'eb': 84, 'tw': 120}, (W('shrug', 'Shoulders rise to the ears', 'shoulders', 'high', add(0, 1, sh=(0, .05, 0))), TEMPO), **LYW)
# one arm behind the head, the other hand on the elbow
TRI = dict(uL=(.12, 1, -.10), elL=(.1, 1, .3), ebL=134, twL=90, uR=(-.05, 1, -.02), elR=(1, .25, .1), ebR=96, twR=60)
st('Overhead Triceps Stretch', 'tr la.5', dict(uL=(.30, 1, .05), ebL=120, uR=(.10, 1, .0)), dict(side=-5), {**ST, **TRI}, (W('neck', 'Head is pushed forward', 'neck', 'side', add(0, 1, nod=32)), W('arch', 'Lower back arches', 'back', 'side', add(0, 1, bend=-20, lean=8))), camera=(.3, .2, -1))
# circles of the hips, both feet on the floor
cal('Standing Hip Circles', 'hf g.7 co.6 lb.5', [dict(hip=(0, 0, .085), lean=-13, drop=.012), dict(hip=(.085, 0, 0), side=12, drop=.012), dict(hip=(0, 0, -.095), lean=20, drop=.016), dict(hip=(-.085, 0, 0), side=-12, drop=.012)], 3.6, [0, .25, .5, .75], {**ST, 'fw': .115, 'fo': 10, **HIPS}, (W('small', 'Circles are too small', 'hips', 'home', lambda K, w: [k.update(hip=np.array(k['hip']) * .35, lean=k.get('lean', 0) * .35, side=k.get('side', 0) * .35) for k in K]), TEMPO), flow=True, root='high', rig='palm', camera=(.6, .25, 1))
# the heel to the glute
QS = {**ONE_, 'haL': 0, 'apL': 34, 'thL': (-.3, 1, .2), 'elL': (.5, 0, -1), 'uR': (.9, -.5, .25), 'elR': (0, -.4, -1), 'ebR': 14, 'twR': 100}
st('Standing Quad Stretch', 'q hf.6', dict(hfL=2, kbL=142, hL=(.13, -.07, -.27)), dict(hfL=-8, kbL=150, hL=(.13, -.045, -.25)), {**QS, 'drop': .008, 'lean': 2}, (W('arch', 'Lower back arches', 'back', 'side', add(0, 1, bend=-18, lean=12)), W('knee', 'Knee drifts out', 'knees', 'front', add(1, 1, haL=26))), legL='fk', lf='w', root='balx', stand='R', arm='fk', armL='ik', hand='hip', soft=True, rig='palm', camera=(.9, .2, .6))
# the heel on a box
BOXH = .44
def heel_box(g): q = g.sole('L', 0); h = BOXH * g.S; g.box([q[0], h / 2, q[2] + .02], [.42, h, .36], WOOD, .012)
st('Standing Hamstring Stretch', 'h ca.5 g.4', dict(lean=10, hL=(.10, .84, .24), hR=(.0, .85, .24)), dict(lean=54, bend=6, nod=-14, hL=(.10, .68, .52), hR=(.0, .69, .52)), {'fwR': .05, 'foR': 6, 'knR': (.05, 0, 1), 'fwL': .05, 'foL': 2, 'fyL': BOXH, 'fzL': .78, 'fpL': -28, 'knL': (.05, 1, .2), 'drop': .010, 'hip': (0, 0, -.02), 'th': (-.6, .1, 1), 'el': (.8, 0, -.6)}, (LOWB, HALF()), root='high', arm='ik', hand='w', soft=True, gear=heel_box, camera=(1, .2, .5))
# from standing to the plank on the hands
IW = lambda z, L=0, R=0: dict(hwL=(.19, L, z), hwR=(.19, R, z))
cal('Inchworm', 'co h.8 fd.7 ca.4', [dict(hip=(0, .905, -.03), lean=10, fl=0, h=(.08, -.56, .05), nod=0), dict(hip=(0, .890, -.10), lean=134, bend=30, fl=1, **IW(.17)), dict(hip=(0, .855, .12), lean=132, bend=6, fl=1, hwL=(.19, 0, .48), hwR=(.19, 0, .30), fp=24), dict(hip=(0, .70, .50), lean=110, fl=1, hwL=(.19, 0, .74), hwR=(.19, 0, .98), fp=46), dict(hip=(0, .43, .86), lean=79, fl=1, **IW(1.33), fp=62), dict(hip=(0, .43, .86), lean=79, fl=1, **IW(1.33), fp=62), dict(hip=(0, .70, .50), lean=110, fl=1, hwL=(.19, 0, .98), hwR=(.19, 0, .74), fp=46), dict(hip=(0, .855, .12), lean=132, bend=6, fl=1, hwL=(.19, 0, .30), hwR=(.19, 0, .48), fp=24), dict(hip=(0, .890, -.10), lean=134, bend=30, fl=1, **IW(.17))], 8.0, [0, .14, .25, .36, .47, .55, .66, .77, .88], {'fw': .07, 'fo': 4, 'fp': 0, 'kn': (.05, 0, 1), 'th': (0, .2, 1), 'el': (.6, .1, -.8), 'hw': (.19, 0, .2), 'nod': -6}, (W('knees', 'Knees bend', 'knees', 'side', lambda K, w: [k.update(hip=np.array(k['hip']) - V(0, .09, 0)) for k in K[1:4] + K[6:]]), TEMPO), flow=True, root='fix', arm='mix', palm=True, rig='palm-bend', fast=True, camera=(1, .2, .35))
# sitting on the floor
SITM = dict(root='fix', leg='fk', lf='w', rig='palm', gear=matf(-.55, 1.15), camera=(1, .2, .4)); SITB = dict(hip=(0, .112, 0), hf=90, kb=4, ap=-4, ha=2)
def sitfold(name, m, a, b): cal(name, m, [a, b], 6.0, SLOW, {**SITB, 'th': (-.7, .3, 1), 'el': (.9, .1, -.4)}, (W('knees', 'Knees bend', 'knees', 'side', add(1, 1, hf=18, kb=34)), W('neck', 'Head is pulled down', 'neck', 'side', add(0, 1, nod=34))), arm='ik', hand='w', soft=True, **SITM)
sitfold('Seated Forward Fold', 'h lb.6 ca.5', dict(lean=6, h=(.10, .25, .42)), dict(lean=42, bend=30, nod=0, h=(.075, .20, .86)))
CP = dict(pin=(0, .056, 0), h=(.17, 0, .62), ap=86, ha=9, hy=0, el=(.8, .1, -.6))
cal('Childs Pose', 'la lb.7 g.4', [dict(lean=88, bend=8, hf=36, kb=126, nod=2), dict(lean=82, bend=18, hf=60, kb=150, nod=10)], 6.0, SLOW, CP, (W('hips', 'Hips stay high', 'hips', 'side', add(0, 1, hf=-26, kb=-32)),), **{**FOURS, 'at': 'knees'}, lf='w', rig='palm-bend', gear=matf(-.75, 1.1))
# the hands on the wall, the back heel down
def wall_f(g): z = max(g.grip('L', 0)[2], g.grip('R', 0)[2]) + .03; g.box([0, 1.1, z + .03], [1.3, 2.2, .06], 0xDDE2E6, .01)
st('Standing Calf Stretch', 'ca', dict(u=(.10, -.10, 1), eb=12, wr=-74, pin=(0, 1.27, .62), lean=8), dict(u=(.16, -.42, 1), eb=58, wr=-56, pin=(0, 1.27, .62), lean=10), {'fw': .06, 'fo': 2, 'fzR': .16, 'fzL': -.44, 'knR': (.05, 0, 1), 'knL': (.02, 0, 1), 'el': (.45, -1, 0), 'tw': 178}, (W('heel', 'Back heel comes up', 'feet', 'side', add(1, 1, fpL=26)), W('hips', 'Hips stay back', 'hips', 'side', add(0, 1, lean=26))), root='pin', at='hands', arm='fk', af='w', rig='palm-bend', gear=wall_f, camera=(1, .18, .3))
# the hands on the floor behind, the trunk leans back
cal('Seated Lean-Back Stretch', 'co ch.6 fd.6 lb.4', [dict(lean=-8, h=(.22, 0, -.34)), dict(lean=-34, bend=-8, nod=-6, h=(.22, 0, -.34))], 6.0, SLOW, {**SITB, 'hy': -170, 'el': (.5, 0, -1)}, (W('shrug', 'Shoulders sink to the ears', 'shoulders', 'side', add(1, 1, sh=(0, .055, 0))), W('round', 'Back rounds', 'back', 'side', add(0, 1, bend=26))), arm='flat', **{**SITM, 'rig': 'palm-bend'})
# one ankle over the other thigh
cal('Seated Figure Four Stretch', 'g h.4', [dict(lean=-22, bend=4), dict(lean=-4, bend=0, hip=(0, .112, .025))], 6.0, SLOW, {'hip': (0, .112, 0), 'ftL': (.11, 0, .46), 'knL': (.05, 1, .2), 'ftR': (.03, .285, .31), 'knR': (1, .25, .25), 'ap': 0, 'fw': .08, 'h': (.24, 0, -.34), 'hy': -165, 'el': (.5, 0, -1)}, (W('round', 'Back rounds', 'back', 'side', add(0, 1, bend=28)),), root='fix', leg='follow', arm='flat', rig='palm-bend', gear=matf(-.75, .9), camera=(-.8, .28, 1))

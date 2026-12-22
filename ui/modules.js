"use strict";
// Modules are chosen in flight: eight families of nine. Within a family the
// first four are common, the next three uncommon, the last two rare and
// rule-changing. Every module is carried once.
const families = [
  ["화염", "#ff7a3c"],
  ["냉각", "#7fd8ff"],
  ["전격", "#ffe04a"],
  ["추적", "#ff9d4a"],
  ["관통", "#e9eefc"],
  ["폭발", "#ff5a4a"],
  ["방어", "#6aa5ff"],
  ["기동", "#4fe8d0"],
];
const modules = [
  ["점화탄", "명중한 적이 2초간 불탄다"],
  ["잔불 신관", "불타는 적을 격추하면 폭발하며 주변을 태운다"],
  ["열파", "6초마다 열기가 퍼져 적탄을 지우고 적을 태운다"],
  ["달궈진 포신", "벌겋게 달군 큰 탄이 함께 나가 적을 꿰뚫고 태운다"],
  ["네이팜", "격추 지점에 불바다가 남는다"],
  ["발화점", "불타는 적을 열 번 맞히면 불길이 폭발한다"],
  ["들불", "불이 가까운 적에게 옮겨붙는다"],
  ["태양의 심장", "작은 태양이 기체를 돌며 적을 태우고 적탄을 녹인다"],
  ["불사조의 핵", "격추되면 한 번, 불길 속에서 되살아난다"],

  ["서리탄", "명중한 적이 1초간 느려진다"],
  ["냉각 노심", "느려진 적을 여덟 번 맞힐 때마다 얼음 창이 꿰뚫고 나간다"],
  ["얼음 파편", "느려진 적을 격추하면 얼음 조각 여덟 개가 튄다"],
  ["냉기 배출구", "5초마다 주변의 적과 적탄이 느려진다"],
  ["절대영도", "느려진 적을 열두 번 맞히면 1.5초 얼어붙는다"],
  ["눈보라", "궁극기를 쓰면 5초간 모든 적이 느려진다"],
  ["얼음 거울", "8초마다 적탄 하나를 되쏜다"],
  ["시간 서리", "내 주변에서 적탄이 절반 속도로 난다"],
  ["빙하기", "모든 적이 늘 느리다. 대신 연사 −15%"],

  ["전도탄", "명중 열 번마다 번개가 적 둘에게 튄다"],
  ["정전기", "적탄을 스치면 가까운 적이 감전된다"],
  ["과전압", "번개 피해 +50%, 번개가 한 명 더 때린다"],
  ["축전지", "격추마다 궁극기 2% 추가 충전"],
  ["벼락", "4초마다 가장 강한 적에게 벼락이 떨어진다"],
  ["전자기 펄스", "아이템을 먹으면 주변 적탄이 사라진다"],
  ["테슬라 그물", "1.5초마다 가까운 적 셋을 감전시킨다"],
  ["폭풍의 눈", "번개가 칠 때마다 번개 피해 +4%, 최대 두 배"],
  ["초전도 엔진", "궁극기가 두 배로 빨리 차고, 쓰면 모든 적에게 벼락"],

  ["유도 장치", "주무기 탄이 적 쪽으로 살짝 휜다"],
  ["미사일 포드", "2초마다 추적 미사일 두 발"],
  ["표적 지시기", "가장 강한 적에게 표식을 붙인다. 표식에 피해 +30%"],
  ["사냥개", "격추하면 추적탄 한 발이 다음 적을 쫓는다"],
  ["윙 드론", "드론 두 기가 함께 쏜다"],
  ["재추적", "추적탄이 적을 맞히고도 다음 적을 한 번 더 쫓는다"],
  ["벌집", "8초마다 미사일 여덟 발을 쏟아낸다"],
  ["여왕벌의 알", "추적탄이 맞을 때 넷 중 한 번은 새 미사일이 태어난다"],
  ["자동 조종", "주무기 탄이 모두 적을 쫓는다. 대신 피해 −15%"],

  ["철갑탄", "중형 이상 적을 여섯 번 맞힐 때마다 장갑이 터져 파편이 튄다"],
  ["레일 사격", "명중 스물다섯 번마다 관통 레일 한 발"],
  ["집중 조준", "한 적을 열네 번 맞힐 때마다 급소가 터진다"],
  ["장갑 균열", "계속 때린 적은 피해를 최대 30% 더 받는다"],
  ["쌍발 총열", "주무기가 네 번째마다 연달아 쏜다"],
  ["유령탄", "주무기 탄이 적 하나를 뚫고 지나간다"],
  ["심판의 창", "멀쩡한 적을 처음 때리면 하늘에서 창이 꽂힌다"],
  ["유리 대포", "모든 피해 +70%. 대신 최대 내구도 −2"],
  ["일점 집중", "보조무기가 멈추고 주무기 피해 +130%"],

  ["고폭탄", "명중 열두 번마다 폭발"],
  ["유폭", "격추된 적이 폭발한다"],
  ["집속탄", "폭발마다 파편 네 개가 튄다"],
  ["대용량 화약", "폭발 범위 +30%, 폭발 피해 +20%"],
  ["지연 신관", "3초마다 가장 강한 적에게 폭탄이 꽂힌다"],
  ["융단 투하", "5초마다 앞으로 폭탄 다섯 발을 떨군다"],
  ["충격파", "궁극기를 쓰면 충격파가 세 번 퍼진다"],
  ["노심 융해", "서른 기를 격추할 때마다 온 화면이 폭발한다"],
  ["연쇄 반응", "폭발로 격추하면 거기서 또 폭발한다"],

  ["보호막 발생기", "20초마다 보호막 한 겹"],
  ["장갑판", "최대 내구도 +1. 맞으면 둘레의 적탄이 모두 사라진다"],
  ["요격기", "1초마다 가까운 적탄 하나를 떨군다"],
  ["현장 수리", "마흔 기를 격추할 때마다 내구도 1 회복"],
  ["응수", "맞으면 추적 미사일 열 발로 되갚는다"],
  ["에너지 장막", "궁극기를 쓰면 보호막 두 겹"],
  ["예비 장갑", "맞은 뒤 무적 시간이 두 배"],
  ["불굴", "내구도가 1이면 피해 +60%, 10초마다 보호막"],
  ["반사판", "6초마다 2초 동안 적탄을 되쏜다"],

  ["스침 발전", "적탄을 스치면 궁극기가 더 찬다"],
  ["잔상", "움직이면 뒤에 남은 잔상이 함께 쏜다"],
  ["애프터버너", "더 빨리 난다. 지나간 자리의 불꽃이 앞으로 밀려가며 적을 태운다"],
  ["자석", "아이템을 두 배 멀리서 끌어온다. 먹으면 잠깐 연사 +30%"],
  ["칼바람", "적탄을 스치면 바람 칼날이 날아간다"],
  ["위상 이동", "적탄을 스무 번 스치면 1.5초 무적"],
  ["역류", "연속 격추 10마다 피해 +8%, 최대 +64%"],
  ["무희", "적탄을 스칠 때마다 피해 +3%, 최대 +60%. 맞으면 사라진다"],
  ["시간의 틈", "12초에 한 번, 맞는 순간 시간이 느려지며 빗나간다"],
];
const COMMON = 0,
  UNCOMMON = 1,
  RARE = 2;
const rarity = (id) => (id >= 72 ? COMMON : id % 9 < 4 ? COMMON : id % 9 < 7 ? UNCOMMON : RARE);
const familyOf = (id) => floor(id / 9);
// Set bonuses at 2, 4 and 6 modules of one family.
const setTexts = [
  ["불의 피해 +50%", "4초마다 앞으로 불길이 번진다", "불타는 적이 2초마다 폭발한다"],
  ["둔화가 더 세고 오래간다", "느려진 적에게 피해 +30%", "6초마다 온 화면이 1초 얼어붙는다"],
  ["번개가 한 명 더 때린다", "번개에 맞은 적이 잠깐 멈춘다", "1초마다 어딘가에 벼락이 떨어진다"],
  ["추적탄 피해 +30%", "3초마다 추적 미사일 네 발", "미사일이 두 배로 나간다"],
  ["주무기 탄 네 발에 한 발이 적을 뚫는다", "중형 이상 적에게 피해 +25%", "2초마다 관통 레일 세 줄기"],
  ["폭발 범위 +25%", "6초마다 가장 강한 적에게 큰 폭발", "모든 폭발이 한 번 더 터진다"],
  ["최대 내구도 +1", "15초마다 보호막 한 겹", "보호막이 있는 동안 피해 +40%"],
  ["스침 거리 +40%", "세 번 스칠 때마다 주변 적탄이 사라진다", "스치면 2초간 연사 +30%"],
];
// Small tuning cards fill an offer when few modules are left.
const tuning = [
  ["출력 조정", "모든 피해 +6%"],
  ["장전 조정", "연사 +5%"],
  ["보조 조정", "보조무기 속도 +10%"],
  ["충전 조정", "궁극기 충전 +12%"],
  ["긴급 수리", "내구도 2 회복"],
];

// Fusions: two modules that turn into something more when carried together.
// [first, second, trigger, its number, effect, strength, pieces, name, English]
const fusionTriggers = [
  "명중 {n}번마다",
  "{n}기를 격추할 때마다",
  "적탄을 {n}번 스칠 때마다",
  "{n}초마다",
  "궁극기를 쓰면",
  "맞으면",
  "아이템을 먹으면",
  "불타는 적을 격추하면",
  "느려진 적을 격추하면",
];
const fusions = [
  [0, 9, 0, 20, 10, 1.7, 0, "수증기 폭발", "Steam Burst"],
  [5, 13, 8, 1, 10, 1.1, 0, "온도 충격", "Temperature Shock"],
  [2, 12, 3, 5, 3, 2, 0, "사막의 밤", "Desert Night"],
  [0, 18, 0, 18, 16, 1.4, 3, "플라스마 탄", "Plasma Rounds"],
  [4, 22, 3, 5, 24, 3, 4, "불벼락", "Firebolt"],
  [7, 25, 3, 4, 24, 4, 7, "태양 폭풍", "Solar Storm"],
  [0, 28, 3, 3, 0, 2.2, 4, "소이 미사일", "Incendiary Missiles"],
  [1, 30, 7, 1, 9, 0.9, 0, "지옥의 사냥개", "Hellhounds"],
  [3, 37, 0, 24, 17, 2, 0, "용융 레일", "Molten Rail"],
  [5, 36, 0, 30, 13, 2.2, 0, "용접 불꽃", "Cutting Torch"],
  [1, 46, 7, 1, 7, 1, 0, "연쇄 화재", "Chain Fire"],
  [4, 50, 3, 5, 7, 2.6, 0, "네이팜 융단", "Napalm Run"],
  [8, 53, 5, 1, 24, 7, 9, "불사조의 분노", "Phoenix Wrath"],
  [2, 54, 3, 7, 12, 4.5, 0, "열 방벽", "Heat Wall"],
  [8, 61, 5, 1, 23, 1, 420, "꺼지지 않는 불", "Undying Flame"],
  [6, 65, 2, 5, 13, 1.6, 0, "불의 궤적", "Trail of Fire"],
  [3, 64, 3, 4, 7, 1.8, 0, "아지랑이", "Heat Haze"],
  [9, 18, 0, 18, 8, 1.4, 0, "초전도탄", "Superconducting Rounds"],
  [10, 24, 8, 1, 16, 0.8, 2, "얼음 전지", "Ice Cell"],
  [16, 26, 4, 1, 22, 1, 200, "멈춘 번개", "Still Lightning"],
  [9, 28, 3, 3, 3, 1.5, 0, "서리 미사일", "Frost Missiles"],
  [11, 33, 8, 1, 0, 0.9, 2, "얼어붙은 벌집", "Frozen Hive"],
  [11, 41, 0, 22, 1, 1.9, 8, "고드름", "Icicles"],
  [13, 42, 0, 30, 4, 2.4, 0, "얼음 송곳", "Ice Pick"],
  [11, 45, 0, 26, 3, 1.8, 0, "서리 유탄", "Frost Grenade"],
  [14, 51, 4, 1, 24, 6, 10, "눈사태", "Avalanche"],
  [15, 54, 3, 12, 19, 1, 0, "얼음 요새", "Ice Fortress"],
  [17, 62, 3, 6, 2, 2.6, 0, "거울 호수", "Mirror Lake"],
  [12, 67, 2, 4, 3, 1.2, 0, "북풍", "North Wind"],
  [16, 71, 2, 15, 22, 1, 70, "멈춘 시계", "Stopped Clock"],
  [18, 27, 0, 20, 16, 1.5, 4, "번개 유도", "Guided Thunder"],
  [22, 29, 3, 5, 4, 2.8, 0, "천벌의 표식", "Marked for Thunder"],
  [20, 37, 0, 22, 17, 1.9, 0, "전자기 가속포", "Coilgun"],
  [25, 44, 0, 40, 14, 3.6, 0, "단일 방전", "Single Discharge"],
  [18, 45, 0, 24, 10, 1.9, 0, "번개 폭탄", "Lightning Bomb"],
  [23, 52, 6, 1, 2, 2.4, 0, "대정전", "Blackout"],
  [24, 56, 3, 4, 8, 1.8, 0, "전자 방어망", "Electronic Net"],
  [21, 59, 1, 12, 20, 1, 10, "예비 전원", "Backup Power"],
  [19, 63, 2, 4, 16, 1.2, 3, "정전기 발전", "Static Generator"],
  [24, 66, 6, 1, 16, 2, 5, "자기장", "Magnetic Field"],
  [27, 38, 0, 30, 4, 2.4, 0, "유도 저격", "Sniper Guidance"],
  [31, 40, 3, 3, 17, 2.6, 0, "편대 사격", "Wingman Volley"],
  [28, 45, 3, 4, 10, 2.2, 0, "탄두 교체", "Warhead Swap"],
  [30, 47, 1, 8, 9, 1.4, 1, "사냥개 떼", "Dog Pack"],
  [34, 53, 1, 10, 0, 3, 6, "분봉", "Swarming"],
  [31, 56, 3, 5, 2, 2, 0, "호위 편대", "Escort Wing"],
  [33, 58, 5, 1, 15, 5, 6, "성난 벌집", "Angry Hive"],
  [32, 64, 3, 4, 9, 1.6, 0, "되돌아온 그림자", "Returning Shadow"],
  [35, 70, 2, 6, 0, 2.4, 4, "자동 무도회", "Automatic Ball"],
  [36, 45, 0, 30, 10, 2.4, 0, "벙커 파괴탄", "Bunker Buster"],
  [43, 52, 1, 15, 24, 5, 8, "위험한 실험", "Dangerous Experiment"],
  [39, 55, 0, 150, 19, 1, 0, "공성 장갑", "Siege Armour"],
  [42, 60, 5, 1, 17, 6, 0, "기사의 맹세", "Knight's Oath"],
  [37, 67, 2, 5, 17, 2.4, 0, "바람의 창", "Wind Lance"],
  [38, 65, 3, 4, 18, 3, 0, "곧은 질주", "Straight Dash"],
  [46, 58, 5, 1, 10, 5, 0, "반응 장갑", "Reactive Armour"],
  [48, 57, 1, 35, 21, 1, 0, "탄피 재활용", "Recycled Shells"],
  [49, 68, 2, 8, 10, 2.2, 0, "시간차 공격", "Delayed Strike"],
  [51, 69, 1, 14, 2, 3.4, 0, "파도타기", "Riding the Wave"],
  [54, 64, 2, 18, 19, 1, 0, "허깨비 방패", "Phantom Shield"],
];
const FUSED = fusions.length;

// What the modules on board add up to. Bonuses are added, not multiplied, so a
// long flight stays within reason.
function refit(p) {
  const has = (id) => p.mods.includes(id),
    n = families.map((_, f) => p.mods.filter((id) => id < 72 && familyOf(id) === f).length),
    set = n.map((v) => (v >= 6 ? 3 : v >= 4 ? 2 : v >= 2 ? 1 : 0)),
    [t0, t1, t2, t3] = p.tune;
  const before = p.max;
  p.sets = set;
  p.has = new Set(p.mods);
  p.st = {
    all: t0 * 0.06 + (has(43) ? 0.7 : 0) - (has(35) ? 0.15 : 0),
    main: (p.l[5] === 0 ? 0.18 : 0) + (has(44) ? 1.3 : 0),
    rate: Math.max(0.6, 1 + t1 * 0.05 - (has(17) ? 0.15 : 0)),
    subRate: 1 + t2 * 0.1,
    ult: (1 + t3 * 0.12) * (has(26) ? 2 : 1),
    speed: 1 + (has(65) ? 0.12 : 0),
    boomR: 1 + (has(48) ? 0.3 : 0) + (set[5] > 0 ? 0.25 : 0),
    boomD: 1 + (has(48) ? 0.2 : 0),
    burn: 1 + (set[0] > 0 ? 0.5 : 0),
    arcN: (has(20) ? 1 : 0) + (set[2] > 0 ? 1 : 0),
    arcD: 1 + (has(20) ? 0.5 : 0),
    stun: set[2] > 1,
    storm: has(25),
    homing: 1 + (set[3] > 0 ? 0.3 : 0),
    again: has(32),
    needle: set[4] > 0,
    swarm: set[3] > 2 ? 2 : 1,
    fuel: has(32) ? 1.5 : 1,
    queen: has(34),
    guided: has(35) ? 0.13 : has(27) ? 0.045 : 0,
    chill: set[1] > 0 ? 1.6 : 1,
    slow: set[1] > 0 ? 0.42 : 0.55,
    frostAir: has(16),
    ghost: has(41),
    twin: has(40),
    solo: has(44),
    cluster: has(47),
    chainBoom: has(53),
    doubleBoom: set[5] > 2,
    mercy: has(60) ? 2 : 1,
    magnet: (p.l[5] === 3 ? 1.7 : 1) * (has(66) ? 2 : 1),
    graze: 1 + (set[7] > 0 ? 0.4 : 0),
    slip: has(71),
    phoenix: has(8),
  };
  p.max = Math.max(
    1,
    ships[p.l[5]][5] + (p.bonus || 0) + (has(55) ? 1 : 0) + (set[6] > 0 ? 1 : 0) - (has(43) ? 2 : 0),
  );
  if (p.hp > 0) p.hp = clamp(p.hp + Math.max(0, p.max - before), 1, p.max);
  p.fuse = fusions.flatMap((q, i) => (has(q[0]) && has(q[1]) ? [i] : []));
}
// Strength of effects from modules. Grows with weapon levels and the flight.
const force = (g, p) => 8 * (power(p) + support(p)) + 7 * (g.tier || 0);
function dealt(g, p, e, src) {
  const st = p.st,
    has = p.has;
  let s = 1 + st.all + (p.help || 0);
  if (src === 0) s += st.main;
  if (e.ice > 0) {
    if (p.sets[1] > 1) s += 0.3;
    if (g.players.some((a) => a.l[1] === 3 && a.b >= 4 && a.l[4])) s += 0.4;
  }
  if (armoured(e)) {
    if (p.sets[4] > 1) s += 0.25;
  }
  if (e.mark > 0) s += 0.3;
  if (e.crack && has.has(39)) s += e.crack;
  if (has.has(69)) s += Math.min(0.64, floor(g.combo / 10) * 0.08);
  if (p.dance) s += p.dance * 0.03;
  if (has.has(61) && p.hp === 1) s += 0.6;
  if (p.sets[6] > 2 && p.guard > 0) s += 0.4;
  if (p.rage > 0) s += 0.4;
  if (src === 3) return 1 + (s - 1) * 0.5;
  return Math.max(0.3, s);
}
// Fires every fusion of this trigger whose count is full.
function fuseOn(g, p, kind, e) {
  for (const i of p.fuse) {
    const q = fusions[i];
    if (q[2] !== kind) continue;
    if (kind < 3) {
      const key = "f" + i;
      p.counts[key] = (p.counts[key] || 0) + 1;
      if (p.counts[key] < q[3]) continue;
      p.counts[key] = 0;
    }
    if (p.clocks["f" + i] > g.t) continue;
    p.clocks["f" + i] = g.t + 20;
    cast(g, p, q[4], e?.x ?? p.x, e?.y ?? p.y - 60, force(g, p) * q[5], { n: q[6] });
    p.lit = { i, t: g.t };
  }
}
// Every n-th call answers true.
function nth(p, key, n) {
  p.counts[key] = (p.counts[key] || 0) + 1;
  if (p.counts[key] < n) return false;
  p.counts[key] = 0;
  return true;
}
function modHit(g, p, e, b) {
  const has = p.has;
  if (!has.size || g.work > 60) return;
  const F = force(g, p);
  if (has.has(0)) kindle(g, p, e);
  if (has.has(9)) chill(g, p, e, 60);
  if (has.has(13) && e.ice > 0 && (e.cold = (e.cold || 0) + 1) >= 12) {
    e.cold = 0;
    hold(e, 90);
    fx(g, "ring", e.x, e.y, "#d4f4ff", e.r * 2, 18);
  }
  if (has.has(5) && e.burn > 0 && (e.flare = (e.flare || 0) + 1) >= 10) {
    e.flare = 0;
    boom(g, p, e.x, e.y, 64, F * 0.85, { burn: 1, heavy: 1 });
  }
  if (has.has(10) && e.ice > 0 && nth(p, "lance", 8))
    bullet(g, p, p.x, p.y - 24, clamp(atan2(e.x - p.x, p.y - e.y), -1.2, 1.2), 15, F * 0.95, 33, { gen: 1, pierce: 1, ice: 60, r: 9 });
  if (has.has(36) && armoured(e) && nth(p, "shard", 6)) {
    damage(g, e, F * 0.45, p);
    fx(g, "spark", e.x, e.y, "#ffe9b0", e.r + 8, 12);
    for (const j of [-1, 0, 1]) bullet(g, p, e.x, e.y, PI * j * 0.28, 9, F * 0.4, 32, { gen: 1, pierce: 1, r: 6, life: 40, hits: [e.i] });
  }
  if (has.has(42) && e.judged !== (e.phase || 1)) {
    e.judged = e.phase || 1;
    fx(g, "beam", e.x, -10, "#fff3c4", 6, 14, e.x, e.y + 30);
    for (const q of g.enemies) if (q.hp > 0 && q.y <= e.y + 1 && Math.abs(q.x - e.x) < q.r + 14) damage(g, q, F * 2.1, p);
  }
  if (has.has(38) && (e.aimed = (e.aimed || 0) + 1) >= 14) {
    e.aimed = 0;
    fx(g, "slash", e.x - 24, e.y - 24, "#fff1b7", 5, 14, e.x + 24, e.y + 24);
    fx(g, "slash", e.x + 24, e.y - 24, "#fff1b7", 5, 14, e.x - 24, e.y + 24);
    damage(g, e, F * 1.25, p);
  }
  if (has.has(39)) e.crack = Math.min(0.3, (e.crack || 0) + 0.012);
  if (has.has(18) && nth(p, "arc", 10)) arcs(g, p, e, 2, F * 0.8);
  if (has.has(37) && nth(p, "rail", 25)) cast(g, p, 17, e.x, e.y, F * 1.7);
  if (has.has(45) && nth(p, "he", 12)) boom(g, p, e.x, e.y, 58, F * 0.75, { heavy: 1 });
  fuseOn(g, p, 0, e);
}
function modKill(g, p, e, src) {
  const has = p.has;
  if (!has.size || g.work > 60) return;
  const F = force(g, p),
    ready = (key, wait) => {
      if (p.clocks[key] > g.t) return false;
      p.clocks[key] = g.t + wait;
      return true;
    };
  if (has.has(1) && e.burn > 0 && ready("fuse", 5)) boom(g, p, e.x, e.y, 62, F * 0.8, { burn: 1, heavy: 1 });
  if (has.has(4) && ready("napalm", 12)) cast(g, p, 7, e.x, e.y, F * 0.9, { big: 0.8 });
  if (has.has(11) && e.ice > 0 && ready("ice", 5)) cast(g, p, 1, e.x, e.y, F * 1.3, { n: 8, ice: 60 });
  if (has.has(21)) charge(p, 2);
  if (has.has(30) && ready("dog", 6)) missiles(g, p, 1, F, { x: e.x, y: e.y });
  if (has.has(46) && ready("volatile", 4)) boom(g, p, e.x, e.y, 66, F * 0.9, { heavy: 1 });
  if (has.has(52) && nth(p, "melt", 30)) {
    fx(g, "ring", 240, 330, "#ff7a3a", 520, 34);
    g.bad = [];
    for (const q of g.enemies) damage(g, q, F * 5, p);
  }
  if (has.has(57) && nth(p, "repair", 40)) cast(g, p, 21, p.x, p.y, 0);
  fuseOn(g, p, 1, e);
  if (e.burn > 0) fuseOn(g, p, 7, e);
  if (e.ice > 0) fuseOn(g, p, 8, e);
}
function modGraze(g, p, a) {
  const has = p.has;
  if (!has.size) return;
  const F = force(g, p);
  if (has.has(63)) charge(p, 1.6);
  if (has.has(19)) zap(g, p, target(g, p), F * 1.1 * p.st.arcD, "#fff2a0");
  if (has.has(67) && !(p.clocks.razor > g.t)) {
    p.clocks.razor = g.t + 8;
    bullet(g, p, p.x, p.y - 20, clamp((a.x - p.x) * 0.02, -0.4, 0.4), 11, F * 1.1, 33, { gen: 1, spin: 1, pierce: 1, r: 13 });
  }
  if (has.has(68) && nth(p, "phase", 20)) {
    p.inv = Math.max(p.inv, 90);
    fx(g, "pulse", p.x, p.y, "#a8fff0", 70, 30);
  }
  if (has.has(70)) p.dance = Math.min(20, p.dance + 1);
  if (p.sets[7] > 1 && nth(p, "wake", 3)) clearBullets(g, p, 92);
  if (p.sets[7] > 2) p.haste = Math.max(p.haste || 0, 120);
  fuseOn(g, p, 2, target(g, p));
}
function modHurt(g, p) {
  const F = force(g, p);
  if (p.has.has(55)) clearBullets(g, p, 190);
  if (p.has.has(58)) missiles(g, p, 10, F);
  fuseOn(g, p, 5, target(g, p) || p);
}
function modPickup(g, p) {
  if (p.has.has(23)) clearBullets(g, p, 170);
  if (p.has.has(66)) p.haste = Math.max(p.haste || 0, 180);
  fuseOn(g, p, 6, target(g, p) || p);
}
function modUlt(g, p) {
  const F = force(g, p);
  if (p.has.has(14)) g.blizzard = 300;
  if (p.has.has(26)) for (const e of g.enemies.slice(0, 14)) bolt(g, p, e, F * 2.4);
  if (p.has.has(51))
    for (let i = 0; i < 3; i++)
      g.late.push({ at: g.t + 6 + i * 26, s: p.s, kind: -1, x: p.x, y: p.y - 40, w: F * 2.2, o: { r: 170 + i * 70, second: 1, heavy: i === 0 } });
  if (p.has.has(59)) {
    cast(g, p, 19, p.x, p.y, 0);
    cast(g, p, 19, p.x, p.y, 0);
  }
  fuseOn(g, p, 4, target(g, p) || p);
}
// The small sun and the wing drones, wherever they are this frame.
function escorts(g, p, fn) {
  if (p.hp <= 0) return;
  if (p.has.has(7)) {
    const a = g.t * 0.045;
    fn({ x: p.x + cos(a) * 66, y: p.y + sin(a) * 66, sun: 1 });
  }
  if (p.has.has(31))
    for (const j of [-1, 1]) fn({ x: p.x + j * (44 + sin(g.t * 0.05) * 3), y: p.y + 14 + cos(g.t * 0.07 + j) * 4, sun: 0, j });
}
function modTick(g, p) {
  if (p.haste > 0) p.haste--;
  if (p.rage > 0) p.rage--;
  const has = p.has;
  if (!has.size) return;
  const F = force(g, p),
    strong = () => target(g, p, true);
  // Clocks only run down while there is somebody to fight.
  const every = (key, frames) => {
    p.clocks[key] ??= g.t + floor(frames * 0.6);
    if (p.clocks[key] > g.t) return false;
    p.clocks[key] = g.t + frames;
    return true;
  };
  const busy = g.enemies.some((e) => e.hp > 0 && e.y > 40);
  if (busy) {
    if (has.has(2) && every("heat", 360)) {
      fx(g, "ring", p.x, p.y, "#ff8a3c", 140, 22);
      clearBullets(g, p, 140, false);
      for (const e of g.enemies)
        if (near(e, p, 140 + e.r)) {
          kindle(g, p, e);
          damage(g, e, F * 1.4, p);
        }
    }
    if (has.has(3) && every("ingot", 78)) bullet(g, p, p.x, p.y - 26, 0, 11, F * 1.05, 38, { gen: 1, pierce: 1, kindle: 1, r: 11 });
    if (has.has(65) && p.moving && every("wake", 13)) bullet(g, p, p.x, p.y + 16, 0, 3.4, F * 0.13, 23, { gen: 1, zone: 2, r: 25, life: 74 });
    if (has.has(12) && every("vent", 300)) {
      fx(g, "ring", p.x, p.y, "#9fe6ff", 150, 24);
      for (const e of g.enemies) if (near(e, p, 170 + e.r)) chill(g, p, e, 130);
      for (const b of g.bad) if (near(b, p, 170)) b.slow = 100;
    }
    if (has.has(22) && every("bolt", 240)) bolt(g, p, strong(), F * 2.8);
    if (has.has(24) && every("tesla", 90)) {
      let left = 3 + p.st.arcN;
      for (const e of g.enemies)
        if (left && e.hp > 0 && !hidden(e) && near(e, p, 420) && left-- > 0) zap(g, p, e, F * 0.7 * p.st.arcD, "#ffe97a");
    }
    if (has.has(28) && every("pod", 120)) missiles(g, p, 2, F * 0.75);
    if (has.has(29) && g.t % 40 === 0) {
      const e = strong();
      if (e) e.mark = 60;
    }
    if (has.has(33) && every("hive", 480)) missiles(g, p, 8, F * 0.7);
    if (has.has(49) && every("delay", 180)) {
      const e = strong();
      if (e) cast(g, p, 10, e.x, e.y, F * 2);
    }
    if (has.has(50) && every("carpet", 300))
      for (let i = 0; i < 5; i++)
        g.late.push({ at: g.t + 4 + i * 5, s: p.s, kind: 10, x: p.x + (i % 2 ? 12 : -12), y: p.y - 90 - i * 72, w: F * 0.9, o: { deep: 9, r: 60 } });
    for (const i of p.fuse) {
      const q = fusions[i];
      if (q[2] !== 3 || !every("f" + i, q[3] * 60)) continue;
      const e = target(g, p, i % 2 === 1);
      cast(g, p, q[4], e?.x ?? p.x, e?.y ?? 200, F * q[5], { n: q[6] });
      p.lit = { i, t: g.t };
    }
    if (p.sets[0] > 1 && every("s0", 240)) cast(g, p, 13, p.x, p.y, F * 1.9);
    if (p.sets[0] > 2 && every("s1", 120))
      for (const e of g.enemies.filter((e) => e.burn > 0).slice(0, 6)) boom(g, p, e.x, e.y, 52, F * 0.8, { burn: 1 });
    if (p.sets[1] > 2 && every("s2", 360)) {
      fx(g, "ring", 240, 300, "#bff0ff", 520, 30);
      for (const e of g.enemies) {
        hold(e, 60);
        chill(g, p, e, 90);
        damage(g, e, F * 0.8, p);
      }
    }
    if (p.sets[2] > 2 && every("s3", 60)) bolt(g, p, g.enemies[floor(roll(g) * g.enemies.length)], F * 1.8);
    if (p.sets[3] > 1 && every("s4", 180)) missiles(g, p, 4, F * 0.6);
    if (p.sets[4] > 2 && every("s5", 120))
      for (const j of [-1, 0, 1]) bullet(g, p, p.x + j * 26, p.y - 24, 0, 18, F * 1.4, 35, { gen: 1, pierce: 1, r: 9, armor: 1 });
    if (p.sets[5] > 1 && every("s6", 360)) {
      const e = strong();
      if (e) boom(g, p, e.x, e.y, 110, F * 3.2, { heavy: 1 });
    }
    if (has.has(56) && every("flak", 60)) {
      const b = g.bad.find((b) => !b.dead && near(b, p, 130));
      if (b) {
        b.dead = 1;
        fx(g, "beam", p.x, p.y - 10, "#8fd0ff", 3, 8, b.x, b.y);
      }
    }
  }
  if (has.has(15)) {
    if (!p.mirror && every("mirror", 480)) p.mirror = 1;
    if (p.mirror) {
      const b = g.bad.find((b) => !b.dead && near(b, p, 34));
      if (b) {
        p.mirror = 0;
        b.dead = 1;
        fx(g, "ring", p.x, p.y, "#c5f2ff", 44, 14);
        for (const j of [-1, 0, 1]) bullet(g, p, p.x, p.y - 16, j * 0.2, 11, F * 0.9, 32, { gen: 1, ice: 80, r: 6 });
        clearBullets(g, p, 60, false);
      }
    }
  }
  const shield = () => {
    if (p.guard < 2) cast(g, p, 19, p.x, p.y, 0);
  };
  if (has.has(54) && every("shield", 1200)) shield();
  if (p.sets[6] > 1 && every("s7", 900)) shield();
  if (has.has(61) && p.hp === 1 && every("grit", 600)) shield();
  if (has.has(62) && every("reflect", 360)) p.reflect = Math.max(p.reflect || 0, 120);
  if (has.has(17)) for (const e of g.enemies) e.ice = Math.max(e.ice, 2);
  if (has.has(6) && g.t % 40 === 7)
    for (const e of g.enemies)
      if (e.burn > 30) for (const q of g.enemies) if (q !== e && q.burn < 10 && near(e, q, 96 + q.r)) kindle(g, p, q, 90);
  if (has.has(64) && p.moving && busy && every("ghost", 34)) {
    fx(g, "ghost", p.x, p.y, colors[p.s], p.l[5], 26, p.bank * 100);
    for (const j of [-1, 0, 1]) bullet(g, p, p.x, p.y - 16, j * 0.08, 12, F * 0.32, 32, { gen: 1, r: 5 });
  }
  escorts(g, p, (q) => {
    if (q.sun) {
      if (g.t % 6 === 0)
        for (const e of g.enemies)
          if (near(e, q, e.r + 24)) {
            kindle(g, p, e);
            damage(g, e, F * 0.28, p);
          }
      for (const b of g.bad) if (near(b, q, 19)) b.dead = 1;
    } else if (g.t % 14 === 0 && busy) {
      const e = target(g, q);
      bullet(g, p, q.x, q.y - 8, e ? clamp(atan2(e.x - q.x, q.y - e.y), -0.7, 0.7) : 0, 13, F * 0.3, 32, { gen: 1, r: 5 });
    }
  });
}

// ------------------------------------------------------------------ choices
const starterModules = [0, 3, 9, 10, 18, 22, 28, 30, 36, 37, 39, 45, 46, 54, 55, 63, 65, 66];
// Some modules live from fire, frost, lightning, missiles or blasts. They only
// come up once something on board makes them: modules, main and support weapons.
const sources = {
  fire: [[0, 2, 3, 4, 7], [11], [7]],
  frost: [[9, 12, 14, 17], [10], [3, 8]],
  storm: [[18, 19, 22, 24, 26], [4, 14], []],
  hunt: [[28, 30, 33], [], [0, 1, 6, 9]],
  blast: [[45, 46, 49, 50], [], []],
};
const needs = { 1: "fire", 5: "fire", 6: "fire", 10: "frost", 11: "frost", 13: "frost", 20: "storm", 25: "storm", 32: "hunt", 34: "hunt", 47: "blast", 48: "blast", 53: "blast" };
function fed(p, id) {
  const q = sources[needs[id]];
  return !q || q[0].some((i) => p.has.has(i)) || q[1].includes(p.l[0]) || q[2].includes(p.l[1]);
}
// Three cards for one pilot. Families on board and halves of fusions come up
// more often, and a card is never shown that is already carried.
function offer(g, p, lucky = 0) {
  const pool = [...(p.pool || starterModules)].filter((id) => !p.has.has(id)),
    cards = [];
  // Nothing that cannot help this pilot.
  const useless = (id) => !fed(p, id) || (id === 44 && p.l[1] === 2) || (id === 43 && p.max <= 3) || (id === 35 && p.has.has(27));
  const weigh = (id) => {
    const r = rarity(id),
      f = familyOf(id),
      own = p.mods.filter((q) => familyOf(q) === f).length;
    let w = r === COMMON ? 100 : r === UNCOMMON ? 46 + g.drafts * 7 : 7 + g.drafts * 3 + (g.endless ? 6 : 0);
    if (lucky && r === COMMON) w *= 0.45;
    w *= own >= 3 ? 2.1 : own ? 1.55 : 1;
    if (fusions.some((q) => (q[0] === id && p.has.has(q[1])) || (q[1] === id && p.has.has(q[0])))) w *= 2.3;
    if (cards.some((c) => familyOf(c) === f)) w *= 0.25;
    return w;
  };
  const draw = (list) => {
    const open = list.filter((id) => !cards.includes(id) && !useless(id));
    if (!open.length) return false;
    const weights = open.map(weigh);
    let x = roll(g) * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < open.length; i++)
      if ((x -= weights[i]) <= 0 || i === open.length - 1) {
        cards.push(open[i]);
        return true;
      }
  };
  if (lucky > 1) draw(pool.filter((id) => rarity(id) === RARE)) || draw(pool.filter((id) => rarity(id) === UNCOMMON));
  // From the fourth choice on, one card always builds on what is there.
  if (p.mods.length >= 3 && !cards.length)
    draw(pool.filter((id) => fusions.some((q) => (q[0] === id && p.has.has(q[1])) || (q[1] === id && p.has.has(q[0])))));
  while (cards.length < 3 && draw(pool));
  for (let i = floor(roll(g) * 4); cards.length < 3; i++) cards.push(72 + (p.hp < p.max - 1 && cards.length === 2 ? 4 : i % 4));
  // The guaranteed card should not always sit on the left.
  const k = floor(roll(g) * 3);
  [cards[0], cards[k]] = [cards[k], cards[0]];
  return cards;
}
function openDraft(g, kind, lucky = 0) {
  g.drafts++;
  const offers = {};
  for (const p of g.players) offers[p.s] = kind === "route" ? [100, 101] : offer(g, p, lucky);
  g.draft = { n: g.drafts, kind, lucky, at: 0, offers, done: {}, closing: 0, limit: g.players.length > 1 ? 780 : 0 };
}
function stepDraft(g, controls) {
  const d = g.draft;
  d.at++;
  for (const p of g.players) {
    const c = controls[p.s] || {},
      pick = c.pick || 0;
    // Whatever is pressed in the first moments was not meant for a card.
    if (pick !== p.pick && d.at > 8) {
      p.pick = pick;
      const i = (pick % 8) - 1;
      if (floor(pick / 8) === d.n && d.done[p.s] === undefined) {
        if (i === 3 && d.kind === "module" && p.reroll > 0) {
          p.reroll--;
          d.offers[p.s] = offer(g, p, d.lucky);
        } else if (i >= 0 && i < d.offers[p.s].length) d.done[p.s] = i;
      }
    }
    if (d.limit && d.at >= d.limit && d.done[p.s] === undefined) d.done[p.s] = 0;
  }
  // A pilot who left must not hold up the others.
  if (!g.players.every((p) => d.done[p.s] !== undefined)) return;
  if (++d.closing < (d.limit ? 26 : 14)) return;
  if (d.kind === "route") {
    const votes = g.players.map((p) => d.done[p.s]),
      safe = votes.filter((v) => v === 1).length;
    takeRoute(g, safe * 2 === votes.length ? votes[0] === 0 : safe * 2 < votes.length);
  } else for (const p of g.players) install(g, p, d.offers[p.s][d.done[p.s]]);
  for (const p of g.players) p.inv = Math.max(p.inv, 80);
  g.draft = null;
}
// A ship holds fourteen modules. Only the endless front gets that far: from
// then on every new one takes the place of the one that does least, and the
// card says which.
const BAY = 14;
function giveWay(mods) {
  if (mods.length < BAY) return -1;
  const worth = (id) =>
    rarity(id) +
    2 * fusions.filter((q) => (q[0] === id && mods.includes(q[1])) || (q[1] === id && mods.includes(q[0]))).length +
    0.7 * mods.filter((q) => familyOf(q) === familyOf(id)).length;
  return mods.reduce((a, b) => (worth(b) < worth(a) ? b : a));
}
function install(g, p, id) {
  const fused = new Set(p.fuse),
    sets = [...p.sets],
    old = id < 72 ? giveWay(p.mods) : -1;
  if (old >= 0) p.mods.splice(p.mods.indexOf(old), 1);
  if (id < 72) p.mods.push(id);
  else if (id === 76) p.hp = p.hp > 0 ? Math.min(p.max, p.hp + 2) : p.hp;
  else p.tune[id - 72]++;
  refit(p);
  if (id === 54 || (id === 61 && p.hp === 1)) p.guard = Math.min(2, p.guard + 1);
  const say = (what) => g.fx.push({ i: ++g.id, k: "say", x: p.x, y: p.y - 44, c: "#ffe27a", r: 0, d: 120, a: 0, x2: what, y2: p.s });
  for (const i of p.fuse) if (!fused.has(i)) say(i);
  p.sets.forEach((v, f) => v > sets[f] && say(100 + f * 3 + v - 1));
  p.made = [...new Set([...(p.made || []), ...p.fuse])];
}

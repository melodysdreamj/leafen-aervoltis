"use strict";
// The platform and standalone builds share the same message IDs. The game
// simulation always uses numeric equipment IDs, independent of language.
const nativeNames = {
  en: "English",
  ko: "한국어",
  ja: "日本語",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  "pt-BR": "Português (Brasil)",
  "pt-PT": "Português (Portugal)",
  it: "Italiano",
  nl: "Nederlands",
  sv: "Svenska",
  da: "Dansk",
  nb: "Norsk bokmål",
  fi: "Suomi",
  pl: "Polski",
  cs: "Čeština",
  sk: "Slovenčina",
  hu: "Magyar",
  ro: "Română",
  el: "Ελληνικά",
  hr: "Hrvatski",
  sr: "Српски",
  sl: "Slovenščina",
  bg: "Български",
  uk: "Українська",
  ru: "Русский",
  ar: "العربية",
  he: "עברית",
  fa: "فارسی",
  ur: "اردو",
  hi: "हिन्दी",
  bn: "বাংলা",
  ta: "தமிழ்",
  te: "తెలుగు",
  mr: "मराठी",
  gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ",
  pa: "ਪੰਜਾਬੀ",
  ml: "മലയാളം",
  ne: "नेपाली",
  si: "සිංහල",
  vi: "Tiếng Việt",
  th: "ไทย",
  id: "Bahasa Indonesia",
  ms: "Bahasa Melayu",
  fil: "Filipino",
  my: "မြန်မာ",
  km: "ខ្មែរ",
  tr: "Türkçe",
  az: "Azərbaycanca",
  kk: "Қазақша",
  uz: "O‘zbekcha",
  sw: "Kiswahili",
  am: "አማርኛ",
  af: "Afrikaans",
  ha: "Hausa",
};
const messageIds = {
  "청람 군도": "azureIsles",
  "블루 만타": "blueManta",
  "편대 사이로 파고들어 부채꼴 탄막을 피하세요.": "slipBetweenFormationsToDodgeThe",
  "적철 협곡": "ironCanyon",
  "아이언 클로": "ironClaw",
  "협곡 양옆에서 날아오는 교차 사격에 주의하세요.": "watchForCrossfireFromBothWalls",
  "네온 시티": "neonCity",
  "팬텀 노바": "phantomNova",
  "회전 탄막의 빈틈을 따라 천천히 움직이세요.": "moveSlowlyWithTheGapsIn",
  "백야 해협": "frostStrait",
  "프로스트 아크": "frostArk",
  "빙결탄이 멈췄다가 다시 가속합니다.": "iceRoundsStopBrieflyBeforeSurging",
  "화산 요새": "calderaFort",
  헬리오스: "helios",
  "붉은 조준선이 켜지면 광선 사정권을 벗어나세요.": "leaveTheBeamPathWhenThe",
  플레어: "flare",
  "부채꼴로 퍼지는 속사탄. 근접하면 여러 발이 동시에 명중합니다.": "rapidFanFireGetCloseTo",
  "광각 산탄": "wideShot",
  "좌우에 탄환을 한 발씩 추가": "addOneRoundOnEachSide",
  "집속 포화": "focus",
  "폭을 절반으로 좁히고 위력 +25%": "halfSpread25Damage",
  랜서: "lancer",
  "초고속 레일 캐논. 일렬로 선 적을 관통합니다.": "aFastRailgunThatPiercesA",
  "쌍열 가속기": "twinRails",
  "평행 관통탄 한 줄 추가": "addAParallelPiercingShot",
  "장갑 분쇄": "armorBreak",
  "중형기와 보스에 피해 +75%": "75DamageToMediumFightersAnd",
  스팅어: "stinger",
  "가까운 적을 향해 꺾이는 추적 로켓을 연사합니다.": "fireABarrageOfRocketsThat",
  "군집 사냥": "packHunt",
  "여러 적에게 2발 추가 분배": "splitTwoExtraRocketsAcrossTargets",
  "참수 작전": "decapitate",
  "체력이 가장 높은 적에 위력 +55%": "55DamageToTheHighestHp",
  헤일로: "halo",
  "크게 휘어지며 교차하는 플라스마 쌍탄입니다.": "twoPlasmaStreamsArcAcrossEach",
  "이중 나선": "doubleHelix",
  "추가 나선 한 쌍 발사": "addTwoSpiralingStreams",
  "위상 전이": "phaseShift",
  "모든 적을 관통하고 위력 +20%": "pierceAllEnemies20Damage",
  썬더볼트: "thunderbolt",
  "전격탄이 주변 적에게 연쇄 피해를 줍니다.": "lightningChainsFromTheImpactTo",
  "연쇄 방전": "chainDischarge",
  "연쇄 범위와 대상 수 2배": "doubleReachAndTargetCount",
  고전압: "highVoltage",
  "직접 타격 피해 +65%": "65DirectDamage",
  메테오: "meteor",
  "느리지만 폭발 반경이 큰 중형 로켓입니다.": "aSlowHeavyRocketWithA",
  충격파: "shockWave",
  "폭발 반경 2배": "doubleBlastRadius",
  "소이 탄두": "incendiary",
  "폭발 지점에 화염 지대 생성": "leaveAFireZoneOnImpact",
  레이저: "laser",
  "좁은 궤도의 고밀도 에너지 빔을 끊임없이 쏩니다.": "fireAContinuousNarrowBeamOf",
  "삼각 편대": "delta",
  "양옆에 보조 광선 추가": "addABeamOnEachSide",
  "융해 코어": "moltenCore",
  "적을 꿰뚫고 위력 +40%": "pierceTargets40Damage",
  리코셰: "ricochet",
  "화면 가장자리에서 튕기는 고속 펄스탄입니다.": "fastPulsesBounceOffTheEdges",
  "반사 증폭": "amplify",
  "반사 뒤 피해 3배": "tripleDamageAfterABounce",
  핀볼: "pinball",
  "적에게 맞으면 다른 적에게 한 번 도약": "jumpToOneMoreEnemyAfter",
  와스프: "wasp",
  "양쪽 포드가 유도 미사일을 발사합니다.": "twoPodsLaunchHomingMissiles",
  벌떼: "swarm",
  "발사마다 2발 추가": "addTwoMissilesPerVolley",
  사냥꾼: "hunter",
  "가장 강한 적을 추적하고 위력 +60%": "seekTheStrongestTarget60Damage",
  발키리: "valkyrie",
  "중거리에서 여러 파편으로 분열하는 집속탄입니다.": "clusterBombsSplitIntoFragmentsAt",
  산개: "scatter",
  "파편 6발 추가": "addSixFragments",
  "점착 폭탄": "stickyBomb",
  "각 파편에 범위 피해 부여": "eachFragmentDealsAreaDamage",
  가디언: "guardian",
  "기체 주위를 공전하며 적탄을 막는 방어 위성입니다.": "orbitingSatellitesInterceptBullets",
  "궤도 확장": "wideOrbit",
  "위성 2개 추가": "addTwoSatellites",
  역습: "counter",
  "방어 시 반격 유도탄 발사": "fireAHomingShotOnA",
  폴라리스: "polaris",
  "냉각 유도탄으로 적의 움직임과 공격을 늦춥니다.": "frostMissilesSlowEnemyMovementAnd",
  혹한: "deepFreeze",
  "폭발 범위와 둔화 지속 시간 2배": "doubleRadiusAndSlowDuration",
  파쇄: "shatter",
  "둔화된 적에게 모든 피해 +40%": "40DamageToSlowedEnemies",
  아비터: "arbiter",
  "비행 방향에 관계없이 적을 조준하는 저격 포드입니다.": "aSniperPodTracksTargetsIn",
  "더블 탭": "doubleTap",
  "저격탄 한 발 추가": "addOneSniperRound",
  "사형 선고": "execute",
  "체력이 절반 이하인 적에 피해 2.5배": "25DamageAtHalfHp",
  블랙홀: "blackHole",
  "기체 앞에 중력장을 만들어 적탄을 지웁니다.": "openAGravityFieldAheadTo",
  "사건의 지평": "horizon",
  "흡수 반경 +60%": "60AbsorptionRadius",
  "에너지 변환": "convert",
  "흡수한 적탄으로 궁극기 충전": "absorbBulletsToChargeYourUltimate",
  사이드와인더: "sidewinder",
  "좌우 후방에서 접근하는 적을 막는 측면 사격입니다.": "sideGunsCoverYourFlanksAnd",
  "후방 경계": "rearGuard",
  "뒤쪽으로 4발 추가": "addFourRearShots",
  부메랑: "boomerang",
  "측면탄이 전방으로 꺾여 추적": "sideShotsBendForwardAndHome",
  인페르노: "inferno",
  "직진하는 탄두가 경로에 화염 지대를 남깁니다.": "warheadsLeaveTrailsOfFireAs",
  "융단 폭격": "carpetBomb",
  "평행 폭격 한 줄 추가": "addAParallelBombingRun",
  플라스마: "plasma",
  "화염 지속 시간과 반경 증가": "widerLongerLastingFireZones",
  "솔라 버스트": "solarBurst",
  "전장의 적탄을 소거하고 모든 적에게 큰 피해를 줍니다.": "clearHostileBulletsAndDealHeavy",
  오버드라이브: "overdrive",
  "6초간 무적이 되며 모든 무기를 최고 레벨과 2배 연사로 가동합니다.":
    "becomeInvincibleFor6sWithMax",
  피닉스: "phoenix",
  "아군 전체의 내구도를 2 회복합니다. 격추된 동료도 다시 출격합니다.": "restore2HullPointsToAll",
  주무기: "primary",
  보조무기: "secondary",
  궁극기: "ultimate",
  입문: "rookie",
  표준: "normal",
  에이스: "ace",
  "비취 밀림": "jadeJungle",
  맨티스: "mantis",
  "양팔의 탄막이 닫히기 전에 중앙으로 이동하세요.": "moveToTheCenterBeforeThe",
  "폭풍 함대": "stormFleet",
  드레드노트: "dreadnought",
  "전함의 양옆 함포를 먼저 파괴하세요.": "takeOutTheBattleshipSSide",
  "낙화 고성": "petalKeep",
  "나비 여왕": "butterflyQueen",
  "꽃잎 사이로 이동하며 날개가 펼쳐지는 순간을 노리세요.": "weaveBetweenPetalsAndStrikeAs",
  "황혼 전선": "duskFront",
  솔라리스: "solaris",
  "양쪽에서 수렴하는 탄막과 예고 광선을 피하세요.": "dodgeConvergingFireAndTheTelegraphed",
  "궤도 조선소": "orbitalYard",
  네메시스: "nemesis",
  "부포를 먼저 파괴하고 회전하는 탄막의 틈을 찾으세요.": "destroyTheTurretsAndFollowGaps",
  팔콘: "falcon",
  강습기: "striker",
  "주무기 피해 +18% · 균형 잡힌 기동력": "primaryDamage18BalancedHandling",
  미라주: "mirage",
  요격기: "interceptor",
  "이동 속도 +25% · 적탄을 스치면 궁극기 충전 2배": "speed25DoubleChargeOnGrazing",
  바이슨: "bison",
  중폭격기: "heavyBomber",
  "내구도 +2 · 보조무기 재장전 시간 25% 단축": "hull2SecondaryReloadTime25",
  오리올: "oriole",
  지원기: "support",
  "아이템 수집 반경 +70% · 동료 구조 속도 2배": "pickupRange70DoubleRescueSpeed",
  세이렌: "siren",
  "가장 가까운 표적을 따라 휘어지는 입자 광선입니다.": "aCurvedParticleBeamLocksOn",
  쌍성: "binary",
  "두 표적에 광선이 갈라집니다.": "splitTheBeamBetweenTwoTargets",
  단극: "monopole",
  "한 표적에 피해 +60%": "60DamageToASingleTarget",
  타이푼: "typhoon",
  "회전 칼날이 적을 뚫고 지나갑니다.": "spinningBladesCutThroughEnemies",
  "대형 로터": "rotor",
  "칼날 반경 +70%": "bladeRadius70",
  회수: "recall",
  "기체로 되돌아오며 다시 타격": "hitAgainOnTheWayBack",
  크라켄: "kraken",
  "좌우로 휘어졌다가 표적을 추격하는 어뢰입니다.": "torpedoesCurveOutwardAndPursueTheir",
  "심해 기뢰": "seaMine",
  "명중 시 폭발 반경 95": "blastRadius95OnImpact",
  쇄빙선: "icebreaker",
  "적을 2초간 둔화": "slowEnemiesFor2s",
  파이어폭스: "firefox",
  "근거리 화염을 고속으로 분사합니다.": "sprayRapidBurstsOfFlameAt",
  잔불: "embers",
  "사거리 끝에 화염 지대 형성": "igniteTheEndOfTheStream",
  연소실: "chamber",
  "사거리 +60%": "range60",
  아틀라스: "atlas",
  "한 발에 적 편대를 무너뜨리는 대구경 탄환입니다.": "heavyShellsSmashThroughAFormation",
  "중량 탄두": "heavyShell",
  "직격 피해 +90%": "directDamage90",
  "파편 탄두": "shrapnel",
  "충돌 시 7갈래 분열": "splitSevenWaysOnImpact",
  프리즘: "prism",
  "비행 도중 여러 갈래로 갈라지는 결정탄입니다.": "crystalRoundsSplitInFlight",
  스펙트럼: "spectrum",
  "파편이 관통합니다.": "fragmentsPierceTargets",
  거울: "mirror",
  "파편이 벽에서 반사됩니다.": "fragmentsBounceOffWalls",
  라이트닝: "lightning",
  "빠르게 조준한 뒤 적 사이를 점프하는 번개입니다.": "quicklyLockOnAndArcBetween",
  "잔류 전류": "residual",
  "연쇄 대상 2개 추가": "chainToTwoMoreTargets",
  낙뢰: "strike",
  "가장 강한 적에게 직격 피해 +50%": "50DirectDamageToTheStrongest",
  오르빗: "orbit",
  "좌우의 포신이 사격 각도를 바꾸며 적을 훑습니다.": "twoPivotingCannonsSweepAcrossThe",
  포위: "encircle",
  "세 번째 포신이 전방을 엄호": "aThirdBarrelCoversTheFront",
  "접근 신관": "proximity",
  "탄마다 작은 폭발 발생": "smallBlastOnEveryShot",
  아라크네: "arachne",
  "플라스마 그물이 적들을 잇습니다.": "aPlasmaNetLinksMultipleEnemies",
  확산망: "wideWeb",
  "연쇄 대상 3개 추가": "chainToThreeMoreTargets",
  구속망: "snare",
  "첫 표적을 둔화": "slowTheFirstTarget",
  헌터: "hunter204",
  "뒤로 사출된 뒤 방향을 틀어 적을 추적합니다.": "missilesLaunchBackwardTurnAndSeek",
  매복: "ambush",
  "측면탄 2발 추가": "addTwoSideShots",
  "요새 파괴": "siege",
  "중형 이상 피해 +75%": "75DamageToMediumAndLarger",
  해머: "hammer",
  "느린 공성탄이 중장갑을 관통합니다.": "slowSiegeRoundsPierceHeavyArmor",
  "이중 장약": "dualCharge",
  "폭발 피해 추가": "addBlastDamage",
  철갑: "armorPiercer",
  실크: "silk",
  "좌우에서 진입하는 적을 향해 교차 사격합니다.": "crossfireInterceptsEnemiesOnBothFlanks",
  편향: "deflect",
  "벽 반사": "bounceOffWalls",
  서리: "frost",
  "2초간 둔화": "slowFor2s",
  오로라: "aurora",
  "전방으로 나아가며 적탄을 흡수하는 두 개의 방패입니다.": "launchTwoShieldsThatAbsorbBullets",
  수호막: "barrier",
  "방어 반경 +50%": "blockRadius50",
  축전: "capacitor",
  "흡수 시 궁극기 충전": "absorbBulletsToChargeYourUltimate226",
  드라코: "draco",
  "용의 숨결처럼 굽이치는 소이탄입니다.": "windingIncendiaryRoundsSweepLikeDragon",
  폭열: "blast",
  "폭발 반경 확대": "widerBlastRadius",
  초열: "scorch",
  "화염 지대 생성": "leaveFireZones",
  위스프: "wisp",
  "두 표적에 순간 광선을 발사합니다.": "instantBeamsStrikeTwoTargets",
  분광: "split",
  "최대 4개의 표적 공격": "strikeUpToFourTargets",
  집광: "concentrate",
  "체력이 높은 적부터 공격하고 피해 +50%": "prioritizeHighHp50Damage",
  템페스트: "tempest",
  "원형으로 수많은 탄환을 뿜습니다.": "releaseARingOfBulletsAround",
  밀집: "density",
  "탄환 6발 추가": "addSixRounds",
  유성: "comet",
  "발사 후 적을 향해 휘어집니다.": "shotsCurveTowardEnemiesAfterLaunch",
  "천공 작살": "skyLance",
  "3초간 기체 앞에 움직이는 초대형 관통 광선을 발사합니다.": "guideAMassivePiercingBeamIn",
  "제로 아워": "zeroHour",
  "6초간 적과 적탄의 속도가 25%로 줄고 냉각 피해가 발생합니다.": "for6sSlowEnemiesAndTheir",
  "성운 폭격": "nebula",
  "4초간 적의 위치를 추적하는 12회의 궤도 폭격을 가합니다.": "callDown12TargetedOrbitalStrikes",
  "미러 윙": "mirrorWing",
  "8초간 적탄을 반사하고 아군 전체에 보호막을 부여합니다.": "reflectBulletsAndShieldTheEntire",
  이클립스: "eclipse",
  "5초간 전장 중심에 적탄을 흡수하고 주변에 지속 피해를 주는 특이점을 엽니다.":
    "for5sOpenASingularityAt",
  "홍련 일제사격": "crimsonVolley",
  "세 번째 일제사격에 2차 관통파": "everyThirdVolleyAddsAPiercing",
  "이온 레일": "ionRail",
  "중앙에 장갑 관통포 추가": "addAPiercingCannonInThe",
  여왕벌: "queenBee",
  "대형 추적 집속탄 추가": "addAHeavyHomingClusterBomb",
  "은하 고리": "galaxyRing",
  "넓게 교차하는 빛의 띠 추가": "addAWideCrossingRibbonOf",
  "유도 낙뢰": "guidedBolt",
  "강한 적에 직접 방전": "shockAStrongTargetDirectly",
  운석우: "meteorShower",
  "보조 운석 두 발 추가": "addTwoSmallMeteors",
  백야: "midnightSun",
  "평행 광선 2줄 추가": "addTwoParallelBeams",
  프랙탈: "fractal",
  "측면 반사탄 2발 추가": "addTwoBouncingSideShots",
  "별의 합창": "starChoir",
  "가장 강한 적에게 광선 추가": "addABeamOnTheStrongest",
  사이클론: "cyclone",
  "중앙 회전 칼날 추가": "addACentralSpinningBlade",
  해신: "leviathan",
  "대형 빙결 어뢰 추가": "addAHeavyFrostTorpedo",
  태양풍: "solarWind",
  "장거리 열선 발사": "fireALongRangeHeatRay",
  궤도포: "orbitalGun",
  "직격마다 지면 연소": "directHitsIgniteTheGround",
  만화경: "kaleidoscope",
  "파편 수가 2배로 증가": "doubleFragmentCount",
  뇌신: "thunderGod",
  "보조 전격 한 줄 추가": "addALightningStream",
  황도: "zodiac",
  "연속 추적탄 발사": "continuousHomingFire",
  "벌집 폭발": "hiveBurst",
  "파편 유도": "homingShards",
  "위성 2기 추가": "twoMoreSatellites",
  "빙결 지대": "frostZone",
  "관통탄 연쇄": "piercingChain",
  "중력장 지속 2배": "doubleGravityDuration",
  "측면탄 관통": "piercingSideFire",
  "화염탄 폭발": "explodingFlames",
  "그물 범위 확대": "widerNet",
  "사냥탄 폭발": "explosiveSeekers",
  "공성탄 2발 추가": "twoMoreSiegeRounds",
  "교차탄 연쇄": "chainedCrossfire",
  "보호막 확장": "widerShield",
  "용염탄 관통": "piercingDragonFire",
  "추가 광선": "extraBeam",
  "전방 연쇄탄": "forwardChainShot",
  "연쇄 연소": "chainBurn",
  "6번째 명중마다 화염 지대": "every6thHitCreatesAFire",
  "열 차폐": "heatShield",
  "격추 지점 주변의 적탄 제거": "killsEraseNearbyEnemyBullets",
  "열 충격": "thermalShock",
  "냉각을 동반한 범위 폭발": "areaBlastWithFrost",
  "신관 공명": "resonance",
  "일곱 번째 명중에 추가 폭발": "every7thHitAddsABlast",
  "정밀 유폭": "detonation",
  "중장갑 피해 30% 증가": "30DamageToHeavyArmor",
  편광막: "polarizer",
  "6번째 명중 지점에서 적탄 소거": "clearBulletsAtEvery6thImpact",
  "빙정 관통": "icePiercer",
  "타격 시 둔화, 둔화된 표적 피해 +35%": "slowOnHit35DamageTo",
  반사경: "reflector",
  "6번째 명중마다 다른 적에게 광선": "every6thHitBeamsAnotherTarget",
  "군집 폭격": "clusterRaid",
  "9번째 명중에 추적탄 3발": "every9thHitFiresThreeSeekers",
  견인장: "tractorField",
  "격추 시 모든 아이템이 기체 쪽으로 이동": "killsPullAllPickupsTowardYou",
  "냉각 추적": "cryoLock",
  "추적탄에 맞은 적이 느려집니다.": "homingHitsSlowEnemies",
  "표적 공유": "sharedLock",
  "5번째 명중마다 강한 적에 추가 사격": "every5thHitFiresAtA",
  "6번째 명중마다 넓은 전격 폭발": "every6thHitCausesAWide",
  축전지: "battery",
  "격추마다 궁극기 2% 추가 충전": "chargeUltimateBy2PerKill",
  초전도: "superconductor",
  "냉각된 적에 명중하면 주변 적에게 방전": "hittingAChilledEnemyShocksNearby",
  "번개 폭풍": "thunderstorm",
  "5번째 명중에 연쇄 번개": "chainLightningOnEvery5thHit",
  닫기: "close",
  "편대 다시 참가": "rejoin",
  "무기 격납고": "hangar",
  "혼자 출격": "solo",
  "협동 출격": "coOp",
  "조작 방법": "controls",
  "소리 켜기 / 끄기": "toggleAudio",
  "전체 화면": "fullScreen",
  "비행 매뉴얼": "flightManual",
  "방향키 · WASD · 드래그": "arrowsWasdDrag",
  "기체는 자동으로 발사합니다. 화면을 누른 채 움직여도 조종할 수 있습니다. Shift를 누르면 정밀 이동합니다. 기체 중심의 흰 점만 피격됩니다.":
    "yourFighterFiresAutomaticallyDragAnywhere",
  "스페이스 ·": "space",
  버튼: "button",
  "게이지가 가득 차면 궁극기를 사용하세요. Esc로 혼자 할 때는 일시 정지, 협동 중에는 메뉴를 엽니다.":
    "fireYourUltimateAtFullCharge",
  "주무기 강화": "primaryLevelUp",
  "보조무기 강화": "secondaryLevelUp",
  "궁극기 32% 충전": "ultimateCharge32",
  "내구도 한 칸 회복": "repairOneHullPoint",
  "아이템은 편대 전체에 적용됩니다. 4레벨부터 격납고에서 고른 특화가 켜지며 두 무기가 모두 4레벨이면 조합 효과도 발동합니다. 10레벨에서 최종 진화합니다. 스테이지마다 1레벨로 시작합니다.":
    "pickupsBenefitTheEntireSquadWeapons",
  "구조와 합동기": "rescueAndTeamAttacks",
  "격추된 동료의 초록 원 안에서 1.5초간 버티면 동료가 부활합니다. 4초 안에 두 명 이상이 궁극기를 쓰면 연계 공격이 발생합니다. 네 명이 모두 연결하면 편대 전체가 부활하고 화력이 강화됩니다.":
    "stayInADownedAllyS",
  확인: "ok",
  "편대 작전 선택": "squadMission",
  "출격 지역 선택": "selectAStage",
  "적탄 속도 73% · 내구도 +2": "bullets73Hull2",
  "기본 속도 · 격파 점수 100%": "normalSpeedScore100",
  "적탄 속도 119% · 격파 점수 160%": "bullets119Score160",
  "무장 변경": "loadout",
  "작전 확정": "confirm",
  "출격 시작": "launch",
  기체: "fighter",
  내구도: "hull",
  기동력: "speed",
  "모든 궁극기는 적탄을 소거합니다. 4초 안에 동료와 연속 사용하면 합동기가 발동합니다.":
    "allUltimatesClearEnemyBulletsChain",
  "추천 조합 ↻": "preset",
  "장착 완료": "equip",
  "방을 만들고 친구에게 초대 링크를 보내세요. 같은 리펜 서버의 멤버라면 방 코드로도 입장할 수 있습니다.":
    "createARoomAndSendYour",
  "방 만들기": "createRoom",
  "방 코드": "roomCode",
  "영문과 숫자 8자리": "8LettersOrDigits",
  참가: "join",
  "이 파일은 싱글 플레이용입니다. 리펜에서 aervoltis-2.2.1.zip을 설치하고 협동 출격을 선택하세요. 링크 초대는 서버 관리자가 앱의 게스트 참여를 허용하면 사용할 수 있습니다.":
    "thisFileIsForSoloPlay",
  돌아가기: "back",
  "편대 대기실": "squadLobby",
  "지역 변경": "changeStage",
  "동료 가까이에서 구조 · 4초 내 궁극기 연속 사용으로 합동 공격":
    "flyCloseToRescueChainUltimates",
  "링크 복사": "copyLink",
  "초대 링크 만들기": "inviteFriends",
  "초대 링크": "inviteLink",
  "게스트 링크는 2시간 동안 유효하며 최대 3명에게 공유할 수 있습니다.":
    "inviteUpToThreeGuestsThe",
  나가기: "leave",
  "편대 출격": "launchSquad",
  "준비 취소": "cancelReady",
  "준비 완료": "ready",
  나: "you",
  편대장: "leader",
  "준비 중": "preparing",
  "대기 중": "open",
  "출격 준비가 끝났습니다.": "allPilotsReady",
  "두 명 이상 모이고 모두 준비를 마치면 출격할 수 있습니다.": "atLeastTwoPilotsAreNeeded",
  "편대장을 기다리는 중입니다.": "waitingForTheLeader",
  "전투 중입니다. 다음 출격에 참가할 수 있습니다.": "battleInProgressJoinTheNext",
  "무장을 선택하고 준비를 마치세요.": "chooseYourGearAndMarkYourself",
  "비행 메뉴": "flightMenu",
  "일시 정지": "paused",
  "협동 전투는 계속 진행됩니다. 편대장이 떠나면 작전이 종료됩니다.":
    "coOpCombatContinuesTheMission",
  "이동은 방향키나 드래그, 정밀 이동은 Shift, 궁극기는 X 또는 스페이스입니다.":
    "useArrowsOrDragToMove",
  "출격 종료": "endFlight",
  음소거: "mute",
  "소리 켜기": "soundOn",
  계속하기: "resume",
  "작전 성공": "victory",
  "작전 실패": "defeat",
  격파: "kills",
  시설: "facilities",
  "최대 연속": "bestChain",
  스침: "grazes",
  "이번 실행 최고 점수": "sessionBest",
  "대 격추": "kills412",
  타이틀: "home",
  대기실로: "lobby",
  "편대장이 대기실로 돌아올 때까지 기다려 주세요.": "waitForTheLeaderToReturn",
  재도전: "retry",
  "다음 지역": "nextStage",
  "지역 선택": "stages",
  "이 화면에서는 전체 화면을 사용할 수 없습니다.": "fullScreenIsUnavailableHere",
  "방 코드 8자리를 입력하세요.": "enterThe8CharacterRoomCode",
  "궁극기 충전 중 ·": "charging",
  "충전 중": "charging422",
  "구조 대기": "down",
  스페이스: "space424",
  활성화: "active",
  "주·보조무기 모두 Lv.4에 개방": "unlockWithBothWeaponsAtLv",
  "이동　방향키 / WASD": "moveArrowsWasd",
  "정밀 이동　Shift": "precisionShift",
  "메뉴　Esc": "menuEsc",
  "구조　동료 곁에 1.5초 머물기": "rescueStayNearFor15s",
  "합동기　4초 내 궁극기 연결": "linkChainWithin4s",
  "주무기 P　보조무기 S": "primaryPSecondaryS",
  "궁극기 X　내구도 +": "ultimateXHull",
  "편대장이 방을 나갔습니다.": "theLeaderLeftTheRoom",
  "편대 연결 중": "connecting",
  "리펜 서버에서 좌석을 확인하고 있습니다.": "checkingSeatsOnTheLeafenServer",
  "방 연결이 종료됐습니다. 다시 참가하세요.": "connectionClosedPleaseRejoin",
  "모든 좌석이 찼습니다.": "theRoomIsFull",
  "방에 입장하지 못했습니다. 초대 링크와 서버 연결을 확인하세요.": "couldNotJoinCheckTheInvite",
  "초대 링크를 복사했습니다.": "inviteLinkCopied",
  "선택한 링크를 복사해서 보내세요.": "copyAndShareTheSelectedLink",
  "서버 관리에서 에어볼티스의 게스트 초대를 허용하세요. 멤버는 위 방 코드로 참가할 수 있습니다.":
    "enableGuestInvitesForAervoltisIn",
  "방 연결 시간이 초과됐습니다.": "roomConnectionTimedOut",
  "궁극기 +32%": "ultimate32",
  "내구도 +1": "hull1",
  "최종 진화": "evolved",
  "특화 개방": "perkUnlocked",
  구조: "rescue",
  "합동기 연결": "linkWindow",
  초: "s",
  "구조 대기 · 동료가 기체 근처에 머무르면 부활합니다": "downAnAllyCanReviveYou",
  "편대원 관전 중": "spectating",
  언어: "language",
  "기체 선택": "selectFighter",
  시작: "start",
  편대: "squad",
  "테스트 비행": "testFlight",
  경고: "warning",
  단계: "phase",
  전장: "stage",
  관전: "spectating461",
  "연계 폭발": "linkBurst",
  격추: "kills463",
  "출격 준비": "ready464",
  순위표: "leaderboard",
  "내 최고 기록": "personalBest",
  "아직 기록이 없습니다": "emptyBoard",
  "이 기기": "thisDevice",
  "순위표를 불러오지 못했습니다": "boardUnavailable",
  "기록을 저장하지 못했습니다": "saveFailed",
  새로고침: "refreshBoard",
  "이번 세션만": "sessionOnly",
};
const rtlLanguages = new Set(["ar", "he", "fa", "ur"]);
const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
const localeList = Object.keys(nativeNames);
const languageCode = (requested) => {
  const tag = String(requested || "en")
    .replaceAll("_", "-")
    .toLowerCase();
  const exact = localeList.find((c) => c.toLowerCase() === tag);
  if (exact) return exact;
  const base = tag.split("-")[0];
  if (base === "zh") return /(?:hant|hk|tw|mo)(?:-|$)/.test(tag) ? "zh-Hant" : "zh-Hans";
  if (base === "pt") return /^pt-(pt|ao|mz|cv|gw|st|tl)(-|$)/.test(tag) ? "pt-PT" : "pt-BR";
  const aliases = { no: "nb", iw: "he", in: "id", tl: "fil", cmn: "zh-Hans" };
  return Object.hasOwn(nativeNames, base) ? base : aliases[base] || "en";
};
let language = "ko",
  manualLanguage = false;
function L(key) {
  return localMessages[language][messageIds[key]] ?? localMessages.en[messageIds[key]] ?? key;
}
const textCells = [];
for (const row of [
  ...ships,
  ...guns,
  ...subs,
  ...ults,
  ...stages,
  ...links,
  ...evolution,
  labels,
  difficulties,
  auxEvo,
]) {
  row.forEach((item, i) => {
    if (typeof item === "string" && Object.hasOwn(messageIds, item))
      textCells.push([row, i, item]);
  });
}
function selectLanguage(code) {
  language = languageCode(code);
  document.documentElement.lang = language;
  document.documentElement.dir = rtlLanguages.has(language) ? "rtl" : "ltr";
  for (const [row, index, key] of textCells) row[index] = L(key);
  const subtitles = {
    ko: "에어볼티스",
    ja: "エアヴォルティス",
    "zh-Hans": "艾尔伏蒂斯",
    "zh-Hant": "艾爾伏蒂斯",
  };
  const subtitle = subtitles[language] || "ARCADE   /   1–4P";
  document.querySelector(".kr").textContent = subtitle;
  document.title = subtitles[language] ? "AERVOLTIS · " + subtitle : "AERVOLTIS";
  $("pause").setAttribute("aria-label", L("일시 정지"));
  $("skill").setAttribute("aria-label", L("궁극기"));
}
function picker() {
  return (
    '<button type="button" id="language" aria-haspopup="dialog" aria-label="' +
    L("언어") +
    " · " +
    nativeNames[language] +
    '">' +
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12H21"/></svg>' +
    '<b dir="auto">' +
    nativeNames[language] +
    '</b><span aria-hidden="true">⌄</span></button>'
  );
}
const localeDialog = document.createElement("dialog");
localeDialog.id = "localeDialog";
localeDialog.setAttribute("aria-labelledby", "localeTitle");
document.body.append(localeDialog);
function searchKey(s) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[-_]/gu, " ");
}
function openLanguages() {
  if (localeDialog.open) return;
  localeDialog.innerHTML =
    '<div class="top"><div><em>AERVOLTIS　/　58</em><h1 id="localeTitle"></h1></div><button class="square" id="localeClose">×</button></div>' +
    '<div class="localeFilter"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" autocomplete="off" spellcheck="false" id="localeFilter" dir="auto"><output id="localeCount"></output></div>' +
    '<div id="localeList"></div>';
  $("localeTitle").textContent = L("언어");
  $("localeClose").ariaLabel = L("닫기");
  $("localeClose").onclick = () => localeDialog.close();
  const field = $("localeFilter"),
    list = $("localeList");
  field.placeholder = L("언어") + " / English";
  field.ariaLabel = L("언어");
  const translatedNames = new Intl.DisplayNames([language], { type: "language" });
  const options = localeList.map((code) => {
    const option = document.createElement("button");
    const english = displayNames.of(code);
    const caption = translatedNames.of(code);
    option.type = "button";
    option.dataset.locale = code;
    option.setAttribute("aria-pressed", String(code === language));
    const name = document.createElement("b"),
      label = document.createElement("small");
    name.lang = code;
    name.dir = "auto";
    name.textContent = nativeNames[code];
    label.dir = "auto";
    label.textContent = caption !== nativeNames[code] ? caption : english;
    option.append(name, label);
    option.onclick = () => {
      manualLanguage = true;
      selectLanguage(code);
      renderTitle(guest);
      localeDialog.close();
      $("language").focus({ preventScroll: true });
    };
    list.append(option);
    return { option, query: searchKey([name.textContent, english, caption, code].join(" ")) };
  });
  field.oninput = () => {
    const q = searchKey(field.value.trim());
    let n = 0;
    for (const entry of options) {
      entry.option.hidden = !entry.query.includes(q);
      if (!entry.option.hidden) n++;
    }
    $("localeCount").textContent = n + " / " + options.length;
    list.scrollTop = 0;
  };
  field.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      list.querySelector("button:not([hidden])")?.click();
    }
  };
  field.oninput();
  localeDialog.showModal();
  if (matchMedia("(pointer:fine)").matches) field.focus();
  list.querySelector('[aria-pressed="true"]').scrollIntoView({ block: "nearest" });
}
document.addEventListener("click", (event) => {
  if (event.target.closest("#language")) openLanguages();
});
localeDialog.addEventListener("keydown", (e) => e.stopPropagation());
localeDialog.addEventListener("click", (e) => {
  if (e.target === localeDialog) {
    const r = localeDialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      localeDialog.close();
  }
});
selectLanguage("ko");

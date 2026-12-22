"use strict";
// Names of the 256 resonances, one line per main weapon in the order of the
// support weapons. Other languages join the two weapon names with a cross.
const pairNames = {
  ko: [
    "불벌 떼/화산탄/열 차폐/열 충격/붉은 판결/검은 태양/불뱀/연쇄 연소/불거미/잿빛 추격/대장간/붉은 비단/노을 장막/화룡의 숨결/여우비/불꽃놀이",
    "창기병/산탄 창/창과 방패/빙정 관통/정밀 유폭/지평선 관통/엇갈린 레일/불화살/바느질/기습하는 창/공성추/은빛 바늘/빛의 성벽/용의 창/등불 창/창의 숲",
    "군집 폭격/쑤신 벌집/여왕의 근위대/냉각 추적/여왕의 지목/벌통/독사 떼/불침/거미와 벌/표적 공유/쇠말벌/비단벌레/무리의 장막/새끼 용/반딧불이/벌 폭풍",
    "천사의 화살/별 부스러기/이중 광륜/서리 고리/하늘의 저울/고리 은하/엇갈린 빛/타는 왕관/빛의 그물/되돌아온 빛/종소리/빛의 매듭/성역/용의 고리/혼불/은하수",
    "전기 벌/벼락 파편/축전지/초전도/천벌/자기 폭풍/방전 협곡/플라스마/감전 그물/우레 사냥/뇌신의 망치/전기 실/번개 장막/뇌룡/도깨비불/번개 폭풍",
    "유성 떼/신관 공명/분화구 방벽/얼음 혜성/충돌 예보/별의 무덤/양쪽 충돌/불타는 들판/운석 그물/혜성의 꼬리/지각 붕괴/별똥 베기/대기권/익룡/별빛 포격/유성우",
    "유도 광선/빛의 파편/편광막/차가운 빛/초점/빛을 삼킨 별/측면 조명/돋보기/광섬유/역광/절단기/재단사/오로라 커튼/빛의 용/반사경/백색광",
    "튀는 벌/튀는 파편/고무 방패/빙판/당구왕/소용돌이 핀볼/벽 타기/튀는 불씨/거미줄 핀볼/되튐 사냥/두더지 잡기/엇갈린 가위/거울의 방/용의 춤/거울 도깨비/난반사",
    "홀린 벌 떼/깨진 노래/자장가/얼어붙은 노래/마지막 가사/견인장/이중창/불의 노래/유혹의 그물/돌아온 메아리/북소리/비단 목소리/고요한 물결/용의 노래/밤의 합창/폭풍의 노래",
    "회오리 벌집/칼날 파편/태풍의 눈/눈보라 칼날/참수 바람/소용돌이/옆바람/불 회오리/칼날 그물/역풍/분쇄기/바람 가위/바람막이/용오름/춤추는 등불/대폭풍",
    "피라냐/기뢰밭/산호 방패/심해 한파/작살/심연/먹물 협공/해저 화산/촉수 그물/잠수 사냥/닻 내리기/물살 가르기/해일/바다의 용/초롱아귀/물보라",
    "불나방/불씨 뿌리기/화롯불/얼음과 불/낙인/잿더미 구덩이/양옆 불길/산불/불타는 그물/여우 사냥/용광로/불꽃 베기/불의 장막/쌍룡의 숨결/여우불/불바람",
    "포탄 말벌/파쇄탄/거인의 방패/빙산/거인의 심판/무너진 하늘/산맥 협공/지옥문/쇠사슬/거인의 추격/천지 진동/거인의 가위/산의 장벽/거룡/거인의 횃불/융단 포격",
    "무지개 벌/만화경/수정 방패/서리 결정/일곱 빛 판결/어두운 무지개/빛의 갈림길/불꽃 수정/수정 거미줄/잔상 추격/수정 깨기/무지개 비단/무지개 벽/수정룡/스펙트럼/빛의 꽃",
    "번개 벌레/번개 조각/피뢰침/얼음 번개/신의 손가락/번개 먹는 별/갈래 번개/번갯불 들판/전선 거미/뒤늦은 천둥/천둥 모루/번개 베기/구름 장막/청룡/정전기 요정/뇌우",
    "위성 벌집/우주 파편/궤도 방패/혜성 고리/위성 저격/중력 도움/양극 포격/재돌입/위성망/궤도 추격/위성 낙하/궤도 교차/자기권/용자리/인공별/성운 폭풍",
  ],
  en: [
    "Fire Bees/Lava Shell/Heat Shield/Thermal Shock/Red Verdict/Black Sun/Fire Snake/Chain Burn/Ember Spider/Ash Hunt/The Forge/Scarlet Silk/Sunset Veil/Dragon's Breath/Sunshower/Fireworks",
    "Lance Riders/Grapeshot Lance/Spear and Shield/Ice Piercer/Precision Strike/Beyond the Horizon/Crossing Rails/Flame Arrow/Stitchwork/Ambush Lance/Battering Ram/Silver Needle/Wall of Light/Dragon Lance/Lantern Spear/Forest of Spears",
    "Cluster Raid/Kicked Hive/Queen's Guard/Cryo Lock/Queen's Mark/The Beehive/Viper Swarm/Fire Sting/Web and Sting/Shared Lock/Iron Hornet/Silk Moths/Swarm Curtain/Dragonlings/Fireflies/Bee Storm",
    "Angel Arrows/Stardust/Twin Halo/Frost Ring/Heaven's Scale/Ring Galaxy/Crossed Lights/Burning Crown/Net of Light/Returning Light/Tolling Bell/Knot of Light/Sanctuary/Dragon Ring/Soul Flames/Milky Way",
    "Volt Wasps/Thunder Shards/Capacitor/Superconductor/Divine Wrath/Magnetic Storm/Arc Canyon/Plasma/Live Wire/Thunder Hunt/Thunder God's Hammer/Electric Thread/Lightning Veil/Storm Dragon/Will-o'-the-Wisp/Thunderstorm",
    "Meteor Swarm/Fuse Resonance/Crater Wall/Ice Comet/Impact Forecast/Star Grave/Twin Impact/Burning Fields/Meteor Net/Comet Tail/Crustbreaker/Starfall Cut/Atmosphere/Pterosaur/Starlight Barrage/Meteor Shower",
    "Guided Light/Light Shards/Polarizer/Cold Light/Focal Point/Light Eater/Side Light/Magnifying Glass/Fiber Optic/Backlight/The Cutter/The Tailor/Aurora Curtain/Dragon of Light/Reflector/White Light",
    "Bouncing Bees/Bouncing Shards/Rubber Shield/Thin Ice/Billiard King/Whirlpool Pinball/Wall Runner/Skipping Embers/Web Pinball/Rebound Hunt/Whack-a-Drone/Crossed Scissors/Hall of Mirrors/Dragon Dance/Mirror Sprite/Scattered Light",
    "Charmed Swarm/Broken Song/Lullaby/Frozen Song/Final Verse/Tractor Field/Duet/Fire Song/Net of Temptation/Returning Echo/War Drum/Silken Voice/Still Waters/Dragon Song/Night Choir/Storm Song",
    "Whirling Hive/Blade Shards/Eye of the Typhoon/Blizzard Blades/Headsman's Wind/Maelstrom/Crosswind/Fire Whirl/Razor Net/Headwind/The Grinder/Wind Scissors/Windbreak/Waterspout/Dancing Lantern/Great Storm",
    "Piranhas/Minefield/Coral Shield/Deep Freeze/Harpoon/The Abyss/Ink Ambush/Undersea Volcano/Tentacle Net/Submarine Hunt/Drop Anchor/Cut the Current/Tidal Wave/Sea Dragon/Anglerfish/Sea Spray",
    "Fire Moths/Scattered Embers/Hearth/Ice and Fire/The Brand/Ash Pit/Flanking Flames/Wildfire/Burning Net/Fox Hunt/Blast Furnace/Flame Cut/Curtain of Fire/Twin Dragons/Foxfire/Firestorm",
    "Shell Hornets/Fragmentation Shell/Giant's Shield/Iceberg/Giant's Judgment/Fallen Sky/Mountain Pincer/Hell's Gate/Iron Chain/Giant's Pursuit/Earthshaker/Giant's Shears/Mountain Wall/Colossal Dragon/Giant's Torch/Carpet Shelling",
    "Rainbow Bees/Kaleidoscope/Crystal Shield/Frost Crystal/Sevenfold Verdict/Dark Rainbow/Forked Light/Fire Crystal/Crystal Web/Afterimage Chase/Crystal Breaker/Rainbow Silk/Rainbow Wall/Crystal Dragon/Spectrum/Flower of Light",
    "Lightning Bugs/Bolt Fragments/Lightning Rod/Ice Lightning/Finger of God/Bolt Eater/Forked Lightning/Field of Sparks/Wire Spider/Late Thunder/Thunder Anvil/Lightning Cut/Cloud Cover/Azure Dragon/Static Fairy/Thundershower",
    "Satellite Hive/Space Debris/Orbital Shield/Comet Ring/Orbital Sniper/Gravity Assist/Bipolar Barrage/Re-entry/Satellite Network/Orbital Chase/Satellite Drop/Orbital Crossing/Magnetosphere/Draco's Stars/Artificial Star/Nebula Storm",
  ],
};
for (const code of Object.keys(pairNames)) pairNames[code] = pairNames[code].map((row) => row.split("/")).flat();

import {
  SECTORS,
  INNER_TRAITS,
  MASKS,
  SKILL_TREES,
  SKILL_COMBOS,
  RELICS,
  GACHA_POOL,
  MARKET_ASSETS,
  JJIRASI_POOL,
  NPCS,
  BLIND_FEED_BASE,
  EVENTS,
  ENDINGS,
} from './data.js';
import { sfx } from './sound.js';

const META_KEY = 'yeouido_pangyo_meta_v1';

export class GameEngine {
  constructor() {
    this.meta = this.loadMeta();
    this.state = null;
    this.listeners = [];
  }

  subscribe(fn) {
    this.listeners.push(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state, this.meta);
  }

  loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {
      // ignore storage errors
    }
    return {
      knowhowPoints: 0,
      unlockedNpcs: [],
      runs: 0,
      bestAsset: 0,
      upgrades: {
        seedMoney: 0, // +150만원 per level
        baseSense: 0, // +5 per level
        baseSanity: 0, // +5 per level
      },
    };
  }

  saveMeta() {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(this.meta));
    } catch (_) {
      // ignore
    }
  }

  buyMetaUpgrade(key) {
    const cost = (this.meta.upgrades[key] + 1) * 30;
    if (this.meta.knowhowPoints < cost) return false;
    this.meta.knowhowPoints -= cost;
    this.meta.upgrades[key] += 1;
    this.saveMeta();
    sfx.coin();
    this.notify();
    return true;
  }

  startNewGame({ sectorId, playerName, innerTraitId, isWeeklyChallenge = false }) {
    const sector = SECTORS[sectorId];
    const trait = INNER_TRAITS.find((t) => t.id === innerTraitId) || INNER_TRAITS[0];

    // Apply meta bonuses + NPC diary bonuses
    let bonusCash = this.meta.upgrades.seedMoney * 150;
    let bonusSense = this.meta.upgrades.baseSense * 5;
    let bonusSanity = this.meta.upgrades.baseSanity * 5;
    let bonusRep = 0;
    const startSkills = [];

    if (this.meta.unlockedNpcs.includes('headhunter_j')) bonusCash += 300;
    if (this.meta.unlockedNpcs.includes('junior_min')) bonusRep += 10;
    if (this.meta.unlockedNpcs.includes('mentor_han')) startSkills.push('excel_macro');

    const stats = {
      cash: sector.startStats.cash + bonusCash - (isWeeklyChallenge ? 300 : 0),
      sanity: Math.min(100, sector.startStats.sanity + bonusSanity - (isWeeklyChallenge ? 15 : 0)),
      bossRep: Math.max(0, sector.startStats.bossRep + bonusRep - (isWeeklyChallenge ? 10 : 0)),
      peerRep: Math.max(0, sector.startStats.peerRep + bonusRep),
      health: sector.startStats.health,
      sense: Math.min(100, sector.startStats.sense + bonusSense),
    };

    const market = {};
    for (const a of MARKET_ASSETS) {
      market[a.id] = { ...a, currentPrice: a.price, prevPrice: a.price, changePct: 0 };
    }

    this.state = {
      playerName: playerName?.trim() || '김대리',
      sectorId,
      sector,
      innerTrait: trait,
      currentMask: trait.naturalMask,
      turn: 1,
      maxTurns: 12, // 12턴 = 3분기(월급날 3회) 프로토타입 완주
      phase: 'day', // 'day' | 'night' | 'ending'
      ap: 2,
      maxAp: 2,
      diamonds: 300, // 가챠 재화 (초기 300 = 3회 뽑기 가능)
      stats,
      mechanic: sector.mechanicInit,
      crack: 0,
      suspicion: 0,
      auditRadar: 0,
      skills: startSkills,
      relics: [],
      interviewCount: 0,
      usedAmericanoToday: false,
      darkHeroFlag: false,
      overtimeHours: 0,
      americanosDrunk: 0,
      market,
      portfolio: { pangyo_semi: 0, yeouido_sec: 0, k_coin: 0, peer_startup: 0 },
      currentJjirasi: this.pickJjirasi(),
      currentEvent: null,
      lastResultText: null,
      pendingMinigame: null,
      ending: null,
      isWeeklyChallenge,
      blindFeed: [...BLIND_FEED_BASE],
      logs: [`[${sector.name}]에 출근했습니다. 목표: 살아남아 신분 상승을 이뤄내라!`],
    };

    this.pickDayEvent();
    this.notify();
  }

  pickJjirasi() {
    const item = JJIRASI_POOL[Math.floor(Math.random() * JJIRASI_POOL.length)];
    // 65% chance the rumor is actually true
    const isAccurate = Math.random() < 0.65;
    return {
      ...item,
      isAccurate,
    };
  }

  pickDayEvent() {
    // Turn 2 guaranteed iconic Park Manager Friday 5:40 PM event!
    if (this.state.turn === 2) {
      const park = EVENTS.find((e) => e.id === 'park_friday_540');
      if (park) {
        this.state.currentEvent = park;
        return;
      }
    }
    const pool = EVENTS.filter(
      (e) => (e.sector === 'all' || e.sector === this.state.sectorId) && e.id !== this.state.currentEvent?.id
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] || EVENTS[0];
    this.state.currentEvent = chosen;
  }

  setMask(maskId) {
    if (!MASKS[maskId]) return;
    this.state.currentMask = maskId;
    sfx.click();
    this.notify();
  }

  getRepStatus() {
    const { bossRep, peerRep } = this.state.stats;
    if (bossRep >= 70 && peerRep <= 35) {
      return { id: 'sycophant', label: '간신배 디버프', color: '#f87171', desc: '동료 정보 공유 차단됨' };
    }
    if (peerRep >= 70 && bossRep <= 35) {
      return { id: 'perpetual', label: '만년 대리 디버프', color: '#fb923c', desc: '승진 누락 위기' };
    }
    if (bossRep >= 50 && peerRep >= 50) {
      return { id: 'golden', label: '황금 비율 버프', color: '#34d399', desc: '성과급 +15% & 평판 균형' };
    }
    return { id: 'normal', label: '평범한 직장인', color: '#94a3b8', desc: '눈치껏 생존 중' };
  }

  hasCombo(comboId) {
    const c = SKILL_COMBOS.find((x) => x.id === comboId);
    return c ? c.check(this.state) : false;
  }

  getActiveCombos() {
    return SKILL_COMBOS.filter((c) => c.check(this.state));
  }

  modStat(key, delta) {
    if (!this.state) return;
    let actual = delta;
    // Family frame curse: 50% bossRep loss defense
    if (key === 'bossRep' && delta < 0 && this.state.relics.includes('family_frame')) {
      actual = Math.round(delta * 0.5);
    }
    if (key === 'cash') {
      this.state.stats.cash += actual;
      return;
    }
    this.state.stats[key] = Math.max(0, Math.min(100, this.state.stats[key] + actual));
  }

  modMechanic(delta) {
    this.state.mechanic = Math.max(0, Math.min(100, this.state.mechanic + delta));
  }

  addCrack(amount, usedMaskId) {
    const maskId = usedMaskId || this.state.currentMask;
    const isNatural = this.state.innerTrait.naturalMask === maskId;
    const actual = isNatural ? Math.round(amount * 0.4) : amount;
    this.state.crack = Math.min(100, this.state.crack + actual);

    if (this.state.crack >= 100) {
      this.triggerCrackExplosion();
    }
  }

  triggerCrackExplosion() {
    sfx.crackBurst();
    this.state.crack = 0;
    const isJackpot = Math.random() < 0.45;
    if (isJackpot) {
      this.modStat('sanity', 35);
      this.modStat('peerRep', 20);
      this.modStat('bossRep', -15);
      this.pushBlindFeed(`[속보] '${this.state.playerName}'님, 회의 중 본심 급발진으로 사이다 레전드 등극!`);
      this.state.logs.unshift('💥 [균열 폭발: 사이다 급발진!] 참아왔던 본심을 시원하게 내뱉어 멘탈 +35 회복!');
    } else {
      this.modStat('bossRep', -35);
      this.modStat('sanity', 15);
      this.state.suspicion += 25;
      this.state.logs.unshift('💥 [균열 폭발: 대형 사고!] 임원 앞에서 본심이 터져 상사 평판 -35!');
    }
  }

  rollCheck(basePct) {
    const senseBonus = Math.round((this.state.stats.sense - 50) * 0.4);
    const maskBonus = this.state.currentMask === 'pro' ? 12 : 0;
    const relicBonus = this.state.relics.includes('hhkb') ? 15 : 0;
    const finalPct = Math.max(10, Math.min(95, basePct + senseBonus + maskBonus + relicBonus));
    return Math.random() * 100 < finalPct;
  }

  addRelic(relicId) {
    if (!this.state.relics.includes(relicId)) {
      this.state.relics.push(relicId);
      if (relicId === 'hhkb') {
        this.modStat('sense', 15);
      }
    }
  }

  unlockNpc(npcId) {
    if (!this.meta.unlockedNpcs.includes(npcId)) {
      this.meta.unlockedNpcs.push(npcId);
      this.saveMeta();
    }
  }

  pushBlindFeed(msg) {
    this.state.blindFeed.unshift(msg);
    if (this.state.blindFeed.length > 10) this.state.blindFeed.pop();
  }

  chooseEventOption(choiceIndex) {
    if (this.state.phase !== 'day' || !this.state.currentEvent) return;
    const choice = this.state.currentEvent.choices[choiceIndex];
    if (!choice) return;
    if (choice.require && !choice.require(this.state)) return;

    sfx.click();
    // Apply slight mask crack if current mask mismatches inner trait
    if (this.state.innerTrait.naturalMask !== this.state.currentMask) {
      this.addCrack(MASKS[this.state.currentMask].crackPenalty);
    }

    const resultText = choice.action(this);
    this.state.lastResultText = resultText;
    this.state.logs.unshift(`[${this.state.turn}턴 낮] ${resultText}`);
    this.state.overtimeHours += Math.floor(Math.random() * 14) + 6;
    this.state.americanosDrunk += Math.floor(Math.random() * 5) + 3;

    // Check immediate ending conditions
    if (this.checkCriticalEndings()) {
      this.notify();
      return;
    }

    // Move to night phase
    this.state.phase = 'night';
    this.state.ap = this.state.maxAp;
    this.state.usedAmericanoToday = false;
    this.notify();
  }

  // Night Actions
  pullGacha() {
    if (this.state.diamonds < 100) return null;
    this.state.diamonds -= 100;
    sfx.gachaRoll();

    const totalWeight = GACHA_POOL.reduce((acc, x) => acc + x.weight, 0);
    let r = Math.random() * totalWeight;
    let picked = GACHA_POOL[0];
    for (const item of GACHA_POOL) {
      r -= item.weight;
      if (r <= 0) {
        picked = item;
        break;
      }
    }

    if (picked.rarity === '하이퍼' || picked.rarity === '레전더리') {
      setTimeout(() => sfx.gachaSSR(), 320);
    } else {
      setTimeout(() => sfx.coin(), 250);
    }

    if (picked.type === 'relic') {
      this.addRelic(picked.id);
    } else if (picked.type === 'skill') {
      if (!this.state.skills.includes(picked.id)) this.state.skills.push(picked.id);
    } else if (picked.type === 'buff') {
      this.modStat('bossRep', 25);
      this.unlockNpc('mentor_han');
    } else if (picked.type === 'cash') {
      this.modStat('cash', 150);
    }

    this.state.logs.unshift(`🎰 [가챠] ${picked.title} 획득!`);
    this.notify();
    return picked;
  }

  useAmericanoRelic() {
    if (!this.state.relics.includes('iced_americano') || this.state.usedAmericanoToday) return false;
    this.state.usedAmericanoToday = true;
    this.modStat('health', -5);
    this.state.ap += 2;
    this.state.americanosDrunk += 2;
    sfx.coin();
    this.state.logs.unshift('🧋 [아이스 아메리카노 수혈팩] 건강 -5, 밤 행동력(AP) +2!');
    this.notify();
    return true;
  }

  learnSkill(skillId) {
    if (this.state.ap < 1 || this.state.skills.includes(skillId)) return false;
    this.state.ap -= 1;
    this.state.skills.push(skillId);
    sfx.success();
    // Find skill name
    let sName = skillId;
    for (const tree of Object.values(SKILL_TREES)) {
      const f = tree.skills.find((s) => s.id === skillId);
      if (f) sName = f.name;
    }
    this.state.logs.unshift(`📘 [직무 역량 습득] '${sName}' 스킬을 장착했습니다.`);
    this.notify();
    return true;
  }

  buyAsset(assetId) {
    const asset = this.state.market[assetId];
    if (!asset || this.state.ap < 1 || this.state.stats.cash < asset.currentPrice) return false;
    this.state.ap -= 1;
    this.modStat('cash', -asset.currentPrice);
    this.state.portfolio[assetId] = (this.state.portfolio[assetId] || 0) + 1;
    sfx.coin();
    this.state.logs.unshift(`📈 [투자] ${asset.name} 1주 매수 (${asset.currentPrice}만원)`);
    this.notify();
    return true;
  }

  sellAsset(assetId) {
    const asset = this.state.market[assetId];
    if (!asset || (this.state.portfolio[assetId] || 0) <= 0) return false;
    this.state.portfolio[assetId] -= 1;
    this.modStat('cash', asset.currentPrice);
    sfx.coin();
    this.state.logs.unshift(`💰 [매도] ${asset.name} 1주 익절/손절 (+${asset.currentPrice}만원)`);
    this.notify();
    return true;
  }

  restAtHome() {
    if (this.state.ap < 1) return false;
    this.state.ap -= 1;
    this.modStat('health', 12);
    this.modStat('sanity', 12);
    this.state.crack = Math.max(0, this.state.crack - 15);
    sfx.success();
    this.state.logs.unshift('🛌 [집에서 딥슬립] 건강 +12, 멘탈 +12, 균열 -15%');
    this.notify();
    return true;
  }

  resolveDinnerRoulette(scoreZone) {
    this.state.pendingMinigame = null;
    if (scoreZone === 'jackpot') {
      sfx.gachaSSR();
      this.modStat('health', 20);
      this.modStat('sanity', 25);
      this.modStat('bossRep', 15);
      this.state.diamonds += 120;
      this.state.logs.unshift('🥩 [법카 잭팟!] 한우 오마카세 + 비밀 승진 내정자 명단 확보! (다이아 +120)');
    } else if (scoreZone === 'good') {
      sfx.success();
      this.modStat('bossRep', 10);
      this.modStat('sanity', 10);
      this.state.diamonds += 50;
      this.state.logs.unshift('🍻 [무난한 회식] 부장님 기분 좋음! (상사 평판 +10, 다이아 +50)');
    } else {
      sfx.danger();
      this.modStat('health', -15);
      this.modStat('sanity', -10);
      this.state.logs.unshift('🤢 [회식 참사] 폭탄주 원샷 후 다음 날 숙취 지옥...');
    }
    this.notify();
  }

  getTotalNetWorth() {
    let stockVal = 0;
    for (const [id, qty] of Object.entries(this.state.portfolio)) {
      stockVal += (this.state.market[id]?.currentPrice || 0) * qty;
    }
    return this.state.stats.cash + stockVal;
  }

  nextTurn() {
    if (this.state.phase !== 'night') return;

    // 1. Update market prices based on jjirasi + volatility
    const j = this.state.currentJjirasi;
    for (const asset of Object.values(this.state.market)) {
      asset.prevPrice = asset.currentPrice;
      let dir = Math.random() < 0.5 ? 1 : -1;
      if (j && j.assetId === asset.id) {
        dir = j.isAccurate ? j.realDirection : -j.realDirection;
      }
      const swing = (0.15 + Math.random() * asset.volatility) * dir;
      asset.currentPrice = Math.max(15, Math.round(asset.currentPrice * (1 + swing)));
      asset.changePct = Math.round(((asset.currentPrice - asset.prevPrice) / asset.prevPrice) * 100);
    }
    this.state.currentJjirasi = this.pickJjirasi();

    // 2. Relic passive effects
    if (this.state.relics.includes('ergonomic_chair')) {
      this.modStat('health', 3);
    }
    if (this.state.relics.includes('corp_card_copy')) {
      this.state.auditRadar = Math.min(100, this.state.auditRadar + 5);
    }

    // 3. Payday every 4 turns
    if (this.state.turn % 4 === 0) {
      const repStatus = this.getRepStatus();
      const bonusMult = repStatus.id === 'golden' ? 1.15 : 1.0;
      const salary = Math.round(this.state.sector.baseSalary * bonusMult);
      const expenseDiscount = this.state.relics.includes('corp_card_copy') ? 30 : 0;
      const expense = Math.max(50, this.state.sector.fixedExpense - expenseDiscount);
      const net = salary - expense;
      this.modStat('cash', net);
      this.state.diamonds += 100;
      sfx.coin();
      this.state.logs.unshift(
        `💸 [월급날 정산] 급여 +${salary}만 - 고정비(월세·학자금·용돈) ${expense}만 = 순수입 +${net}만원! (다이아 +100)`
      );
    }

    // 4. Check FIRE / Scout / End of 12 turns
    if (this.getTotalNetWorth() >= 10000) {
      this.triggerEnding('fire_exit');
      return;
    }
    if (this.state.interviewCount >= 3) {
      this.triggerEnding('scout_jump');
      return;
    }
    if (this.checkCriticalEndings()) return;

    if (this.state.turn >= this.state.maxTurns) {
      if (this.state.darkHeroFlag) {
        this.triggerEnding('dark_hero');
      } else {
        this.triggerEnding('executive');
      }
      return;
    }

    // Advance turn
    this.state.turn += 1;
    this.state.phase = 'day';
    this.state.lastResultText = null;
    this.pickDayEvent();
    this.notify();
  }

  checkCriticalEndings() {
    if (this.state.stats.sanity <= 0) {
      this.triggerEnding('sanity_zero');
      return true;
    }
    if (this.state.stats.health <= 0) {
      this.triggerEnding('health_zero');
      return true;
    }
    if (this.state.stats.cash <= -1000) {
      this.triggerEnding('bankrupt');
      return true;
    }
    return false;
  }

  triggerEnding(endingId) {
    const ending = ENDINGS[endingId] || ENDINGS.executive;
    this.state.phase = 'ending';
    this.state.ending = ending;

    const netWorth = this.getTotalNetWorth();
    const earnedPoints = Math.max(20, Math.round(this.state.turn * 8 + netWorth / 100));
    this.meta.knowhowPoints += earnedPoints;
    this.meta.runs += 1;
    if (netWorth > this.meta.bestAsset) this.meta.bestAsset = netWorth;
    this.saveMeta();

    this.state.earnedKnowhow = earnedPoints;
    this.pushBlindFeed(`[속보] '${this.state.playerName}'님, [${ending.title}] 달성! (순자산 ${netWorth.toLocaleString()}만원)`);
    sfx.gachaSSR();
    this.notify();
  }
}

import {
  SECTORS,
  INNER_TRAITS,
  MASKS,
  SKILL_TREES,
  SKILL_COMBOS,
  RELICS,
  NPCS,
  BLIND_FEED_BASE,
} from './data.js';
import { GameEngine } from './engine.js';
import { sfx } from './sound.js';

const engine = new GameEngine();
const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const tickerTrack = document.getElementById('blind-ticker-track');

let lobbyState = {
  sectorId: 'pangyo',
  playerName: '김대리',
  innerTraitId: 'honest',
  isWeeklyChallenge: false,
};

let nightTab = 'gacha'; // 'gacha' | 'market' | 'skills' | 'logs'
let lastGachaResult = null;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function updateTicker(feed) {
  const list = feed && feed.length ? feed : BLIND_FEED_BASE;
  tickerTrack.textContent = list.join('   •   ');
}

function openModal(html, extraClass = '') {
  modalRoot.innerHTML = `<div class="modal-box ${extraClass}">${html}</div>`;
  modalRoot.classList.remove('hidden');
}

function closeModal() {
  modalRoot.classList.add('hidden');
  modalRoot.innerHTML = '';
}

modalRoot.addEventListener('click', (e) => {
  if (e.target === modalRoot) closeModal();
});

let cachedPortalGames = null;
async function openKSnackMenuModal() {
  sfx.click();
  if (!cachedPortalGames) {
    try {
      const res = await fetch('/games.json');
      if (res.ok) cachedPortalGames = await res.json();
    } catch (_) {
      cachedPortalGames = [];
    }
  }
  const otherGames = (cachedPortalGames || [])
    .filter((g) => g.status === 'live' && g.id !== 'office')
    .slice(0, 6);

  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
      <h3 style="font-size:16px; font-weight:800;">🍿 K-스낵게임즈 메뉴</h3>
      <button id="btn-close-kmenu" class="mini-btn">✕ 닫기</button>
    </div>

    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
      <a href="https://ksnackgames.com" class="btn btn-primary" style="text-decoration:none; display:block;">
        🏠 K-스낵게임즈 포털 홈으로 이동
      </a>
      ${
        engine.state
          ? `<button id="btn-kmenu-lobby" class="btn" style="text-align:center;">🔄 타이틀(섹터 선택)로 돌아가기</button>`
          : ''
      }
      <button id="btn-kmenu-meta" class="btn" style="text-align:center;">📒 인맥 · 환생 강화 보기</button>
    </div>

    <div style="font-size:12px; font-weight:800; color:var(--muted); margin-bottom:6px;">다른 K-스낵 게임 바로가기</div>
    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:6px;">
      ${
        otherGames.length
          ? otherGames
              .map(
                (g) => `
          <a href="${esc(g.url)}" style="display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:10px; background:var(--surface-2); border:1px solid var(--border); text-decoration:none; color:var(--text);">
            <span style="font-size:20px;">${g.thumbEmoji || '🎮'}</span>
            <div style="flex:1; min-width:0;">
              <div style="font-size:12.5px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(g.title)}</div>
              <div style="font-size:11px; color:var(--muted);">${esc(g.categoryLabel || '')} · ${esc(g.playTime || '')}</div>
            </div>
            <span style="font-size:11px; color:var(--accent); font-weight:700;">▶</span>
          </a>`
              )
              .join('')
          : `<div style="font-size:12px; color:var(--muted);">포털에서 더 많은 게임을 만나보세요!</div>`
      }
    </div>
  `);

  document.getElementById('btn-close-kmenu').addEventListener('click', closeModal);
  document.getElementById('btn-kmenu-meta').addEventListener('click', openMetaModal);
  const lobbyBtn = document.getElementById('btn-kmenu-lobby');
  if (lobbyBtn) {
    lobbyBtn.addEventListener('click', () => {
      closeModal();
      engine.state = null;
      renderLobby();
    });
  }
}

// ---------------- LOBBY ----------------
function renderLobby() {
  updateTicker(BLIND_FEED_BASE);
  const meta = engine.meta;

  appEl.innerHTML = `
    <div class="hud-top">
      <a href="https://ksnackgames.com" class="pill" style="text-decoration:none; color:var(--text);">🍿 ksnackgames.com</a>
      <button id="btn-ksnack-menu" class="mini-btn" style="padding:6px 10px;">☰ 메뉴</button>
    </div>

    <div class="hero-header" style="padding-top:6px;">
      <div class="hero-kicker">K-OFFICE DECKBUILDING ROGUELITE</div>
      <h1 class="hero-title">대한민국 직장인 생존기<br/>여의도에서 판교까지</h1>
      <p class="hero-sub">낮의 하이퍼리얼리즘 생존 × 밤의 도파민 가챠 & 재테크</p>
    </div>

    <div class="card" style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:13px; font-weight:800;">1. 기본 프로필 설정</span>
        <span class="pill" style="color:var(--gold);">노하우 ${meta.knowhowPoints} pt</span>
      </div>
      <div class="input-row">
        <input id="inp-name" class="text-input" value="${esc(lobbyState.playerName)}" maxlength="10" placeholder="직장인 닉네임 (예: 김대리)" />
        <select id="sel-trait" class="select-input">
          ${INNER_TRAITS.map(
            (t) => `<option value="${t.id}" ${lobbyState.innerTraitId === t.id ? 'selected' : ''}>본심: ${t.name}</option>`
          ).join('')}
        </select>
      </div>
      <label style="display:flex; align-items:center; gap:8px; font-size:12px; color:#cbd5e1; cursor:pointer;">
        <input type="checkbox" id="chk-weekly" ${lobbyState.isWeeklyChallenge ? 'checked' : ''} />
        <span>🔥 주간 챌린지 모드 (악덕 상사 & 마이너스 스타트 · 랭킹전 규칙)</span>
      </label>
    </div>

    <div style="display:flex; flex-direction:column; gap:8px;">
      <div style="font-size:13px; font-weight:800; padding-left:4px;">2. 시작 섹터 선택</div>
      ${Object.values(SECTORS)
        .map(
          (s) => `
        <div class="sector-card ${lobbyState.sectorId === s.id ? 'selected' : ''}" data-sector="${s.id}">
          <div class="sector-top">
            <span class="sector-name" style="color:${s.themeColor};">${s.name}</span>
            <span class="pill">${s.badge}</span>
          </div>
          <div style="font-size:12px; font-weight:700; color:#e2e8f0;">${s.subtitle}</div>
          <div class="sector-desc">${s.description}</div>
          <div style="font-size:11px; color:var(--muted); margin-top:6px;">
            월급 ${s.baseSalary}만 / 고정비 ${s.fixedExpense}만 · 핵심: ${s.mechanicLabel}
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div style="display:flex; gap:8px;">
      <button id="btn-meta" class="btn" style="flex:1; text-align:center;">📒 인맥 · 환생 강화</button>
      <button id="btn-start" class="btn btn-primary" style="flex:1.5;">출근하기 (게임 시작) ▶</button>
    </div>
  `;

  document.getElementById('inp-name').addEventListener('input', (e) => {
    lobbyState.playerName = e.target.value;
  });
  document.getElementById('sel-trait').addEventListener('change', (e) => {
    lobbyState.innerTraitId = e.target.value;
  });
  document.getElementById('chk-weekly').addEventListener('change', (e) => {
    lobbyState.isWeeklyChallenge = e.target.checked;
  });

  appEl.querySelectorAll('.sector-card').forEach((card) => {
    card.addEventListener('click', () => {
      sfx.click();
      lobbyState.sectorId = card.dataset.sector;
      renderLobby();
    });
  });

  document.getElementById('btn-ksnack-menu').addEventListener('click', openKSnackMenuModal);
  document.getElementById('btn-meta').addEventListener('click', openMetaModal);
  document.getElementById('btn-start').addEventListener('click', () => {
    sfx.success();
    nightTab = 'gacha';
    lastGachaResult = null;
    engine.startNewGame(lobbyState);
  });
}

function openMetaModal() {
  const m = engine.meta;
  const upg = m.upgrades;
  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
      <h3 style="font-size:16px; font-weight:800;">📒 인맥 다이어리 & 환생 계승</h3>
      <span class="pill" style="color:var(--gold);">보유 ${m.knowhowPoints} pt</span>
    </div>
    <div style="font-size:12px; color:var(--muted); margin-bottom:12px;">
      누적 플레이 ${m.runs}회 · 최고 순자산 ${m.bestAsset.toLocaleString()}만원
    </div>

    <div style="font-size:12px; font-weight:700; margin-bottom:6px;">업무 노하우 영구 강화</div>
    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:14px;">
      ${[
        { key: 'seedMoney', label: '초기 시드머니 +150만원', lv: upg.seedMoney },
        { key: 'baseSense', label: '초기 눈치 스탯 +5', lv: upg.baseSense },
        { key: 'baseSanity', label: '초기 멘탈 스탯 +5', lv: upg.baseSanity },
      ]
        .map((u) => {
          const cost = (u.lv + 1) * 30;
          return `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--surface-2); padding:8px 10px; border-radius:9px;">
            <div>
              <div style="font-size:12px; font-weight:700;">${u.label} (Lv.${u.lv})</div>
            </div>
            <button class="mini-btn" data-upg="${u.key}" ${m.knowhowPoints < cost ? 'disabled' : ''}>강화 (${cost}pt)</button>
          </div>`;
        })
        .join('')}
    </div>

    <div style="font-size:12px; font-weight:700; margin-bottom:6px;">해금된 전 직장 인맥 (${m.unlockedNpcs.length}/${NPCS.length})</div>
    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:14px;">
      ${NPCS.map((n) => {
        const unlocked = m.unlockedNpcs.includes(n.id);
        return `
        <div style="padding:8px 10px; border-radius:9px; border:1px solid var(--border); opacity:${unlocked ? 1 : 0.45};">
          <div style="font-size:12px; font-weight:800;">${unlocked ? '✅' : '🔒'} ${n.name} <span style="color:var(--muted); font-weight:400;">(${n.role})</span></div>
          <div style="font-size:11px; color:var(--accent); margin-top:2px;">${n.bonusDesc}</div>
        </div>`;
      }).join('')}
    </div>

    <button id="btn-close-meta" class="btn btn-primary">닫기</button>
  `);

  modalRoot.querySelectorAll('[data-upg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine.buyMetaUpgrade(btn.dataset.upg);
      openMetaModal();
    });
  });
  document.getElementById('btn-close-meta').addEventListener('click', closeModal);
}

// ---------------- GAME HUD ----------------
function renderGame(s) {
  updateTicker(s.blindFeed);

  if (s.phase === 'ending') {
    renderEnding(s);
    return;
  }

  if (s.pendingMinigame === 'dinner_roulette') {
    setTimeout(() => openDinnerRoulette(), 60);
  }

  const repStatus = engine.getRepStatus();
  const netWorth = engine.getTotalNetWorth();
  const activeCombos = engine.getActiveCombos();

  appEl.innerHTML = `
    <!-- Top Bar -->
    <div class="hud-top">
      <div>
        <span class="pill" style="color:${s.sector.themeColor};">${s.sector.name}</span>
        <span class="pill">${s.turn}/${s.maxTurns}턴 · ${s.phase === 'day' ? '☀️ 낮' : '🌙 밤'}</span>
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        <span class="pill" style="color:var(--gold);">💎 ${s.diamonds}</span>
        <button id="btn-mute" class="mini-btn">${sfx.muted ? '🔇' : '🔊'}</button>
        <button id="btn-ksnack-menu" class="mini-btn">☰ 메뉴</button>
      </div>
    </div>

    <!-- 5 Core Stats + Sector Mechanic -->
    <div class="card" style="padding:10px; display:flex; flex-direction:column; gap:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:12px; font-weight:800;">${esc(s.playerName)} <span style="color:var(--muted); font-weight:500;">(${s.innerTrait.name})</span></span>
        <span class="pill" style="color:${repStatus.color}; border-color:${repStatus.color};">${repStatus.label}</span>
      </div>

      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-label"><span>통장 잔고</span><span>순자산 ${netWorth.toLocaleString()}</span></div>
          <div class="stat-val" style="color:${s.stats.cash < 0 ? 'var(--red)' : 'var(--gold)'};">${s.stats.cash.toLocaleString()}만</div>
        </div>
        <div class="stat-box">
          <div class="stat-label"><span>멘탈</span><span>${s.stats.sanity <= 20 ? '광기해금!' : ''}</span></div>
          <div class="stat-val" style="color:${s.stats.sanity <= 25 ? 'var(--red)' : 'var(--accent)'};">${s.stats.sanity}</div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.stats.sanity}%; background:var(--accent);"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label"><span>건강</span></div>
          <div class="stat-val" style="color:${s.stats.health <= 25 ? 'var(--red)' : 'var(--green)'};">${s.stats.health}</div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.stats.health}%; background:var(--green);"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label"><span>상사 평판</span></div>
          <div class="stat-val">${s.stats.bossRep}</div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.stats.bossRep}%; background:#c084fc;"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label"><span>동료 평판</span></div>
          <div class="stat-val">${s.stats.peerRep}</div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.stats.peerRep}%; background:#60a5fa;"></div></div>
        </div>
        <div class="stat-box">
          <div class="stat-label"><span>눈치</span></div>
          <div class="stat-val" style="color:#fde047;">${s.stats.sense}</div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.stats.sense}%; background:#fde047;"></div></div>
        </div>
      </div>

      <!-- Crack & Sector Mechanic & Audit -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:11px;">
        <div>
          <div style="display:flex; justify-content:space-between;">
            <span>🎭 가면 균열</span><span style="color:${s.crack >= 75 ? 'var(--red)' : 'var(--orange)'};">${s.crack}%</span>
          </div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.crack}%; background:var(--orange);"></div></div>
        </div>
        <div>
          <div style="display:flex; justify-content:space-between;">
            <span>🏢 ${s.sector.mechanicLabel}</span><span>${s.mechanic}%</span>
          </div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${s.mechanic}%; background:${s.sector.themeColor};"></div></div>
        </div>
      </div>

      ${
        s.relics.length || activeCombos.length || s.interviewCount > 0
          ? `<div style="display:flex; flex-wrap:wrap; gap:4px; padding-top:2px;">
              ${s.relics.map((rid) => `<span class="pill" title="${esc(RELICS[rid].desc)}">${RELICS[rid].icon} ${RELICS[rid].name}</span>`).join('')}
              ${activeCombos.map((c) => `<span class="pill" style="color:var(--green); border-color:var(--green);">⚡ ${c.name}</span>`).join('')}
              ${s.interviewCount > 0 ? `<span class="pill" style="color:var(--gold);">🛫 면접반차 ${s.interviewCount}/3</span>` : ''}
              ${s.auditRadar > 0 ? `<span class="pill" style="color:var(--red);">🚨 감사레이더 ${s.auditRadar}%</span>` : ''}
            </div>`
          : ''
      }
    </div>

    <!-- Mask Switcher -->
    <div>
      <div style="font-size:11px; color:var(--muted); margin-bottom:4px; display:flex; justify-content:space-between;">
        <span>사회적 가면 장착 (본심과 다르면 균열 상승)</span>
        <span>${s.turn % 4 === 0 ? '💸 이번 턴 종료 시 월급날!' : `월급날까지 ${4 - (s.turn % 4)}턴`}</span>
      </div>
      <div class="mask-strip">
        ${Object.values(MASKS)
          .map(
            (m) => `
          <button class="mask-btn ${s.currentMask === m.id ? 'active' : ''}" data-mask="${m.id}">
            <div style="font-size:16px;">${m.icon}</div>
            <div style="font-weight:700; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.name.split(' ').slice(-1)[0]}</div>
          </button>
        `
          )
          .join('')}
      </div>
    </div>

    <!-- Phase Content -->
    ${s.phase === 'day' ? renderDayPhase(s) : renderNightPhase(s)}
  `;

  document.getElementById('btn-ksnack-menu').addEventListener('click', openKSnackMenuModal);
  document.getElementById('btn-mute').addEventListener('click', () => {
    sfx.toggleMute();
    renderGame(engine.state);
  });

  appEl.querySelectorAll('[data-mask]').forEach((btn) => {
    btn.addEventListener('click', () => engine.setMask(btn.dataset.mask));
  });

  bindPhaseEvents(s);
}

function renderDayPhase(s) {
  const ev = s.currentEvent;
  const showSenseHint = s.stats.sense >= 55;
  return `
    <div class="card">
      <div class="event-chapter">${esc(ev.chapterTag)}</div>
      <h2 class="event-title">${esc(ev.title)}</h2>
      <div class="event-body">${esc(ev.text)}</div>
      ${
        showSenseHint && ev.senseHint
          ? `<div class="sense-box">👁️ ${esc(ev.senseHint)}</div>`
          : `<div class="sense-box" style="opacity:0.5;">🔒 눈치 55 이상이면 행간의 숨은 의도가 보입니다.</div>`
      }
      <div class="choice-list">
        ${ev.choices
          .map((c, idx) => {
            const unlocked = !c.require || c.require(s);
            return `
            <button class="btn" data-choice="${idx}" ${unlocked ? '' : 'disabled'}>
              ${c.tag ? `<span class="choice-tag">${esc(c.tag)}</span><br/>` : ''}
              <span>${esc(c.label)}</span>
              ${
                !unlocked
                  ? `<div class="choice-effect" style="color:var(--red);">🔒 ${esc(c.requireText)}</div>`
                  : c.effectDesc
                  ? `<div class="choice-effect">${esc(c.effectDesc)}</div>`
                  : ''
              }
            </button>
          `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderNightPhase(s) {
  const hasAmericano = s.relics.includes('iced_americano') && !s.usedAmericanoToday;

  return `
    ${
      s.lastResultText
        ? `<div class="card" style="border-color:var(--accent); background:#111c2d;">
            <div style="font-size:11px; color:var(--accent); font-weight:700;">낮 업무 결과</div>
            <div style="font-size:13px; margin-top:4px; line-height:1.5;">${esc(s.lastResultText)}</div>
          </div>`
        : ''
    }

    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-size:13px; font-weight:800;">🌙 퇴근 후 밤의 트랙 · 남은 AP: <span style="color:var(--gold);">${s.ap}</span></span>
      ${
        hasAmericano
          ? `<button id="btn-use-americano" class="mini-btn" style="border-color:var(--gold); color:var(--gold);">🧋 아아 수혈 (AP+2)</button>`
          : ''
      }
    </div>

    <div class="tabs">
      <button class="tab-btn ${nightTab === 'gacha' ? 'active' : ''}" data-tab="gacha">🎰 가챠</button>
      <button class="tab-btn ${nightTab === 'market' ? 'active' : ''}" data-tab="market">📈 재테크</button>
      <button class="tab-btn ${nightTab === 'skills' ? 'active' : ''}" data-tab="skills">📘 스킬</button>
      <button class="tab-btn ${nightTab === 'logs' ? 'active' : ''}" data-tab="logs">🛌 휴식/로그</button>
    </div>

    <div class="card">
      ${renderNightTabBody(s)}
    </div>

    <button id="btn-next-turn" class="btn btn-primary">다음 날 출근하기 (${s.turn + 1}턴) ☀️</button>
  `;
}

function renderNightTabBody(s) {
  if (nightTab === 'gacha') {
    return `
      <div style="text-align:center; padding:6px 0;">
        <div style="font-size:15px; font-weight:800; color:var(--gold);">[인생은 한 방] 헤드헌팅 & 사내 공모 가챠</div>
        <div style="font-size:12px; color:var(--muted); margin:6px 0 12px;">
          S급 낙하산, 전설의 해피해킹 키보드, 히든 스킬을 뽑아 판을 뒤집으세요!
        </div>
        <button id="btn-pull-gacha" class="btn btn-gold" ${s.diamonds < 100 ? 'disabled' : ''}>
          💎 100 다이아로 1회 뽑기 (보유: ${s.diamonds})
        </button>
        ${
          lastGachaResult
            ? `<div style="margin-top:12px; padding:10px; border-radius:10px; border:1px solid var(--gold); background:rgba(251,191,36,0.1);">
                <div style="font-size:13px; font-weight:800; color:var(--gold);">${esc(lastGachaResult.title)}</div>
                <div style="font-size:12px; margin-top:3px;">${esc(lastGachaResult.sub)}</div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  if (nightTab === 'market') {
    const j = s.currentJjirasi;
    const canVerify = s.stats.sense >= 70 || s.relics.includes('blind_account');
    return `
      <div style="margin-bottom:10px; padding:9px; border-radius:9px; background:rgba(168,85,247,0.12); border:1px solid rgba(168,85,247,0.35);">
        <div style="font-size:11px; font-weight:800; color:#d8b4fe;">📰 이번 분기 찌라시 (눈치/블라인드 판별)</div>
        <div style="font-size:12.5px; margin-top:3px;">"${esc(j.text)}"</div>
        <div style="font-size:11px; color:var(--muted); margin-top:4px;">
          ${
            canVerify
              ? j.isAccurate
                ? '👁️ [눈치 포착] 이 찌라시는 실제 내부 정보일 확률이 매우 높습니다!'
                : '👁️ [눈치 포착] 냄새가 납니다... 개미 털기용 가짜 찌라시일 가능성이 큽니다!'
              : '🔒 눈치 70 이상 또는 [블라인드 계정] 보유 시 진위 판별 가능'
          }
        </div>
      </div>

      ${Object.values(s.market)
        .map((a) => {
          const owned = s.portfolio[a.id] || 0;
          const up = a.changePct >= 0;
          return `
          <div class="market-row">
            <div style="flex:1;">
              <div style="font-size:13px; font-weight:700;">${esc(a.name)}</div>
              <div style="font-size:11px; color:var(--muted);">
                현재가 <b style="color:var(--text);">${a.currentPrice}만</b>
                <span style="color:${up ? 'var(--red)' : 'var(--accent)'};">(${up ? '▲' : '▼'}${Math.abs(a.changePct)}%)</span>
                · 보유 ${owned}주
              </div>
            </div>
            <div style="display:flex; gap:4px;">
              <button class="mini-btn" data-buy="${a.id}" ${s.ap < 1 || s.stats.cash < a.currentPrice ? 'disabled' : ''}>매수(1AP)</button>
              <button class="mini-btn" data-sell="${a.id}" ${owned <= 0 ? 'disabled' : ''}>매도</button>
            </div>
          </div>`;
        })
        .join('')}
    `;
  }

  if (nightTab === 'skills') {
    return `
      <div style="font-size:12px; font-weight:800; margin-bottom:6px; color:var(--green);">⚡ 시너지 콤보 현황</div>
      <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:12px;">
        ${SKILL_COMBOS.map((c) => {
          const active = c.check(s);
          return `
          <div style="padding:7px 9px; border-radius:8px; background:var(--surface-2); border:1px solid ${active ? 'var(--green)' : 'var(--border)'}; font-size:11px;">
            <div style="font-weight:800; color:${active ? 'var(--green)' : 'var(--text)'};">${active ? '✅ [발동중]' : '▫️'} ${c.name}</div>
            <div style="color:var(--muted);">${c.conditionText} → ${c.effect}</div>
          </div>`;
        }).join('')}
      </div>

      <div style="font-size:12px; font-weight:800; margin-bottom:6px;">📘 4대 직무 역량 트리 (습득 시 1 AP)</div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${Object.values(SKILL_TREES)
          .map(
            (tree) => `
          <div>
            <div style="font-size:11px; font-weight:800; color:${tree.color}; margin-bottom:4px;">${tree.name}</div>
            <div style="display:flex; flex-direction:column; gap:4px;">
              ${tree.skills
                .map((sk) => {
                  const has = s.skills.includes(sk.id);
                  return `
                  <div style="display:flex; justify-content:space-between; align-items:center; background:var(--surface-2); padding:7px 9px; border-radius:8px;">
                    <div>
                      <div style="font-size:12px; font-weight:700;">${has ? '✅ ' : ''}${sk.name}</div>
                      <div style="font-size:10.5px; color:var(--muted);">${sk.desc}</div>
                    </div>
                    <button class="mini-btn" data-learn="${sk.id}" ${has || s.ap < 1 ? 'disabled' : ''}>${has ? '보유중' : '습득'}</button>
                  </div>`;
                })
                .join('')}
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  return `
    <div style="display:flex; flex-direction:column; gap:10px;">
      <button id="btn-rest" class="btn" ${s.ap < 1 ? 'disabled' : ''}>
        🛌 집에서 딥슬립 (1 AP 소모 · 건강 +12, 멘탈 +12, 균열 -15%)
      </button>
      <div style="font-size:12px; font-weight:800;">📜 최근 사내 생존 로그</div>
      <div style="display:flex; flex-direction:column; gap:5px; max-height:200px; overflow-y:auto;">
        ${s.logs.slice(0, 12).map((l) => `<div style="font-size:11.5px; color:#cbd5e1; padding:5px 8px; background:var(--surface-2); border-radius:7px;">${esc(l)}</div>`).join('')}
      </div>
    </div>
  `;
}

function bindPhaseEvents(s) {
  if (s.phase === 'day') {
    appEl.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.chooseEventOption(Number(btn.dataset.choice));
      });
    });
  } else if (s.phase === 'night') {
    appEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        nightTab = btn.dataset.tab;
        renderGame(engine.state);
      });
    });

    const amBtn = document.getElementById('btn-use-americano');
    if (amBtn) amBtn.addEventListener('click', () => engine.useAmericanoRelic());

    const gachaBtn = document.getElementById('btn-pull-gacha');
    if (gachaBtn) {
      gachaBtn.addEventListener('click', () => {
        const res = engine.pullGacha();
        if (res) {
          lastGachaResult = res;
          renderGame(engine.state);
        }
      });
    }

    appEl.querySelectorAll('[data-buy]').forEach((b) =>
      b.addEventListener('click', () => engine.buyAsset(b.dataset.buy))
    );
    appEl.querySelectorAll('[data-sell]').forEach((b) =>
      b.addEventListener('click', () => engine.sellAsset(b.dataset.sell))
    );
    appEl.querySelectorAll('[data-learn]').forEach((b) =>
      b.addEventListener('click', () => engine.learnSkill(b.dataset.learn))
    );

    const restBtn = document.getElementById('btn-rest');
    if (restBtn) restBtn.addEventListener('click', () => engine.restAtHome());

    document.getElementById('btn-next-turn').addEventListener('click', () => {
      sfx.click();
      engine.nextTurn();
    });
  }
}

// ---------------- DINNER ROULETTE MINIGAME ----------------
function openDinnerRoulette() {
  openModal(`
    <h3 style="font-size:16px; font-weight:800;">🥩 회식 룰렛 & 법카 잭팟!</h3>
    <p style="font-size:12px; color:var(--muted); margin-top:4px;">
      부장님의 기분이 최고조일 때(중앙 황금 구간) [법카 긁기!] 버튼을 누르세요!
    </p>
    <div class="roulette-track">
      <div class="roulette-zone"></div>
      <div id="roulette-cursor" class="roulette-cursor" style="left:0%;"></div>
    </div>
    <button id="btn-stop-roulette" class="btn btn-gold">지금 법카 긁기! 💳</button>
  `);

  let pos = 0;
  let dir = 1;
  const cursor = document.getElementById('roulette-cursor');
  const timer = setInterval(() => {
    pos += dir * 3.2;
    if (pos >= 98) {
      pos = 98;
      dir = -1;
    } else if (pos <= 0) {
      pos = 0;
      dir = 1;
    }
    if (cursor) cursor.style.left = `${pos}%`;
  }, 20);

  document.getElementById('btn-stop-roulette').addEventListener('click', () => {
    clearInterval(timer);
    closeModal();
    if (pos >= 38 && pos <= 62) {
      engine.resolveDinnerRoulette('jackpot');
    } else if (pos >= 20 && pos <= 80) {
      engine.resolveDinnerRoulette('good');
    } else {
      engine.resolveDinnerRoulette('fail');
    }
  });
}

// ---------------- ENDING & BUSINESS CARD ----------------
function renderEnding(s) {
  const netWorth = engine.getTotalNetWorth();
  const rankIdx = Math.min(3, Math.floor(s.turn / 4));
  const rankTitle = s.sector.ranks[rankIdx] || '수석팀장';

  appEl.innerHTML = `
    <div class="hud-top">
      <a href="https://ksnackgames.com" class="pill" style="text-decoration:none; color:var(--text);">🍿 ksnackgames.com</a>
      <button id="btn-ksnack-menu" class="mini-btn" style="padding:6px 10px;">☰ 메뉴</button>
    </div>

    <div class="hero-header">
      <span class="pill" style="color:var(--gold);">인사평가 티어: ${s.ending.grade}</span>
      <h2 class="hero-title" style="margin-top:8px;">${esc(s.ending.title)}</h2>
      <p class="hero-sub">${esc(s.ending.subtitle)}</p>
    </div>

    <!-- Business Card -->
    <div class="biz-card">
      <div style="font-size:10px; letter-spacing:1.2px; color:var(--gold); font-weight:800;">[주] ${esc(s.sector.name)}</div>
      <div style="font-size:19px; font-weight:900; margin-top:6px;">${esc(s.playerName)} <span style="font-size:13px; color:var(--accent);">${esc(rankTitle)}</span></div>
      <div style="font-size:12px; color:#cbd5e1; margin-top:10px; line-height:1.6;">
        • 최종 순자산: <b>${netWorth.toLocaleString()}만원</b><br/>
        • 누적 야근: <b>${s.overtimeHours}시간</b> · 아메리카노: <b>${s.americanosDrunk}잔</b><br/>
        • 생존 턴: <b>${s.turn}턴</b> · 획득 노하우: <b style="color:var(--gold);">+${s.earnedKnowhow} pt</b>
      </div>
    </div>

    <div class="card" style="font-size:13px; line-height:1.6; color:#e2e8f0;">
      ${esc(s.ending.desc)}
    </div>

    <div style="display:flex; gap:8px;">
      <button id="btn-save-card" class="btn btn-gold" style="flex:1;">🖼️ 명함 이미지 저장</button>
      <button id="btn-copy-share" class="btn" style="flex:1; text-align:center;">📋 결과 텍스트 복사</button>
    </div>

    <button id="btn-restart" class="btn btn-primary">새 회차 시작 (인맥 & 노하우 계승) ↻</button>

    <div data-ksnack-next data-current="office"></div>
  `;

  document.getElementById('btn-ksnack-menu').addEventListener('click', openKSnackMenuModal);
  if (window.KSnackPass && typeof window.KSnackPass.reportSession === 'function') {
    window.KSnackPass.reportSession({
      gameId: 'office',
      score: Math.max(100, Math.round(netWorth + (s.earnedKnowhow || 0) * 10)),
      durationSec: Math.max(30, (s.turn || 1) * 12),
      completed: true
    });
  }
  if (window.KSnackNext && typeof window.KSnackNext.refresh === 'function') {
    window.KSnackNext.refresh();
  }
  document.getElementById('btn-save-card').addEventListener('click', () => downloadBusinessCard(s, netWorth, rankTitle));
  document.getElementById('btn-copy-share').addEventListener('click', () => {
    const txt = `[대한민국 직장인 생존기] ${s.playerName}(${rankTitle}) - ${s.ending.title}! 순자산 ${netWorth.toLocaleString()}만원 / 야근 ${s.overtimeHours}시간 / 아아 ${s.americanosDrunk}잔`;
    navigator.clipboard?.writeText(txt);
    alert('결과 텍스트가 클립보드에 복사되었습니다!');
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    engine.state = null;
    renderLobby();
  });
}

function downloadBusinessCard(s, netWorth, rankTitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 720, 420);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 420);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 684, 384);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`[주] ${s.sector.name} · 인사평가 ${s.ending.grade} 티어`, 48, 72);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(`${s.playerName} (${rankTitle})`, 48, 134);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(s.ending.title, 48, 185);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px sans-serif';
  ctx.fillText(`최종 순자산: ${netWorth.toLocaleString()}만원`, 48, 250);
  ctx.fillText(`누적 야근: ${s.overtimeHours}시간  |  아메리카노: ${s.americanosDrunk}잔`, 48, 288);
  ctx.fillText(`생존 턴: ${s.turn}턴  |  여의도에서 판교까지`, 48, 326);

  const link = document.createElement('a');
  link.download = `직장인생존기_명함_${s.playerName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

engine.subscribe((state) => {
  if (!state) renderLobby();
  else renderGame(state);
});

renderLobby();

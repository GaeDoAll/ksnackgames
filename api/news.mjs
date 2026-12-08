// K-스낵 뉴스 (K-Snack News) 서버리스 데이터 정제 파이프라인
// - 공식 네이버 뉴스 검색 API + 구글 뉴스 한국어 RSS 피드 기반
// - 저작권 준수: 기사 원제목, 언론사명, 발행 시각, 원문 아웃링크만 제공 (본문/썸네일/AI요약 미제공)
// - Vercel Edge Cache: s-maxage=600 (10분 갱신), stale-while-revalidate=1800

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const CATEGORY_FEEDS = {
  breaking: {
    naverQueries: ['속보', '주요뉴스', '오늘 뉴스'],
    googleRss: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko',
  },
  economy: {
    naverQueries: ['증시 환율 금리', '부동산 기업 실적'],
    googleRss: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko',
  },
  tech: {
    naverQueries: ['AI 반도체 테크', '스타트업 IT 플랫폼'],
    googleRss: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=ko&gl=KR&ceid=KR:ko',
  },
  society: {
    naverQueries: ['정부 정책 고용 복지', '생활 경제 물가'],
    googleRss: 'https://news.google.com/rss/headlines/section/topic/NATION?hl=ko&gl=KR&ceid=KR:ko',
  },
  global: {
    naverQueries: ['미국 증시 나스닥 연준', '빅테크 국제 정세'],
    googleRss: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=ko&gl=KR&ceid=KR:ko',
  },
};

const CLICKBAIT_RE =
  /(충격|경악|결국\s*[\.…]+|알고\s*보니|소름|대박|발칵|초토화|속수무책|이럴\s*수가|무슨\s*일|뒤집혔다|난리\s*난|폭로\s*터져|\?\?\?|!!!|헉!|눈물\s*바다|경악할)/i;

const BREAKING_RE = /^(\s*\[?\s*(속보|단독|긴급|1보|2보|특보)\s*\]?\s*)/i;

const STOPWORDS = new Set([
  '오늘', '내일', '어제', '최근', '올해', '내년', '지난', '이번', '다음', '만에', '이어',
  '기자', '뉴스', '속보', '단독', '종합', '특보', '긴급', '영상', '포토', '다시', '계속',
  '한국', '국내', '해외', '정부', '대통령', '국회', '서울', '전국', '모두', '함께', '직접',
  '관련', '대한', '위해', '통해', '대해', '따른', '위한', '있는', '없는', '통한', '따라',
  '한다', '했다', '된다', '됐다', '밝혀', '전망', '가능', '논란', '이유', '앞서', '당시',
  '방안', '추진', '발표', '확대', '강화', '개최', '예정', '기준', '최대', '공개', '검토',
  '최소', '이상', '이하', '사이', '가운데', '이후', '이전', '현재', '지금', '진행', '시작',
  '것으로', '수로', '등이', '에서', '으로', '까지', '부터', '하고', '하며', '기록', '돌파',
  '결국', '알고', '보니', '충격', '경악', '우려', '기대', '강조', '설명', '지적', '주장',
  '모습', '사실', '부분', '경우', '정도', '수준', '속에', '중심', '대상', '여부', '계획',
]);

const NAVER_DOMAIN_PRESS = {
  'hankyung.com': '한국경제',
  'mk.co.kr': '매일경제',
  'sedaily.com': '서울경제',
  'fnnews.com': '파이낸셜뉴스',
  'mt.co.kr': '머니투데이',
  'edaily.co.kr': '이데일리',
  'asiae.co.kr': '아시아경제',
  'chosun.com': '조선일보',
  'joongang.co.kr': '중앙일보',
  'donga.com': '동아일보',
  'hani.co.kr': '한겨레',
  'khan.co.kr': '경향신문',
  'yna.co.kr': '연합뉴스',
  'yonhapnewstv.co.kr': '연합뉴스TV',
  'news1.kr': '뉴스1',
  'newsis.com': '뉴시스',
  'ytn.co.kr': 'YTN',
  'sbs.co.kr': 'SBS',
  'kbs.co.kr': 'KBS',
  'imbc.com': 'MBC',
  'jtbc.co.kr': 'JTBC',
  'zdnet.co.kr': '지디넷코리아',
  'etnews.com': '전자신문',
  'bloter.net': '블로터',
  'aitimes.com': 'AI타임스',
};

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function guessPressFromUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    for (const [domain, name] of Object.entries(NAVER_DOMAIN_PRESS)) {
      if (host === domain || host.endsWith('.' + domain)) return name;
    }
    return host.split('.')[0].toUpperCase();
  } catch {
    return '주요언론';
  }
}

function extractTokens(title) {
  const clean = title
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const words = clean.split(/\s+/).filter(Boolean);
  const tokens = [];
  for (const w of words) {
    let stem = w;
    if (w.length >= 4) {
      stem = w.replace(/(에서는|으로는|에서|으로|까지|부터|에도|에는|은|는|이|가|을|를|의|로|와|과|도|만)$/, '');
    } else if (w.length === 3) {
      stem = w.replace(/(에서|으로|까지|부터)$/, '');
    }
    if (
      stem.length >= 2 &&
      !STOPWORDS.has(stem) &&
      !/^\d+$/.test(stem) &&
      !/^\d+(년|월|일|시|분|초|차|위|명|개|건|곳|배|억|조|만|원|달러|%|세)$/.test(stem)
    ) {
      tokens.push(stem);
    }
  }
  return [...new Set(tokens)];
}

function normalizeArticle({ title, press, pubDate, link, category, source }) {
  const cleanTitle = decodeHtmlEntities(title);
  if (!cleanTitle || !link) return null;
  const isoDate = new Date(pubDate || Date.now()).toISOString();
  const isBreaking = BREAKING_RE.test(cleanTitle);
  const isClickbait = CLICKBAIT_RE.test(cleanTitle);
  const tokens = extractTokens(cleanTitle);

  return {
    id: hashId(`${cleanTitle}|${link}`),
    title: cleanTitle,
    press: decodeHtmlEntities(press) || '주요언론',
    pubDate: isoDate,
    link,
    category,
    source,
    isBreaking,
    isClickbait,
    tokens,
  };
}

function parseGoogleRss(xml, category) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < 25) {
    const block = match[1];
    const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    const link = decodeHtmlEntities((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const pubDate = decodeHtmlEntities((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '');
    const sourceTag = decodeHtmlEntities((block.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || '');

    let title = decodeHtmlEntities(rawTitle);
    let press = sourceTag;
    if (!press) {
      const dashIdx = title.lastIndexOf(' - ');
      if (dashIdx > 8) {
        press = title.slice(dashIdx + 3).trim();
        title = title.slice(0, dashIdx).trim();
      }
    } else if (title.endsWith(` - ${press}`)) {
      title = title.slice(0, title.length - press.length - 3).trim();
    }

    const article = normalizeArticle({
      title,
      press: press || '구글뉴스',
      pubDate,
      link,
      category,
      source: 'google',
    });
    if (article) items.push(article);
  }
  return items;
}

async function fetchGoogleRss(category, url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'KSnackNews/1.0 (+https://ksnackgames.com/news)' },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseGoogleRss(xml, category);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNaverNews(category, query, sort = 'date') {
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  if (!clientId || !clientSecret) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const apiUrl = `https://openapi.naver.com/v1/search/news.json?query=${encodeURIComponent(query)}&display=20&start=1&sort=${sort}`;
    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: {
        'X-Naver-Client-Id': clientId,
        'X-Naver-Client-Secret': clientSecret,
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    return items
      .map((item) => {
        const link = item.originallink || item.link;
        return normalizeArticle({
          title: item.title,
          press: guessPressFromUrl(link),
          pubDate: item.pubDate,
          link,
          category,
          source: 'naver',
        });
      })
      .filter(Boolean);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function getFallbackDataset() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
  const kstHour = (h, m = 0) => {
    const kstNow = new Date(now + KST_OFFSET_MS);
    kstNow.setUTCHours(h, m, 0, 0);
    return new Date(kstNow.getTime() - KST_OFFSET_MS).toISOString();
  };

  const raw = [
    // 종합 속보 & 클러스터 1: 기준금리 동결
    { title: '[속보] 한은, 기준금리 연 3.00% 동결 결정…환율 변동성 주시', press: '연합뉴스', pubDate: minsAgo(8), link: 'https://www.yna.co.kr/', category: 'breaking' },
    { title: '기준금리 동결 택한 한은…원·달러 환율 1400원대 경계감', press: '한국경제', pubDate: minsAgo(15), link: 'https://www.hankyung.com/', category: 'economy' },
    { title: '한은 금리 동결 배경은 "가계부채·환율 안정 우선"', press: '매일경제', pubDate: minsAgo(22), link: 'https://www.mk.co.kr/', category: 'economy' },
    { title: '기준금리 동결에 대출금리 숨고르기…시장 반응 엇갈려', press: '서울경제', pubDate: minsAgo(34), link: 'https://www.sedaily.com/', category: 'economy' },

    // 클러스터 2: AI 에이전트 & 반도체
    { title: '[단독] 국내 빅테크 3사, 내년 상반기 기업용 AI 에이전트 동시 출격', press: '전자신문', pubDate: minsAgo(19), link: 'https://www.etnews.com/', category: 'tech' },
    { title: 'AI 에이전트 경쟁 본격화…업무 자동화 시장 판도 바뀐다', press: '지디넷코리아', pubDate: minsAgo(41), link: 'https://zdnet.co.kr/', category: 'tech' },
    { title: '네이버·카카오, 한국형 AI 에이전트 생태계 구축 속도', press: '블로터', pubDate: minsAgo(55), link: 'https://www.bloter.net/', category: 'tech' },

    // 클러스터 3: 엔비디아 & 미국 증시
    { title: '엔비디아 차세대 AI 칩 양산 순항…나스닥 기술주 동반 강세', press: '이데일리', pubDate: minsAgo(28), link: 'https://www.edaily.co.kr/', category: 'global' },
    { title: '미국 증시, 엔비디아·빅테크 랠리에 S&P500 신고가 경신', press: '파이낸셜뉴스', pubDate: minsAgo(47), link: 'https://www.fnnews.com/', category: 'global' },
    { title: '엔비디아 실적 기대감에 국내 반도체 소부장 주가 들썩', press: '머니투데이', pubDate: minsAgo(63), link: 'https://www.mt.co.kr/', category: 'economy' },

    // 클러스터 4: 연말정산 & 생활 정책
    { title: '올해 연말정산 달라지는 공제 항목 5가지…신용카드·월세 한도 상향', press: 'KBS', pubDate: minsAgo(36), link: 'https://news.kbs.co.kr/', category: 'society' },
    { title: '연말정산 간소화 서비스 미리보기 오픈…절세 전략 핵심은?', press: 'SBS', pubDate: minsAgo(74), link: 'https://news.sbs.co.kr/', category: 'society' },
    { title: '13월의 월급 챙기자…연말정산 결혼·출산 세액공제 확대', press: '한겨레', pubDate: minsAgo(92), link: 'https://www.hani.co.kr/', category: 'society' },

    // 클러스터 5: 삼성전자 & HBM
    { title: '[속보] 삼성전자, 차세대 HBM4 메모리 고객사 샘플 공급 개시', press: '뉴스1', pubDate: minsAgo(12), link: 'https://www.news1.kr/', category: 'tech' },
    { title: '삼성전자 HBM4 조기 공급…반도체 경쟁력 회복 신호탄', press: '조선일보', pubDate: minsAgo(44), link: 'https://www.chosun.com/', category: 'economy' },
    { title: '삼성전자, 파운드리·메모리 동시 쇄신…연말 조직 개편 단행', press: '중앙일보', pubDate: minsAgo(88), link: 'https://www.joongang.co.kr/', category: 'tech' },

    // 기타 주요 뉴스 & 시간대별 브리핑용
    { title: '[단독] 수도권 청약 가점 커트라인 상승…3040 실수요자 경쟁 치열', press: '동아일보', pubDate: minsAgo(51), link: 'https://www.donga.com/', category: 'society' },
    { title: '서울 아파트 전셋값 60주 연속 상승…학군지 중심 매물 부족', press: '아시아경제', pubDate: kstHour(12, 10), link: 'https://www.asiae.co.kr/', category: 'economy' },
    { title: '연준 의장 "인플레이션 둔화 확인 필요…금리 인하 신중 접근"', press: '연합뉴스', pubDate: kstHour(7, 15), link: 'https://www.yna.co.kr/', category: 'global' },
    { title: '유럽연합, 빅테크 AI 규제법 가이드라인 최종 확정', press: '경향신문', pubDate: kstHour(12, 25), link: 'https://www.khan.co.kr/', category: 'global' },
    { title: '지하철 무임승차 연령 조정 공론화…지자체·정부 협의 착수', press: 'YTN', pubDate: kstHour(7, 30), link: 'https://www.ytn.co.kr/', category: 'society' },
    { title: '기후동행카드·K-패스 이용자 400만 돌파…교통비 절감 효과 뚜렷', press: 'MBC', pubDate: kstHour(18, 5), link: 'https://imnews.imbc.com/', category: 'society' },
    { title: '오픈AI·구글, 차세대 추론 모델 경쟁 가속…개발자 API 비용 인하', press: 'AI타임스', pubDate: kstHour(7, 45), link: 'https://www.aitimes.com/', category: 'tech' },
    { title: '배달앱 수수료 상생안 내년 1월 시행…자영업자 부담 완화될까', press: '뉴시스', pubDate: kstHour(18, 12), link: 'https://www.newsis.com/', category: 'society' },

    // 낚시성 필터 테스트용 어뷰징 헤드라인 (필터 토글 ON 시 자동 숨김)
    { title: '충격! 원달러 환율 결국…알고 보니 개미들 초토화', press: '이슈데일리', pubDate: minsAgo(30), link: 'https://www.hankyung.com/', category: 'economy' },
    { title: '경악할 엔비디아 근황…주식 시장 발칵 뒤집혔다???', press: '클릭뉴스', pubDate: minsAgo(49), link: 'https://www.edaily.co.kr/', category: 'global' },
  ];

  return raw.map((item) => normalizeArticle({ ...item, source: 'curated-demo' })).filter(Boolean);
}

function deduplicateArticles(articles) {
  const seen = new Set();
  const result = [];
  for (const a of articles) {
    const key = a.title.replace(/\s+/g, '').slice(0, 32);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(a);
  }
  return result;
}

function extractTopKeywords(articles, limit = 8) {
  const freq = new Map();
  const catMap = new Map();

  for (const a of articles) {
    if (a.isClickbait) continue;
    for (const tok of a.tokens) {
      freq.set(tok, (freq.get(tok) || 0) + 1);
      if (!catMap.has(tok)) catMap.set(tok, a.category);
    }
  }

  return [...freq.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([keyword, count]) => ({
      keyword,
      count,
      category: catMap.get(keyword) || 'breaking',
    }));
}

function clusterArticles(articles, topKeywords) {
  const topSet = new Set(topKeywords.map((k) => k.keyword));
  const used = new Set();
  const clusters = [];

  for (let i = 0; i < articles.length; i++) {
    const base = articles[i];
    if (used.has(base.id) || base.isClickbait) continue;

    const group = [base];
    const seenPress = new Set([base.press]);
    const baseTokens = new Set(base.tokens);

    for (let j = i + 1; j < articles.length; j++) {
      if (group.length >= 5) break;
      const cand = articles[j];
      if (used.has(cand.id) || cand.isClickbait) continue;

      const shared = cand.tokens.filter((t) => baseTokens.has(t));
      const sharedTop = shared.some((t) => topSet.has(t));
      if (shared.length >= 2 || (shared.length >= 1 && sharedTop && cand.tokens.length <= 6)) {
        if (!seenPress.has(cand.press) || group.length < 3) {
          group.push(cand);
          seenPress.add(cand.press);
        }
      }
    }

    if (group.length >= 2) {
      group.forEach((g) => used.add(g.id));
      const sharedCounts = new Map();
      for (const g of group) {
        for (const t of g.tokens) {
          sharedCounts.set(t, (sharedCounts.get(t) || 0) + 1);
        }
      }
      const topicKeyword =
        [...sharedCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || base.tokens[0] || '주요이슈';

      clusters.push({
        id: `cluster-${base.id}`,
        keyword: topicKeyword,
        category: base.category,
        count: group.length,
        mainArticle: group[0],
        relatedArticles: group.slice(1),
      });
    }
  }

  return clusters.slice(0, 6);
}

function buildBriefings(articles) {
  const clean = articles.filter((a) => !a.isClickbait);
  const bySlot = { morning: [], lunch: [], evening: [] };

  for (const a of clean) {
    const kstDate = new Date(new Date(a.pubDate).getTime() + KST_OFFSET_MS);
    const h = kstDate.getUTCHours();
    if (h < 11) bySlot.morning.push(a);
    else if (h < 16) bySlot.lunch.push(a);
    else bySlot.evening.push(a);
  }

  // 비어있는 시간대 보완 (실시간 피드가 최근 시각에 몰려 있을 때)
  const fillSlot = (arr, offset) => {
    if (arr.length >= 4) return arr.slice(0, 5);
    const ids = new Set(arr.map((x) => x.id));
    const extras = clean.filter((x) => !ids.has(x.id)).slice(offset, offset + (5 - arr.length));
    return [...arr, ...extras].slice(0, 5);
  };

  return {
    morning: fillSlot(bySlot.morning, 0),
    lunch: fillSlot(bySlot.lunch, 5),
    evening: fillSlot(bySlot.evening, 10),
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const categories = Object.keys(CATEGORY_FEEDS);
  const fetchTasks = [];

  for (const cat of categories) {
    const cfg = CATEGORY_FEEDS[cat];
    fetchTasks.push(fetchGoogleRss(cat, cfg.googleRss));
    for (const q of cfg.naverQueries) {
      fetchTasks.push(fetchNaverNews(cat, q, 'date'));
    }
  }

  const results = await Promise.allSettled(fetchTasks);
  let collected = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      collected.push(...r.value);
    }
  }

  const isLive = collected.length >= 10;
  if (!isLive) {
    collected = getFallbackDataset();
  }

  collected.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
  const articles = deduplicateArticles(collected);
  const topKeywords = extractTopKeywords(articles, 8);
  const clusters = clusterArticles(articles, topKeywords);
  const briefings = buildBriefings(articles);

  const kstDate = new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 10);

  return res.status(200).json({
    ok: true,
    mode: isLive ? 'live-rss-api' : 'curated-fallback',
    dateKst: kstDate,
    updatedAt: new Date().toISOString(),
    totalCount: articles.length,
    clickbaitCount: articles.filter((a) => a.isClickbait).length,
    topKeywords,
    clusters,
    briefings,
    articles,
  });
}

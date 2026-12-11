/* 방문 기록용: 유입 경로·기기·지역 판별 (IP는 저장하지 않음) */

const H = (h: string) => h.replace(/^www\./, '').toLowerCase();

/* 들어온 주소(리퍼러)와 앱 정보로 유입 경로 이름을 정함 */
export function sourceOf(refHost: string, ua: string, utm: string, ownHost: string): string {
  const u = utm.toLowerCase();
  if (u) {
    if (/naver/.test(u)) return /blog/.test(u) ? '네이버 블로그' : /cafe/.test(u) ? '네이버 카페' : /ad|cpc|sa/.test(u) ? '네이버 광고' : '네이버 검색';
    if (/insta/.test(u)) return '인스타그램';
    if (/kakao/.test(u)) return '카카오톡';
    if (/face|fb/.test(u)) return '페이스북';
    if (/youtu/.test(u)) return '유튜브';
    if (/google/.test(u)) return /cpc|ad/.test(u) ? '구글 광고' : '구글';
    if (/mail|email|newsletter/.test(u)) return '이메일';
    if (/band/.test(u)) return '밴드';
  }
  const h = H(refHost || '');
  if (!h) {
    if (/KAKAOTALK/i.test(ua)) return '카카오톡';
    if (/Instagram/i.test(ua)) return '인스타그램';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return '페이스북';
    if (/BAND\//i.test(ua)) return '밴드';
    return '직접 방문';
  }
  if (ownHost && (h === H(ownHost))) return '내부 이동';
  if (/ad\.search\.naver\.com|adcr\.naver\.com|searchad\.naver\.com/.test(h)) return '네이버 광고';
  if (/search\.naver\.com/.test(h)) return '네이버 검색';
  if (/blog\.naver\.com/.test(h)) return '네이버 블로그';
  if (/cafe\.naver\.com/.test(h)) return '네이버 카페';
  if (/kin\.naver\.com/.test(h)) return '네이버 지식iN';
  if (/smartstore|shopping\.naver|place\.naver|map\.naver|naver\.me/.test(h)) return '네이버 지도·플레이스';
  if (/naver\.(com|net)|navercorp/.test(h)) return '네이버 (기타)';
  if (/googleadservices|googlesyndication|doubleclick/.test(h)) return '구글 광고';
  if (/(^|\.)google\./.test(h)) return '구글';
  if (/daum\.net|kakao\.com|kakaocdn/.test(h)) return /search\.daum/.test(h) ? '다음 검색' : '카카오·다음';
  if (/instagram\.com/.test(h)) return '인스타그램';
  if (/facebook\.com|fb\.com/.test(h)) return '페이스북';
  if (/youtube\.com|youtu\.be/.test(h)) return '유튜브';
  if (/threads\.net/.test(h)) return '스레드';
  if (/band\.us/.test(h)) return '밴드';
  if (/tistory\.com/.test(h)) return '티스토리';
  if (/bing\.com/.test(h)) return '빙';
  if (/zum\.com/.test(h)) return '줌';
  if (/chatgpt\.com|openai\.com|perplexity|claude\.ai|gemini\.google|copilot/.test(h)) return 'AI 검색';
  if (/mail\./.test(h)) return '이메일';
  if (/iux\.kr$/.test(h)) return 'IUX 다른 사이트';
  return '기타 사이트';
}

export function keywordOf(ref: string): string {
  try { const u = new URL(ref); return (u.searchParams.get('query') || u.searchParams.get('q') || u.searchParams.get('keyword') || '').slice(0, 80); } catch { return ''; }
}

export function deviceOf(ua: string, touchMac: boolean): { device: string; os: string; browser: string } {
  let device = 'pc';
  if (/iPad|Tablet|SM-T|SM-X|Tab/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (touchMac && /Macintosh/i.test(ua))) device = 'tablet';
  else if (/Mobi|iPhone|iPod|Android/i.test(ua)) device = 'mobile';
  const os = /Windows/i.test(ua) ? 'Windows' : /iPhone|iPad|iPod/i.test(ua) || (touchMac && /Macintosh/i.test(ua)) ? 'iOS' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /CrOS/i.test(ua) ? 'ChromeOS' : /Linux/i.test(ua) ? 'Linux' : '기타';
  const browser = /KAKAOTALK/i.test(ua) ? '카카오톡' : /NAVER\(inapp|NAVER/i.test(ua) ? '네이버 앱' : /Instagram/i.test(ua) ? '인스타그램 앱' : /FBAN|FBAV/i.test(ua) ? '페이스북 앱'
    : /BAND\//i.test(ua) ? '밴드 앱' : /DaumApps/i.test(ua) ? '다음 앱' : /Whale/i.test(ua) ? 'Whale' : /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Edg\//i.test(ua) ? 'Edge'
    : /OPR\/|Opera/i.test(ua) ? 'Opera' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /CriOS|Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : '기타';
  return { device, os, browser };
}

export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|Yeti|Daumoa|bingpreview|facebookexternalhit|kakaotalk-scrap|HeadlessChrome|Lighthouse|PageSpeed|preview|curl|wget|python|axios|node-fetch|Go-http/i.test(ua);

/* 시·도 (ISO 3166-2:KR 코드) */
const KR: Record<string, string> = {
  '11': '서울', '26': '부산', '27': '대구', '28': '인천', '29': '광주', '30': '대전', '31': '울산', '50': '세종', '41': '경기',
  '42': '강원', '51': '강원', '43': '충북', '44': '충남', '45': '전북', '52': '전북', '46': '전남', '47': '경북', '48': '경남', '49': '제주',
};
const CITY: Record<string, string> = {
  seoul: '서울', busan: '부산', daegu: '대구', incheon: '인천', gwangju: '광주', daejeon: '대전', ulsan: '울산', sejong: '세종',
  suwon: '수원', seongnam: '성남', goyang: '고양', yongin: '용인', bucheon: '부천', ansan: '안산', anyang: '안양', namyangju: '남양주', hwaseong: '화성',
  pyeongtaek: '평택', uijeongbu: '의정부', siheung: '시흥', paju: '파주', gimpo: '김포', gwangmyeong: '광명', hanam: '하남', gunpo: '군포', osan: '오산',
  icheon: '이천', anseong: '안성', uiwang: '의왕', yangju: '양주', guri: '구리', pocheon: '포천', yeoju: '여주', dongducheon: '동두천', gwacheon: '과천',
  'gwangju-si': '경기 광주', chuncheon: '춘천', wonju: '원주', gangneung: '강릉', sokcho: '속초', cheongju: '청주', chungju: '충주', cheonan: '천안', asan: '아산',
  jeonju: '전주', iksan: '익산', gunsan: '군산', mokpo: '목포', yeosu: '여수', suncheon: '순천', pohang: '포항', gumi: '구미', gyeongju: '경주', andong: '안동',
  gimhae: '김해', changwon: '창원', jinju: '진주', yangsan: '양산', geoje: '거제', jeju: '제주', seogwipo: '서귀포', uljin: '울진',
};
export function geoOf(h: Headers): { country: string; region: string; city: string } {
  const dec = (v: string | null) => { try { return decodeURIComponent(v || ''); } catch { return v || ''; } };
  const country = (h.get('x-vercel-ip-country') || '').toUpperCase();
  const rc = (h.get('x-vercel-ip-country-region') || '').replace(/^KR-/, '');
  const cityEn = dec(h.get('x-vercel-ip-city'));
  const key = cityEn.toLowerCase().replace(/[-\s](si|gun|gu|do)$/, '').trim();
  const region = country === 'KR' ? (KR[rc] || '') : country ? '해외' : '';
  const city = country === 'KR' ? (CITY[cityEn.toLowerCase()] || CITY[key] || cityEn) : cityEn;
  return { country, region, city: city.slice(0, 40) };
}

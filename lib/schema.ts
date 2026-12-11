/* db/schema.sql 과 같은 내용 (서버리스 배포에서 파일을 읽지 않도록 코드에 포함) */
export const SCHEMA = `
-- IUX ART 운영 DB (Supabase Postgres)
-- 화면 데이터는 컬렉션별 JSON 문서로 저장합니다 (관리자 화면과 같은 모양이라 화면 코드를 그대로 씁니다).
-- studio.iux.kr(IUX Cloud)과 같은 Supabase 프로젝트를 쓰므로, 표는 모두 iuxart 스키마에 둡니다.
-- (iuxart 스키마는 Supabase 공개 API에 노출되지 않아 서버로만 접근됩니다)

create schema if not exists iuxart;

create table if not exists iuxart.docs (
  coll        text not null,          -- artists · jobs · quotes · posts · reviews · reports · paid · meta
  id          text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  primary key (coll, id)
);

create table if not exists iuxart.users (    -- 로그인 계정
  id          bigserial primary key,
  login       text unique not null,   -- 이메일 (소문자)
  phone       text,
  pw_hash     text not null,
  role        text not null check (role in ('admin', 'artist')),
  artist_id   text,
  created_at  timestamptz not null default now()
);

create table if not exists iuxart.artist_secrets (  -- 주민등록번호·계좌번호 원문 (AES-256-GCM 암호문)
  artist_id   text primary key,
  data        text not null,
  updated_at  timestamptz not null default now()
);

create table if not exists iuxart.inquiries (  -- 홈페이지 문의 원문 (견적·교육·상품 주문)
  id          bigserial primary key,
  kind        text not null,
  data        jsonb not null,
  created_at  timestamptz not null default now()
);

create table if not exists iuxart.mail_outbox (
  id          bigserial primary key,
  to_addr     text not null,
  subject     text not null,
  body        text not null,
  status      text not null,          -- sent · failed · logged(키 없음)
  error       text,
  created_at  timestamptz not null default now()
);

-- 서버(DATABASE_URL)로만 접근하므로 Supabase 공개 API로는 읽을 수 없게 막아 둡니다.
alter table iuxart.docs enable row level security;
alter table iuxart.users enable row level security;
alter table iuxart.artist_secrets enable row level security;
alter table iuxart.inquiries enable row level security;
alter table iuxart.mail_outbox enable row level security;

-- 카카오 로그인 연결 (작가가 포털에서 연결한 카카오 회원번호)
alter table iuxart.users add column if not exists kakao_id text unique;

create table if not exists iuxart.pw_resets (  -- 비밀번호 재설정 링크 (1시간, 한 번만)
  token       text primary key,
  user_id     bigint not null references iuxart.users(id) on delete cascade,
  expires_at  timestamptz not null,
  used_at     timestamptz
);
alter table iuxart.pw_resets enable row level security;

create table if not exists iuxart.visits (    -- 홈페이지 방문 기록 (유입 분석). IP는 저장하지 않음
  id          bigserial primary key,
  at          timestamptz not null default now(),
  vid         text,                   -- 브라우저별 임의 번호 (개인 식별 정보 아님)
  sid         text,                   -- 방문(세션) 번호
  path        text,
  title       text,
  landing     boolean not null default false,  -- 이 방문의 첫 페이지
  source      text,                   -- 유입 경로 (네이버 검색·네이버 블로그·구글·카카오톡·직접 방문 …)
  ref_host    text,
  keyword     text,
  utm         text,
  device      text,                   -- mobile · tablet · pc
  os          text,
  browser     text,
  screen      text,
  country     text,
  region      text,                   -- 시·도 (접속 IP 기준 대략)
  city        text,
  dur         integer                 -- 머문 시간(ms)
);
create index if not exists visits_at_idx on iuxart.visits (at);
alter table iuxart.visits enable row level security;
`;

// iux.kr · www.iux.kr (앞에 이름이 없는 주소)
const root = [{ type: 'host', value: '(?:www\\.)?iux\\.kr' }];

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // 기존 정적 페이지(public/*.html)를 그대로 쓰고, 폴더 경로는 index.html로 연결
  // 폴더 주소(/admin, /artist)는 index.html로 보내야 상대 경로(css/…)가 맞음
  async redirects() {
    // iux.kr · www.iux.kr 에 같은 홈페이지가 한 번 더 뜨지 않게 (구글 중복 방지)
    // 첫 화면은 '준비중입니다'(아래 rewrites의 soon.html), 안쪽 페이지는 art.iux.kr 의 같은 페이지로. /api 는 그대로 둔다
    return [
      { source: '/index.html', has: root, destination: '/', permanent: false },
      { source: '/:path((?!api/).+)', has: root, destination: 'https://art.iux.kr/:path', permanent: true },
      { source: '/admin', destination: '/admin/index.html', permanent: false },
      { source: '/artist', destination: '/artist/index.html', permanent: false },
      // 작가 개별 사이트(public/opal, eunseo, dalhae): 폴더 주소를 index.html로 보내 사진 경로(img/…)가 맞게
      { source: '/:site(opal|eunseo|dalhae)', destination: '/:site/index.html', permanent: false },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', has: root, destination: '/soon.html' },
        { source: '/', destination: '/index.html' },
        // 정산 계산기(관리자 로그인)와 작가용 공유 화면(비밀 주소)
        { source: '/pay', destination: '/pay/index.html' },
        { source: '/p/:token', destination: '/pay/share.html' },
      ],
    };
  },
  experimental: {
    // 단가표·지역 기본값을 public/admin/js/data.js 에서 읽음
    outputFileTracingIncludes: { '/api/**/*': ['./public/admin/js/data.js', './public/js/iux-config.js'] },
    serverComponentsExternalPackages: ['@electric-sql/pglite', 'postgres', 'bcryptjs'] },
};

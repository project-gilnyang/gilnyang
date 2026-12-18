// 👤 담당: C — packages/map 안에서 쓰는 환경변수 타입
// 📍 이 파일: packages/map/src/env.d.ts
//
// packages/map은 tsconfig의 `types: []`라서 Node 타입이 없다. 그래서 `process.env`가 타입 오류가 난다.
// @types/node를 새로 설치하는 대신, 이 패키지에서 읽는 값만 좁게 선언한다.
// 값은 각 앱(web·admin)을 빌드할 때 Next가 코드에 넣어 준다.
declare const process: {
  env: {
    /** 카카오 지도 JavaScript 키(브라우저 공개 가능). 정책 03 §6.1 */
    NEXT_PUBLIC_KAKAO_MAP_KEY?: string;
    NODE_ENV?: string;
  };
};

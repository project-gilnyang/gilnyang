# 폴더 구조 및 코드 소유권

## 모노레포

```text
apps/
  web/       사용자용 Next.js 앱
  admin/     관리자용 Next.js 앱
  server/    NestJS API 서버 및 Prisma 스키마
packages/
  ui/        담당 E의 공용 React UI
  map/       담당 C의 지도 컴포넌트(사용자 앱·어드민 공용, 뼈대 E)
  cat-card/  담당 B의 냥이 카드 컴포넌트(사용자 앱·어드민 공용, 뼈대 E)
  theme/     담당 E의 공용 디자인 토큰
  api/       OpenAPI 원본과 Orval 생성 클라이언트
  shared/    앱·서버가 합의해 공유하는 범용 코드
infra/       배포 및 클라우드 구성의 작업 영역
docs/        정책, ERD, 개발 가이드, 약관 작업 공간
```

`docs/` 안에는 정책 원문(`policies/`), ERD(`gilnyang_erd.md`), 개발 가이드(`guides/`)와 약관 작업 공간(`legal/`, E)이 있다. `legal/`은 이용약관·개인정보 처리방침의 데이터 목록·결정 사항·초안·법률 검토 기록을 두는 작업 문서이며 정책 원문을 대신하지 않는다. 사용자에게 보이는 확정 문구는 web `features/legal/content/`에만 둔다(2026-12-22).

현재 pnpm Workspace glob은 `apps/*`, `packages/*`다. `infra`와 `docs`는 별도 Workspace가 아니다. 폴더가 존재한다는 사실은 앱이나 인프라 구현이 완료되었음을 뜻하지 않는다.

## 앱 내부 구성

- `apps/web/src/app`의 두 Route Group은 URL에 포함되지 않는다. 위저드 단계·바텀시트·모달·카드 오버레이는 별도 URL을 만들지 않는다. 기존 세부 URL의 팀 확인 상태는 유지한다.
  - 루트 `layout.tsx`에서 테마·글꼴·메타데이터·AppProviders를 유지한다. `error.tsx`·`loading.tsx`·`not-found.tsx`는 하위 AppLayout 적용이 보장되지 않는다. `healthz/`·`manifest.ts`·`robots.ts`·`sitemap.ts`도 루트에 둔다.
  - 웹 루트 `loading.tsx`는 AppLayout 안에서 200ms 후 스켈레톤을 표시한다. `manifest.ts`는 설치용 색과 시작 경로를 지정한다. 두 앱의 `global-error.tsx`는 루트 레이아웃·Provider 없이 직접 문서를 그린다.
  - 검색 노출(2026-12-23, 정책 05 §6.4·07): 루트 layout 기본 `noindex`는 유지하고 홈(`(tabs)/page.tsx`) 페이지 `metadata`만 `index`로 덮어쓴다(고양이 상세는 B의 `generateMetadata`). `terms`·`privacy`는 본문 공개 전까지 `noindex`이고 운영 빌드에서 준비 중 안내만 보여 준다(`features/legal/publish.ts`의 `LEGAL_CONTENT_PUBLISHED`, 2026-12-28 사용자 결정). 공개할 때 이 값과 두 페이지의 `robots`, sitemap의 두 주소를 되돌린다. 새 페이지는 따로 정하지 않으면 `noindex`다. `robots.ts`는 `/api/`와 비공개 경로를 막고, 로그인이 필요한 새 경로를 만들면 `DISALLOWED_PATHS`에 추가한다. `/cats/[catId]`를 열어 두려고 `cats`는 `/cats$`·`/cats/new`·`/cats/*/edit`만 막는다. `sitemap.ts`는 1단계로 지금은 홈만 내보내며(약관 두 주소는 공개 때 추가) `lastModified`는 약관 시행일 이후에 넣는다. 사이트 주소는 `src/lib/site-url.ts`(`NEXT_PUBLIC_SITE_URL` 확인)를 layout·robots·sitemap이 함께 쓴다.
  - `(app)/layout.tsx`에서 일반 사용자 화면에 AppLayout을 한 번 적용한다(최대 440px, 최소 100dvh, 중앙 정렬).
  - `(app)/(tabs)/layout.tsx`는 홈·`cats/`·`care-logs/`·`me/`의 네 페이지에만 TabBarNavigation을 추가한다.
  - `(app)/` 바로 아래에 cats·me 하위 화면, feeding-sos·feeding-spots·guardian·login·maintenance·notices·notifications·privacy·suspended·terms를 둔다. B의 `cats/new/`는 page.tsx와 CatRegisterClient.tsx를 함께 둔다.
  - 밥자리 등록(`㊷`·`㊸`)은 `(app)/feeding-spots/new`가 `features/feeding-spots`의 `SpotCreatePage`를 그린다. 저장 호출은 `hooks/useSpotCreate.ts`, 서버는 `feeding-spots/spot-create.service.ts`다.
  - 밥자리 삭제(`⑥-1`~`⑥-3`)는 상세의 `components/SpotOwnerMenu.tsx`와 `hooks/useSpotDelete.ts`, 서버는 `feeding-spots/spot-delete.service.ts`다.
  - 밥자리 수정(`㊹`·`㊹-1`)은 `(app)/feeding-spots/[spotId]/edit`의 `SpotEditPage`와 `hooks/useSpotUpdate.ts`, 서버는 `feeding-spots/spot-update.service.ts`다. 등록과 수정은 `components/SpotForm.tsx`를 함께 쓴다.
  - `ui-preview/`는 개발 전용이며 두 그룹 밖에 둔다(공통 미리보기 최대 960px).
  - **사용자 결정, 정책 미개정** — 정책 02·07의 경로 `app/cats/[catId]/opengraph-image.tsx`는 이 구조에서 `app/(app)/cats/[catId]/opengraph-image.tsx`에 해당한다. B가 구현한 공유 이미지와 상세 페이지를 같은 디렉터리에 두며, 상세 화면은 상위 그룹의 AppLayout을 사용한다.
- `apps/admin/src/app`: Next.js App Router 진입점·레이아웃·경로. 사이드바가 있는 화면은 Route Group `(console)`에 두고 로그인은 밖에 둔다. 모달·빈 목록은 별도 URL을 만들지 않는다. 공지 A4는 아래 경로를 사용한다. 아직 스텁인 화면의 URL은 담당자 확인 대상이다.
  - 루트 `page.tsx`는 `/guardian-applications`로 이동한다. `(console)`은 루트 `loading.tsx`·`error.tsx`를 재사용해 사이드바를 유지한다. 없는 경로는 셸 밖의 루트 `not-found.tsx`로 안내한다.
- 프론트엔드 `src/features`: 화면 기능별 컴포넌트와 훅. `features/*`는 다른 `features/*`를 직접 import하지 않으며, 여러 담당이 함께 쓰는 웹 공용 컴포넌트(예: `PhotoUploader`)는 `src/components/`에 둔다. `components`, `hooks`, `providers` 등은 앱 공통 UI 기반이며 도메인 소유권을 바꾸지 않는다.
  - web `features/legal/content/`(E)에는 네이버 로그인 검수용 제출본에서 생성한 `terms.ts`와 `privacy.ts`를 둔다. `features/legal/components/LegalPage`는 이 데이터로 장·조 제목, 중첩 목록, 강조와 표를 그린다. 모바일에서 넓은 표는 표 영역 안에서만 가로로 스크롤한다. 앱 실행 중에 Markdown 파일을 읽지 않는다.
- `apps/server/src/<domain>`: 도메인 모듈. 필요에 따라 controller(HTTP), service(정책·유스케이스), repository(저장소 접근), DTO(요청 검증), module(의존성 연결), 테스트(`*.test.ts`)를 둔다.
  - `notices/`(E)는 사용자 공지 목록(`items`·`nextCursor`, 기본 20건·최대 50건)과 상세를 제공한다. 상세를 열면 최초 읽음만 저장하므로 미리 읽기 요청을 보내지 않는다. A의 탈퇴 처리에서는 `NoticesModule`을 가져와 같은 트랜잭션으로 `NoticeService.removeReadsByUser(tx, userId)`를 호출한다.
  - 웹 `features/notices/`(E)는 A의 알림함 공지 탭에 `<NoticeList />`를 제공한다. 상세는 `/notices/[noticeId]`, 개발 미리보기는 `/ui-preview/notices`다. 사용자 결정, 정책 미개정. 공지 본문은 신규 의존성 없이 HTTP(S) 주소만 자동 링크.
  - `admin/guardian-applications/`(E)는 A2 심사 목록(20건, `items`·`totalCount`·`pendingCount`)과 상세를 조회하고 승인·반려는 D에게 위임한다. 기본 심사 중은 접수순, 승인·반려는 처리일 최신순, 전체는 신청일 최신순이다. `totalCount`는 조회 조건에 맞는 건수, `pendingCount`는 전체 심사 대기 건수다. 목록에는 신청 동네·사진 수·상태·처리일, 상세에는 로그인 수단을 포함한다. A3 사용자 상세에서 `pendingApplicationId`로 `/guardian-applications/:applicationId`에 연결하는 방식을 A에게 제안한다(미확정). A2 상세의 `userId`로 `/users/:userId`에 연결한다. 상태 표기는 `PENDING` 심사 중, `APPROVED` 승인, `REJECTED` 반려다.
  - 어드민 `features/guardian-applications/`(E)는 `(console)/guardian-applications` 목록과 `[applicationId]` 상세에서 `status`·`q`·`page`를 유지한다. 상태·닉네임 검색 조건이 바뀌면 첫 페이지로 이동한다. 검색은 한글 조합 종료 후 300ms 지연하며 최대 40자다. 목록에서 이미 수호집사 칩은 심사 중에만 보여 준다. 목록은 이전 행을 유지하며 이동하고, 상세는 서명된 증빙 사진을 확대할 수 있다. 심사 중이면 이미 수호집사여도 두 버튼을 유지한다. 승인·반려 성공 또는 409 경합 시 해당 상세 캐시를 지우고 목록 전체를 갱신해 원래 페이지로 복귀한다.
  - `apps/admin/src/app/ui-preview/guardian-applications/`는 개발 전용이다. `(console)` 밖에서 샘플 계정과 공통 셸을 조합하고 메모리 데이터로 심사를 재현한다. 운영 빌드에서는 샘플을 불러오지 않고 `notFound()`로 차단한다.
  - `admin/notices/`(E)는 A4 목록(`items`·`totalCount`, 1페이지부터 20건씩), 상세, 등록, 수정, 소프트 삭제를 담당한다. 작성자 이메일은 어드민 응답에만 포함된다. 등록·수정 때 제목과 본문을 모두 전송하며 서버 DTO가 `countGraphemes`로 40자·2000자를 검사한다. 등록 커밋 뒤 `NoticePushSender`는 A의 공지 푸시 연결 전까지 실제 발송을 하지 않는다.
  - 공지 조회 훅은 사용자 `@gilnyang/api/user`, 어드민 `@gilnyang/api/admin`에서 가져온다. 이름이 같으므로 앱별 진입점을 구분한다. 어드민 폼 스키마는 `@gilnyang/api/admin/zod`에서 가져오고 글자 수는 화면에서도 `countGraphemes` 기준으로 검사한다.
- `apps/server/src/common`: 담당 A가 소유하는 공통 가드·오류·예외·인터셉터 등. 다른 담당은 공통 기능을 중복 구현하지 않고 계약을 호출한다. `guards/`는 2026-12-20 실제 쿠키 검사로 구현됐고(개발용 헤더 제거, `login-as` 쿠키로 시험), 요청 사용자는 `decorators/req-user.decorator.ts`의 `@ReqUser()`로 꺼낸다.
- `apps/server/src/config` · `database` · `health`: 서버 환경변수 검증(`env.validation.ts`), Prisma 연결 모듈(`PrismaService`·`@Global()` `PrismaModule`), `/health` 체크를 둔다. 트랜잭션 콜백의 `tx` 타입 `Tx`는 `common/transaction/transaction.types.ts`에 있다. Swagger 문서 생성은 `common/swagger/`(`swagger.ts`·`error-response.dto.ts`), JSON 저장 스크립트는 `src/openapi/generate-openapi.ts`(`pnpm --filter @gilnyang/server openapi`, 출력 `packages/api/openapi/user.json`·`admin.json`)에 있다(2026-12-20, 상세는 [통합 설정 가이드](configuration.md)의 "Swagger 문서와 JSON 생성").
- `apps/server/src/prisma`: Prisma 8 데이터 계약. `contract.prisma`(원본, 정책의 단일 `schema.prisma` 역할)와 `prisma contract emit` 생성물 `contract.json`·`contract.d.ts`(직접 수정 금지)를 둔다.
- `apps/server/migrations`: Prisma 8 마이그레이션(`migrations/app/`에 생성). `apps/server/prisma.config.ts`가 위 경로를 설정한다. 시드는 `apps/server/scripts/seed.ts`다.
- 2026-12-11 Prisma 8 채택(사용자 결정) 및 2026-12-15 정책 반영에 따라 정책 00·01·07·08의 `schema.prisma` 표기도 `apps/server/src/prisma/contract.prisma` 기준으로 개정 완료되었다.
- `apps/server/test`: 통합 테스트 지원 영역. fixture/helper/setup은 실제 테스트 설계에 맞춰 사용한다.
- 앱의 `public`: 정적 파일. 실제 자산만 추가하고 가짜 이미지·생성물을 두지 않는다.

### 약관 제출본을 변경한 뒤

원문은 `docs/legal/submission/terms.md`와 `docs/legal/submission/privacy.md` 두 파일이다. 제출본이 바뀌면 저장소 루트에서 다음 순서로 두 문서 데이터를 다시 생성하고 대조한다. 생성된 TS 파일은 직접 편집하지 않는다.

```sh
node apps/web/scripts/legal-convert.mjs
node node_modules/prettier/bin/prettier.cjs --write apps/web/src/features/legal/content/terms.ts apps/web/src/features/legal/content/privacy.ts
PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=error pnpm --filter @gilnyang/web test
```

변환기는 Node.js 기본 기능으로 제출본에서 쓰는 Markdown 문법만 처리한다. `apps/web/test/legal-content.test.mjs`는 변환기를 불러오지 않고 TS 데이터에서 문서 구조를 복원해 원문과 비교한다. 제목, 시행일, 목록 안의 문단과 표, 셀별 내용, 강조와 인라인 코드, 앵커 중복을 검사한다. PR의 Turbo 검사는 변경 범위에 web이 포함될 때 실행되므로 제출본과 생성 결과를 함께 반영한다.

### 공통 이미지와 목록 로딩

`@gilnyang/ui`에서 가져온다. 정상·실패·주소 변경과 목록 조합은 개발용 `/ui-preview/states`에서 확인할 수 있다.

- `SafeImage`의 바깥 `span`은 `position: relative`이며 기본 너비와 높이는 각각 `100%`다. 부모의 두 치수를 정하거나 `className`으로 바깥 영역 크기를 지정한다. 비율로 정할 때는 너비와 `height: auto`, `aspectRatio`를 함께 지정한다. `next/image`의 `fill`도 이 영역을 채우므로 `position: static`으로 덮어쓰지 않는다.
- 기본 이미지는 `<img>`이며 영역을 `cover`로 채운다. 로딩 중에는 회색 배경을 표시하고, 로드가 끝나면 배경을 제거해 이미지의 투명 영역을 유지한다. 주소가 없거나 공백뿐일 때와 로딩에 실패했을 때는 회색 바탕에 🐱를 표시한다. 주소가 바뀌면 로딩과 실패 상태를 초기화한다. `alt`는 필수이며 장식용은 `alt=""`로 지정한다.
- `renderImage`는 클라이언트 컴포넌트에서 사용한다. 이미지의 `src`, `alt`, `className`, `onLoad`, `onError`를 모두 전달한다. 서명 URL에는 `unoptimized`를 사용한다.

```tsx
'use client';

import Image from 'next/image';
import { SafeImage } from '@gilnyang/ui';

<>
  <SafeImage src={cat.photoUrl} alt={cat.name} className={styles.thumbnail} />
  <SafeImage
    src={profileUrl}
    alt="프로필 사진"
    className={styles.avatar}
    renderImage={(props) => <Image {...props} fill sizes="64px" unoptimized />}
  />
</>;
```

- `Skeleton`은 각 화면이 조합하는 로딩 블록이다. `rect`는 기본 너비·높이 `100%`와 반경 `r4`를 쓴다. 부모 높이가 정해지지 않았다면 `height`를 전달한다. `circle`은 `width`를 지름으로 쓰고 `text`는 기본 높이 16px와 반경 `r2`를 쓴다. `radius`에는 테마의 반경 키를 지정한다.
- ㊻의 `#F1F2F4`는 테마에 없어 기존 `vars.color.bg.neutralWeak`(`#F3F4F5`)를 사용한다(사용자 결정). 움직임 줄이기를 켜면 애니메이션을 멈춘다. 각 블록은 `aria-hidden`이므로 상위 목록에 로딩 상태를 한 번 표시한다.

```tsx
import { Skeleton } from '@gilnyang/ui';

<section aria-label="고양이 목록" aria-busy={isLoading}>
  {isLoading ? (
    <>
      <Skeleton variant="circle" width={48} />
      <Skeleton variant="text" width="70%" />
      <Skeleton height={265} radius="r4" />
    </>
  ) : (
    <CatList />
  )}
</section>;
```

### 어드민 공통 셸과 목록

- `apps/admin/src/app/(console)/layout.tsx`에서 `AdminShellNavigation`을 한 번 연결한다. 화면별로 `AdminLayout`이나 `main`을 중복해서 넣지 않는다. A1 로그인은 그룹 밖에 둔다.
- `apps/admin/src/components/admin-menu.ts`에서 경로와 상위 메뉴를 매핑한다. 콘텐츠는 `/contents/cats`로 이동하며 밥자리 상세도 콘텐츠로 표시한다. Next 링크와 현재 위치는 앱에서 `@gilnyang/ui`의 `AdminSidebar`에 전달한다.
- `AdminAccountContainer`는 개발 모드에서만 화면 확인용 ID 1을 표시한다. 로그인 요청을 보내지 않는다. A의 어드민 `GET /auth/me`와 로그아웃 API가 준비되면 이곳에서 연결한다. 그전까지 운영 빌드의 계정 영역은 대기 상태를 유지한다. 미인증 상태를 전달받으면 `/login`으로 이동하며 `onLogout`이 없으면 버튼을 숨긴다.
- A·C·E의 클라이언트 목록 화면은 `@/components/AdminListTable`에서 `AdminListTable`, `AdminColumn<T>`, `AdminListState<T>`를 가져온다. 화면이 검색 조건·페이지·API 요청을 관리한다. 검색·필터 적용 시 페이지를 1로 바꾸고 조회 키에 조건과 페이지를 함께 넣는다.
- 성공 시 `rows`에는 서버가 보낸 한 페이지, `totalCount`에는 조건에 맞는 전체 건수를 전달한다. `@gilnyang/ui`의 `ADMIN_PAGE_SIZE`는 20이다. 브라우저에서 행을 다시 자르지 않는다. 기본 표기는 `전체 N건`이며 `formatTotal`을 생략할 수 있다.
- 최초 로딩에만 표 스켈레톤 10행을 표시한다. 성공 0건은 `emptyMessage`, 실패는 `ErrorState`와 `onRetry`를 사용한다. 재시도 중에는 `retrying`을 전달한다.
- 페이지 번호가 두 개 이상 빠지는 구간에만 생략 부호를 표시한다. 루트에서 `pnpm --filter @gilnyang/ui test`로 검사한다.

### 어드민 공지 A4

- `apps/admin/src/app/(console)/notices`의 목록, `new`, `[noticeId]`, `[noticeId]/edit`가 `features/notices`의 화면을 연결한다. A4-3은 상세 안의 삭제 모달, A4-4는 목록 0건 상태다.
- `?page=`는 1부터 시작한다. 새 공지는 1페이지 기준 상세로, 수정은 기존 페이지 기준 상세로, 삭제는 기존 목록으로 이동한다. 마지막 페이지가 사라지면 최신 응답의 `totalCount`로 공통 표가 보정한다. 목록은 상단에 `게시한 공지 N개`를 표시하고 하단 `formatTotal`에는 정렬 안내를 넣는다.
- `NoticeForm`은 작성·수정에서 같은 입력을 쓰고, `NoticePreview`는 제목·본문과 KST 게시일(작성 중에는 오늘)을 받는다. 어드민 미리보기는 사용자 읽음 기록을 남기지 않는다. 생성된 Zod 스키마에 공백과 글자 수 검사를 추가한다. 공통 오류 코드 문구를 우선하고, 400은 정책 00 §5.2의 서버 문구, 404는 승인된 안내를 사용한다. 표시할 문구가 없는 네트워크·500 등의 오류에는 등록·수정 시 “저장하지 못했어요. 잠시 후 다시 시도해 주세요.”, 삭제 시 “삭제하지 못했어요. 잠시 후 다시 시도해 주세요.”를 Snackbar로 표시한다. 공지 변경 요청은 오프라인에서 재연결을 기다리지 않으며 실패해도 입력값과 삭제 모달을 유지한다.
- 개발 전용 [오프라인 미리보기](http://localhost:3001/notices/ui-preview)는 메모리 데이터만 사용한다. 작성·수정·삭제는 새로고침하면 초기화된다. `?case=many&page=3`에서 마지막 1건 삭제, `?case=empty`·`loading`·`fetching`·`error`에서 목록 상태, `?case=fail`에서 변경 실패, `?view=detail&id=999`에서 404 안내를 확인한다. 운영 빌드에서는 개발용 모듈을 가져오지 않고 `notFound()`를 호출한다.
- 루트에서 `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=error pnpm --filter @gilnyang/admin test`로 입력 검증, URL과 오류 문구의 단위 테스트를 실행한다.

### A·C 목록 조회 예시

`@tanstack/react-query`의 `keepPreviousData`로 다음 응답이 올 때까지 기존 행을 유지한다. 아래 타입과 조회 함수는 화면별 API에 맞게 연결하는 예시다. 조회 조건을 변경할 때는 검색어·필터와 페이지 1을 함께 적용하고, 사용 중인 모든 조건을 `queryKey`에 넣는다.

```tsx
'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { AdminListTable, type AdminColumn, type AdminListState } from '@/components/AdminListTable';

type ListProps<T> = {
  page: number;
  search: string;
  onPageChange: (page: number) => void;
  loadPage: (page: number, search: string) => Promise<{ rows: T[]; totalCount: number }>;
};

function useListState<T>(
  resource: 'users' | 'cats',
  { page, search, loadPage }: ListProps<T>,
): AdminListState<T> {
  const query = useQuery({
    queryKey: ['admin', resource, search, page],
    queryFn: () => loadPage(page, search),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      onRetry: () => void query.refetch(),
      retrying: query.isFetching,
    };
  }
  return {
    status: 'success',
    rows: query.data.rows,
    totalCount: query.data.totalCount,
    fetching: query.isPlaceholderData || query.isFetching,
  };
}

// A · 사용자
type User = { id: number; nickname: string };
const userColumns: AdminColumn<User>[] = [
  {
    id: 'nickname',
    header: '닉네임',
    cell: (user) => <Link href={`/users/${user.id}`}>{user.nickname}</Link>,
  },
];

export function UserList(props: ListProps<User>) {
  const state = useListState('users', props);
  return (
    <AdminListTable
      caption="사용자 목록"
      columns={userColumns}
      state={state}
      page={props.page}
      onPageChange={props.onPageChange}
      getRowId={(user) => String(user.id)}
      emptyMessage="조건에 맞는 사용자가 없어요."
    />
  );
}

// C · 콘텐츠
type Cat = { id: number; name: string };
const catColumns: AdminColumn<Cat>[] = [
  {
    id: 'name',
    header: '냥이 이름',
    cell: (cat) => <Link href={`/contents/cats/${cat.id}`}>{cat.name}</Link>,
  },
];

export function CatList(props: ListProps<Cat>) {
  const state = useListState('cats', props);
  return (
    <AdminListTable
      caption="냥이 카드 목록"
      columns={catColumns}
      state={state}
      page={props.page}
      onPageChange={props.onPageChange}
      getRowId={(cat) => String(cat.id)}
      emptyMessage="조건에 맞는 냥이 카드가 없어요."
    />
  );
}
```

`fetching`은 선택 속성이다. 이전 응답을 표시하거나 다시 조회하는 동안에는 페이지 번호와 행이 다를 수 있어 표에 갱신 중임을 알리고 행 조작과 페이지 이동을 잠근다. 현재 버튼의 초점은 유지한다. 전체 건수로 페이지를 보정하는 시점은 최신 응답이 확정된 뒤다.

## 담당 영역

| 담당 | 주요 영역                                                 |
| ---- | --------------------------------------------------------- |
| A    | 백엔드 공통 기반, 인증·회원·알림, 어드민 A1/A3/A5, Cron ③ |
| B    | 도감·AI·고양이 상세·안부·공용 업로드, Cron ④              |
| C    | 지도·비밀 밥자리·위치·활동 동네, 어드민 A6                |
| D    | 급식 SOS·돌봄 일지·수호집사 승급, Cron ①②                 |
| E    | 인프라·CI·공통 UI·공지·초대 코드·어드민 셸 및 A2/A4/A7    |

어드민 A2의 화면·조회는 E가 맡고 승인·반려 로직은 D의 `GuardianApplicationService` 계약을 호출한다. 공용 업로드는 B 소유다. 나머지 담당 간 테이블 소유권, 함수 계약, Cron 시간·동작은 정책 원문을 따른다.

어드민 A7 서버는 `apps/server/src/admin/invite-codes/`에서 운영자 코드만 최근 발급순으로 조회한다(`page`·`status`·`q`, 20건, `items`·`totalCount`). 일괄 발급은 같은 트랜잭션에서 `apps/server/src/invite-codes/`의 `InviteCodeService.generate(tx, issuer)`를 1~10번 호출한다. 폐기는 사용 전 코드만 변경하며 재폐기는 204, 이미 사용된 코드는 409 `INVITE_CODE_ALREADY_USED`다.

수호집사 초대 코드 MY14·MY14-1·MY15는 `apps/web/src/app/(app)/me/invite-codes/page.tsx`와 `features/invite-codes/`에 둔다. 뒤로 갈 이력이 없으면 `/me`로 이동한다. `apps/server/src/invite-codes/`의 `MyInviteCodesService`가 `GET /api/v1/me/invite-codes`와 같은 경로의 POST를 담당한다. 발급 순으로 코드·상태·발급일만 내려주며 사용한 사람은 노출하지 않는다. 웹은 `useGetMeInviteCodes`·`usePostMeInviteCodes`를 사용하며 발급 성공·한도 경합 시 목록을 다시 조회한다. 개발 전용 `/ui-preview/invite-codes`는 API 없이 확인한다.

어드민 A7 화면은 `apps/admin/src/app/(console)/invite-codes/page.tsx`와 `features/invite-codes/`에 둔다. `/invite-codes`에서 상태·검색·페이지를 URL에 유지하고 발급 후 전체 목록 첫 페이지로 돌아간다. 개발 전용 `/ui-preview/invite-codes`는 셸 그룹 밖에서 샘플 데이터로 동작한다.

자세한 책임 표는 [담당자 가이드](role-assignment.md)와 `docs/policies/00~05`를 참조한다. 기존 정책 원문은 요약본으로 대체하지 않는다.

## 패키지 의존 원칙

- 앱은 실제 사용하는 공용 패키지만 `workspace:*`로 선언하고, 패키지 이름은 `@gilnyang/web`, `@gilnyang/admin`, `@gilnyang/server`, `@gilnyang/ui`, `@gilnyang/theme`, `@gilnyang/api`, `@gilnyang/shared`, `@gilnyang/map`, `@gilnyang/cat-card` 기준이다. 2026-12-18 현재 web·admin은 shared·theme·ui·api·map·cat-card 6개를, server는 shared만 연결했다. 패키지별 제공 방식(shared만 `dist` 빌드)은 [통합 설정 가이드](configuration.md)의 "공용 패키지 구성"을 따른다.
- 프론트엔드는 공용 UI·theme 및 API 클라이언트를 소비할 수 있다. 서버는 API 계약과 필요한 shared 코드를 소비할 수 있다. `ui`와 `theme`의 소유자는 E이며, 도메인 기능 소유권은 각 정책 담당자에게 남는다.
- 공용 패키지는 앱을 의존하지 않는다. `packages/` 간 의존 방향은 `ui` → `theme` · `shared`, `map` → `ui` · `theme`, `cat-card` → `ui` · `theme` · `shared`만 허용하며 순환 참조를 만들지 않는다. 세부 방향은 정책 00 §6.5를 따른다.
- 어드민(`admin`)과 함께 쓰는 담당 컴포넌트는 별도 패키지로 둔다: `packages/map`(C 소유, 어드민 `A6-3`, 2026-12-18 생성), `packages/cat-card`(B 소유, 어드민 `A6`, 2026-12-18 생성). 패키지 뼈대는 E가 맡는다(정책 00 §6.5 · X6).
- TypeScript `paths` 별칭은 각 앱 내부 경로에만 사용한다. 다른 Workspace는 패키지 이름과 exports로 접근한다.
- API 계약은 `docs/policies/06_API_엔드포인트_통합명세.md`가 기준이다. 생성 클라이언트는 Orval 절차에 따르며 생성물을 직접 편집하지 않는다.

## 기준 문서

정책과 ERD가 이 안내보다 우선한다. 인증·권한·보안·트랜잭션·Cron·API 계약은 해당 정책 절을 직접 확인한다.

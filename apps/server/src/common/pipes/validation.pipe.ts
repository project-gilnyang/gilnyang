// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DTO 검증
// 📍 이 파일: apps/server/src/common/pipes/validation.pipe.ts
// 🔨 상태: 구현 완료(2026-12-18)
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//

import { ValidationPipe } from '@nestjs/common';

// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.
//nest에서 제공하는 ValidationPipe 를 사용해서 DTO에 있는 검증 데코레이터를 전역으로 자동 검사한다
//함수 형식으로 만들고 타입도 ValidationPipe를 사용
//함수 안에는 ValidationPipe의 옵션을 작성
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true, //DTO에 없는 필드는 자동 삭제
    forbidNonWhitelisted: true, //DTO에 없는 필드가 오면 거절(400)
    transform: true, //요청 값의 평범한 객체를 DTO 클래스 인스턴스로 변환
  });
}

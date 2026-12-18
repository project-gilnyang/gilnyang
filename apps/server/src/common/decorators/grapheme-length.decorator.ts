// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 이모지 1자 검증
// 📍 이 파일: apps/server/src/common/decorators/grapheme-length.decorator.ts
// 🔨 상태: 구현 (26-12-18)
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.

import { countGraphemes } from '@gilnyang/shared';
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

export function GraphemeLength(
  min: number,
  max: number,
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'graphemeLength',
      target: object.constructor,
      propertyName: propertyName as string,
      constraints: [min, max],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          if (typeof value !== 'string') {
            return false;
          }
          const [minLength, maxLength] = args.constraints as [number, number];
          const length = countGraphemes(value);
          return length >= minLength && length <= maxLength;
        },
        defaultMessage(args: ValidationArguments) {
          const [minLength, maxLength] = args.constraints as [number, number];
          return `${minLength}~${maxLength}자로 입력해 주세요`;
        },
      },
    });
  };
}

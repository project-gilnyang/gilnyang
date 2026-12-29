// 담당 E · MY14·MY15 수호집사 초대 코드
import { COUNT_LIMIT } from '@gilnyang/shared';
import type {
  GetMeInviteCodesResponseDto as List,
  PostMeInviteCodesResponseDto as Issued,
  MyInviteCodeItemDto,
} from '@gilnyang/api/user';

export const limit = COUNT_LIMIT.guardianInviteCodes;
export const atLimit = (issuedCount: number) => issuedCount >= limit;
export const canCopy = (status: MyInviteCodeItemDto['status']) => status === 'UNUSED';

// 다른 탭에서 먼저 발급했거나 목록이 이미 갱신된 경우에는 서버 재조회에 맡긴다.
export function appendIssued(previous: List | undefined, result: Issued): List | undefined {
  if (
    !previous ||
    result.issuedCount !== previous.issuedCount + 1 ||
    previous.items.length !== previous.issuedCount ||
    previous.items.some((item) => item.code === result.code)
  )
    return previous;
  const { issuedCount, code, status, createdAt } = result;
  return { issuedCount, items: [...previous.items, { code, status, createdAt }] };
}

export async function copyMessage(code: string, write: (code: string) => Promise<void>) {
  try {
    await write(code);
    return '코드를 복사했어요.';
  } catch {
    return '복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.';
  }
}

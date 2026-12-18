// 👤 담당: C — 위치 권한 안내 시트 ㊿
// 📍 이 파일: packages/map/src/components/LocationPermissionSheet/LocationPermissionSheet.css.ts
//
// 한 줄의 글자 모양. 제목·본문(description)·버튼 모양은 E의 BottomSheet가 정한다.
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';

export const hint = style({
  margin: 0,
  color: vars.color.fg.neutralMuted,
  fontSize: 14,
  lineHeight: 1.5,
});

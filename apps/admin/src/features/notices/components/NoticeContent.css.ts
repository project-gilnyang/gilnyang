// 담당 E · A4-1·A4-2. 셸의 최소 너비를 따르고 1440px를 넘으면 왼쪽 패널만 늘어난다.
import { style } from '@vanilla-extract/css';
import { vars } from '@gilnyang/theme';

const { color, radius, dimension: space } = vars;

export const columns = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 336px',
  alignItems: 'start',
  gap: space.x6,
});

export const stack = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x5,
  minWidth: 0,
});

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space.x2,
  fontSize: 14,
  fontWeight: 700,
  lineHeight: '17px',
});

const input = style({
  width: '100%',
  padding: `${space.x3} ${space.x3_5}`,
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  borderRadius: radius.r2_5,
  fontSize: 15,
  fontWeight: 400,
  lineHeight: '22px',
  ':focus': { borderColor: color.stroke.neutralContrast },
});

export const titleInput = style([input, { height: space.x12 }]);
export const bodyInput = style([
  input,
  { height: 300, resize: 'vertical', overflowWrap: 'anywhere' },
]);

export const counter = style({
  textAlign: 'right',
  color: color.fg.neutralMuted,
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '14px',
});

const hint = style({
  padding: `${space.x3} ${space.x4}`,
  borderRadius: radius.r3,
  fontSize: 14,
  lineHeight: '21px',
});

export const note = style([
  hint,
  { background: color.bg.neutralMuted, color: color.fg.neutralMuted },
]);
export const warning = style([
  hint,
  { background: color.bg.warningWeak, color: color.fg.warningContrast },
]);

export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: space.x3,
});
export const action = style({ minWidth: 120 });
export const submit = style({ minWidth: 140 });

const panel = style({
  display: 'flex',
  flexDirection: 'column',
  borderRadius: radius.r4,
  background: color.bg.layerDefault,
  border: `1px solid ${color.stroke.neutralWeak}`,
  overflowWrap: 'anywhere',
});

export const article = style([panel, { padding: space.x7, gap: space.x3_5 }]);
export const articleTitle = style({
  fontSize: 20,
  fontWeight: 700,
  lineHeight: '24px',
  whiteSpace: 'pre-wrap',
});
export const meta = style({ fontSize: 14, color: color.fg.neutralMuted, lineHeight: '17px' });
export const body = style({
  borderTop: `1px solid ${color.bg.neutralWeakPressed}`,
  paddingTop: space.x3_5,
  fontSize: 15,
  lineHeight: '24px',
  whiteSpace: 'pre-wrap',
});

export const preview = style([panel, { padding: space.x6, gap: space.x4 }]);
export const previewHeading = style({ fontSize: 18, fontWeight: 700, lineHeight: '22px' });

export const phone = style([
  panel,
  {
    width: 258,
    height: 559,
    alignSelf: 'center',
    overflow: 'hidden',
    fontSize: 12,
    lineHeight: '14.4px',
  },
]);

export const phoneBar = style({
  position: 'relative',
  flexShrink: 0,
  textAlign: 'center',
  paddingBlock: space.x2_5,
  fontWeight: 700,
});
export const backIcon = style({
  position: 'absolute',
  top: space.x2,
  left: space.x1_5,
  width: 17,
  height: 17,
});

export const phoneContent = style({
  padding: `${space.x3} ${space.x2_5}`,
  overflowY: 'auto',
  whiteSpace: 'pre-wrap',
  ':focus-visible': { outlineOffset: -2 },
});
export const phoneTitle = style({ fontSize: 13.2, fontWeight: 700, lineHeight: '16px' });
export const phoneDate = style({
  display: 'block',
  marginBlock: space.x1,
  color: color.fg.neutralMuted,
});
export const phoneBody = style({
  borderTop: `1px solid ${color.bg.neutralWeak}`,
  paddingTop: space.x2_5,
});

export const notFound = style({
  display: 'flex',
  minHeight: 300,
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space.x4,
});

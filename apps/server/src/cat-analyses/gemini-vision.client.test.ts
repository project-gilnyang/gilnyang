import { countGraphemes } from '@gilnyang/shared';
import { describe, expect, it, vi } from 'vitest';

import { GeminiVisionClient } from './gemini-vision.client.js';

describe('GeminiVisionClient.analyzeCat', () => {
  it('suggestedName(12자)과 suggestedNote(100자)가 상한을 넘으면 이모지 단위로 자른다', async () => {
    const client = new GeminiVisionClient();
    const longName = `  ${'🐱‍👤'.repeat(15)}  `;
    const longNote = `${'가'.repeat(95)}${'👨‍👩‍👧‍👦'.repeat(10)}`;

    (client as unknown as { client: unknown }).client = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            cat_count: 1,
            person_visible: false,
            is_clear: true,
            clarity_issue: 'NONE',
            reason: 'ok',
            coat_code: 'CHEESE_TABBY',
            coat_confidence: 0.95,
            ear_tip: 'NONE',
            season: 'SPRING',
            time_of_day: 'DAY',
            place_type: 'ALLEY',
            name: longName,
            greeting: longNote,
          }),
        }),
      },
    };

    const result = await client.analyzeCat(Buffer.from('jpg'));

    expect(result.suggestedName).not.toBeNull();
    expect(countGraphemes(result.suggestedName!)).toBe(12);
    expect(result.suggestedNote).not.toBeNull();
    expect(countGraphemes(result.suggestedNote!)).toBe(100);
  });

  it('빈 문자열 또는 공백만 있는 초안은 null로 반환한다', async () => {
    const client = new GeminiVisionClient();

    (client as unknown as { client: unknown }).client = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            cat_count: 1,
            person_visible: false,
            is_clear: true,
            clarity_issue: 'NONE',
            reason: 'ok',
            coat_code: 'UNKNOWN',
            coat_confidence: 0.5,
            ear_tip: 'UNKNOWN',
            season: 'UNKNOWN',
            time_of_day: 'UNKNOWN',
            place_type: 'UNKNOWN',
            name: '   ',
            greeting: '',
          }),
        }),
      },
    };

    const result = await client.analyzeCat(Buffer.from('jpg'));

    expect(result.suggestedName).toBeNull();
    expect(result.suggestedNote).toBeNull();
  });
});

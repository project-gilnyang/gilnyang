// 어드민 접속기록 전송(sender) 시험 (D21)
// 확인 대상: toLogStreamName · AdminAccessLogSender.send/ensureStream
// - AWS는 호출하지 않음. client를 가짜로 바꿔 끼워 어떤 명령이 어떤 순서·내용으로 나가는지만 확인.
// - 실제 CloudWatch 전송은 시험 로그 그룹으로 수동 확인 (이 시험 범위 아님).

import {
  CreateLogStreamCommand,
  PutLogEventsCommand,
  ResourceAlreadyExistsException,
  ResourceNotFoundException,
} from '@aws-sdk/client-cloudwatch-logs';
import { describe, expect, it, vi } from 'vitest';

import {
  AdminAccessLogSender,
  toLogStreamName,
  type AdminAccessLogRecord,
} from './admin-access-log.sender.js';

const GROUP = '/gilnyang/test/admin-access';

// private 필드인 client를 가짜로 교체한 sender를 만든다.
function createSender(send: (command: unknown) => Promise<unknown>) {
  const sender = new AdminAccessLogSender();
  const fakeSend = vi.fn(send);
  (sender as unknown as { client: { send: typeof fakeSend } }).client = { send: fakeSend };
  return { sender, fakeSend };
}

const alreadyExists = () =>
  new ResourceAlreadyExistsException({ message: 'exists', $metadata: {} });

describe('toLogStreamName', () => {
  it('한국 날짜 기준으로 server-YYYY-MM-DD 이름을 만든다', () => {
    // 2026-12-31 14:20:05 KST
    expect(toLogStreamName(Date.parse('2026-12-31T05:20:05Z'))).toBe('server-2026-12-31');
  });

  it('UTC로는 전날이어도 한국 날짜로 나눈다 (자정 경계)', () => {
    // UTC 2026-12-31 15:30 = KST 2027-01-01 00:30
    expect(toLogStreamName(Date.parse('2026-12-31T15:30:00Z'))).toBe('server-2027-01-01');
    // UTC 2026-12-31 14:59:59 = KST 2026-12-31 23:59:59
    expect(toLogStreamName(Date.parse('2026-12-31T14:59:59Z'))).toBe('server-2026-12-31');
  });
});

describe('AdminAccessLogSender.send', () => {
  const rec = (timestamp: number, message = `m${timestamp}`): AdminAccessLogRecord => ({
    timestamp,
    message,
  });
  const T0 = Date.parse('2026-12-31T05:20:05Z');

  it('보낼 것이 없으면 AWS를 호출하지 않는다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    await sender.send(GROUP, []);
    expect(fakeSend).not.toHaveBeenCalled();
  });

  it('스트림 생성 → 전송 순서로 호출하고, 그룹·스트림 이름이 맞다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    await sender.send(GROUP, [rec(T0)]);

    expect(fakeSend).toHaveBeenCalledTimes(2);
    const [first, second] = fakeSend.mock.calls.map((call) => call[0]);
    expect(first).toBeInstanceOf(CreateLogStreamCommand);
    expect((first as CreateLogStreamCommand).input).toEqual({
      logGroupName: GROUP,
      logStreamName: 'server-2026-12-31',
    });
    expect(second).toBeInstanceOf(PutLogEventsCommand);
    expect((second as PutLogEventsCommand).input.logGroupName).toBe(GROUP);
    expect((second as PutLogEventsCommand).input.logStreamName).toBe('server-2026-12-31');
  });

  it('쪽지를 시간순으로 정렬해 보내되, 받은 배열은 바꾸지 않는다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    const input = [rec(T0 + 2000), rec(T0), rec(T0 + 1000)];
    const snapshot = input.map((r) => r.timestamp);

    await sender.send(GROUP, input);

    const put = fakeSend.mock.calls[1][0] as PutLogEventsCommand;
    expect(put.input.logEvents?.map((e) => e.timestamp)).toEqual([T0, T0 + 1000, T0 + 2000]);
    expect(input.map((r) => r.timestamp)).toEqual(snapshot);
  });

  it('스트림 이름은 가장 이른 쪽지의 한국 날짜 기준이다 (묶음이 자정을 걸쳐도)', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    const beforeMidnight = Date.parse('2026-12-31T14:59:59Z'); // KST 12-31 23:59:59
    const afterMidnight = Date.parse('2026-12-31T15:00:01Z'); // KST 01-01 00:00:01
    await sender.send(GROUP, [rec(afterMidnight), rec(beforeMidnight)]);

    const put = fakeSend.mock.calls[1][0] as PutLogEventsCommand;
    expect(put.input.logStreamName).toBe('server-2026-12-31');
  });

  it('같은 스트림에는 두 번째부터 생성을 다시 요청하지 않는다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    await sender.send(GROUP, [rec(T0)]);
    await sender.send(GROUP, [rec(T0 + 1000)]);

    const commands = fakeSend.mock.calls.map((call) => call[0]);
    expect(commands.filter((c) => c instanceof CreateLogStreamCommand)).toHaveLength(1);
    expect(commands.filter((c) => c instanceof PutLogEventsCommand)).toHaveLength(2);
  });

  it('날짜가 바뀌면 새 스트림을 만든다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    await sender.send(GROUP, [rec(Date.parse('2026-12-31T05:00:00Z'))]);
    await sender.send(GROUP, [rec(Date.parse('2027-01-01T05:00:00Z'))]);

    const created = fakeSend.mock.calls
      .map((call) => call[0])
      .filter((c): c is CreateLogStreamCommand => c instanceof CreateLogStreamCommand)
      .map((c) => c.input.logStreamName);
    expect(created).toEqual(['server-2026-12-31', 'server-2027-01-01']);
  });

  it('스트림이 이미 있다는 오류는 무시하고 전송한다', async () => {
    const { sender, fakeSend } = createSender(async (command) => {
      if (command instanceof CreateLogStreamCommand) throw alreadyExists();
      return {};
    });

    await expect(sender.send(GROUP, [rec(T0)])).resolves.toBeUndefined();
    expect(
      fakeSend.mock.calls.map((call) => call[0]).some((c) => c instanceof PutLogEventsCommand),
    ).toBe(true);
  });

  it('스트림 생성이 다른 이유로 실패하면 오류를 던지고, 전송은 시도하지 않는다', async () => {
    const { sender, fakeSend } = createSender(async (command) => {
      if (command instanceof CreateLogStreamCommand) {
        throw new ResourceNotFoundException({ message: 'no group', $metadata: {} });
      }
      return {};
    });

    await expect(sender.send(GROUP, [rec(T0)])).rejects.toBeInstanceOf(ResourceNotFoundException);
    expect(
      fakeSend.mock.calls.map((call) => call[0]).some((c) => c instanceof PutLogEventsCommand),
    ).toBe(false);
  });

  it('생성에 실패했던 스트림은 기억하지 않아, 다음 전송에서 다시 만들기를 시도한다', async () => {
    let failCreate = true;
    const { sender, fakeSend } = createSender(async (command) => {
      if (command instanceof CreateLogStreamCommand && failCreate) {
        failCreate = false;
        throw new ResourceNotFoundException({ message: 'no group', $metadata: {} });
      }
      return {};
    });

    await expect(sender.send(GROUP, [rec(T0)])).rejects.toThrow();
    await expect(sender.send(GROUP, [rec(T0 + 1000)])).resolves.toBeUndefined();

    const creates = fakeSend.mock.calls.filter((call) => call[0] instanceof CreateLogStreamCommand);
    expect(creates).toHaveLength(2);
  });

  it('전송(PutLogEvents) 실패는 삼키지 않고 그대로 던진다', async () => {
    const boom = new Error('network down');
    const { sender } = createSender(async (command) => {
      if (command instanceof PutLogEventsCommand) throw boom;
      return {};
    });

    await expect(sender.send(GROUP, [rec(T0)])).rejects.toBe(boom);
  });

  it('로그 그룹이 다르면 같은 이름의 스트림이라도 각각 만든다', async () => {
    const { sender, fakeSend } = createSender(async () => ({}));
    await sender.send('/group/a', [rec(T0)]);
    await sender.send('/group/b', [rec(T0)]);

    const creates = fakeSend.mock.calls.filter((call) => call[0] instanceof CreateLogStreamCommand);
    expect(creates).toHaveLength(2);
  });
});

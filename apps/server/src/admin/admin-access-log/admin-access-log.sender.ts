// 어드민 접속기록을 CloudWatch Logs로 전송 (D21)
// - AWS 라이브러리를 직접 호출하는 유일한 파일. 모으기·타이머·실패 처리는 service가 담당.
// - 인증은 EC2 역할(기본 자격 증명 체인)을 사용. S3 서비스(s3-storage.service.ts)와 같은 방식.
// - 이 파일은 실패를 처리하지 않고 그대로 던짐. 실패 처리(일반 로그로 대체)는 호출한 service의 몫.

import {
  CloudWatchLogsClient,
  CreateLogStreamCommand,
  PutLogEventsCommand,
  ResourceAlreadyExistsException,
} from '@aws-sdk/client-cloudwatch-logs';
import { toKst } from '@gilnyang/shared';
import { Injectable } from '@nestjs/common';

// CloudWatch가 받는 쪽지 한 장의 모양.
// - timestamp: CloudWatch가 시간순으로 줄 세울 때 쓰는 시각. 밀리초 숫자 (Date.now())
// - message: 쪽지 내용. 문자열만 가능하므로 접속기록 한 줄(entry)을 JSON.stringify한 값을 넣음.
export type AdminAccessLogRecord = {
  timestamp: number;
  message: string;
};

// 로그 스트림(서랍) 이름, 로그 그룹안에 들어있는 목록
// - 한국 날짜 기준으로 하루에 하나 생성.
// - 예: 2026-12-31 14:20 KST → 'server-2026-12-31'
// - 서버의 시간대와 무관하게 한국의 하루로 나누기 위해 toKst를 사용.
export function toLogStreamName(timestamp: number): string {
  return `server-${toKst(timestamp).format('YYYY-MM-DD')}`;
}

@Injectable()
export class AdminAccessLogSender {
  // 필드로 선언할 것. constructor 인자로 두면 Nest가 의존성으로 착각해 서버가 시작되지 않음.
  private readonly client = new CloudWatchLogsClient({
    region: process.env.AWS_REGION || 'ap-northeast-2',
  });

  // 우리 서버가 이미 만든(또는 이미 있음을 확인한) 스트림 이름표를 기억. 같은 스트림에 매번 생성 요청을 보내지 않기 위함.
  // 이름표는 `${로그 그룹}/${스트림}` 모양. 그룹이 다르면 같은 이름이어도 다른 스트림이므로 그룹을 포함.
  // new Set() 으로 knownStreams들을 담는 목록 객체를 만든다.
  private readonly knownStreams = new Set<string>();

  // 스트림이 없으면 생성하는 함수
  // logStreamName 자리에 위에서 toLogStreamName 함수가 만든 로그 스트림이 들어감
  private async ensureStream(logGroupName: string, logStreamName: string): Promise<void> {
    //서버쪽에서 스트림 이름을 기억하기 위해 key 라는 변수에 담아 기억한다 (이중으로 보내지 않기위해)
    const key = `${logGroupName}/${logStreamName}`;
    if (this.knownStreams.has(key)) return;

    try {
      await this.client.send(new CreateLogStreamCommand({ logGroupName, logStreamName }));
    } catch (error) {
      // 'ResourceAlreadyExistsException'은 이미 있다는 뜻이므로 정상으로 취급.
      // 그 외 오류(권한 없음, 로그 그룹 없음 등)는 그대로 던짐.
      if (!(error instanceof ResourceAlreadyExistsException)) throw error;
    }

    // try/catch 밖에 둘 것. 다른 오류로 던져졌다면 여기까지 오지 않으므로
    // 만들지 못한 스트림을 만들었다고 기억하는 일이 없음.
    // .add() 로 추가하고 기억함
    this.knownStreams.add(key);
  }

  // 이벤트 로그를 aws 스트림에 전송하는 함수
  //- 쪽지 묶음을 CloudWatch에 전송. 실패하면 오류를 그대로 던짐.
  //- send 함수가 서버 -> aws로 로그 스트림을 보냄
  async send(logGroupName: string, records: AdminAccessLogRecord[]): Promise<void> {
    // 1) 보낼 것이 없으면 AWS를 호출하지 않음. (빈 요청은 AWS가 오류로 거절)
    if (records.length === 0) return;

    // 2) 시간순 정렬. CloudWatch는 시간순이 아니면 묶음을 거절함.
    //    sort는 원본을 바꾸므로 복사본([...records])을 정렬. 호출한 쪽의 배열은 그대로 유지.
    const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);

    // 3) 스트림 이름은 가장 이른 쪽지의 한국 날짜 기준. 묶음이 자정을 걸쳐도 한 스트림에 함께 넣음.
    const logStreamName = toLogStreamName(sorted[0].timestamp);

    // 4) 스트림이 없으면 만들고
    await this.ensureStream(logGroupName, logStreamName);

    // 5) 쪽지 전송. try/catch 없이 던져야 service가 실패를 알고 대체 처리를 할 수 있음.
    await this.client.send(
      new PutLogEventsCommand({ logGroupName, logStreamName, logEvents: sorted }),
    );
  }
}

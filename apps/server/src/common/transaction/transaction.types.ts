import type { PostgresClient } from '@prisma/orm-postgres/runtime';
import type { Contract } from '../../prisma/contract.js';

// Tx: 트랜잭션 안에서 쓰는 DB 접속 변수(tx)의 타입
//   db.transaction(async (tx) => { ... })   ← 이 tx의 타입에 Tx라는 이름 붙임
// 새로 만든 타입이 아니라, 라이브러리에 이미 있는 타입을 꺼내 이름 붙인 것
//   TransactionFn        db.transaction 함수 자체의 타입 (중간 단계, 파일 안에서만 사용)
//   TransactionCallback  그 함수에 넘기는 콜백 (tx) => { } 의 타입 (중간 단계)
//   Tx                   콜백이 받는 tx의 타입 (다른 파일에서 쓰는 건 이것뿐이라 export)
// 쓰는 곳: tx를 받는 함수의 매개변수. 예) async closeActiveBySpot(tx: Tx, spotId: number)

type TransactionFn = PostgresClient<Contract>['transaction'];
type TransactionCallback = Parameters<TransactionFn>[0];

export type Tx = Parameters<TransactionCallback>[0];

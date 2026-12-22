'use client';

// 담당 E · 정책 05 §6.7, 07 §3.11. API 요청과 검색·필터 상태는 목록 화면이 관리한다.
import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import {
  FlexRender,
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table';

import {
  ADMIN_PAGE_SIZE,
  AdminTable,
  AdminTableEmpty,
  AdminTableSkeleton,
  ErrorState,
  Pagination,
} from '@gilnyang/ui';

export interface AdminColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

export type AdminListState<T> =
  | { status: 'loading' }
  | { status: 'error'; onRetry: () => void; retrying?: boolean }
  | { status: 'success'; rows: readonly T[]; totalCount: number };

export interface AdminListTableProps<T> {
  caption: string;
  columns: readonly AdminColumn<T>[];
  state: AdminListState<T>;
  getRowId: (row: T) => string;
  /** 1부터 시작한다. 검색·필터를 적용할 때 화면에서 1로 초기화한다. */
  page: number;
  onPageChange: (page: number) => void;
  emptyMessage: string;
  formatTotal?: (totalCount: number) => ReactNode;
}

const features = tableFeatures({
  rowPaginationFeature,
  columnMeta: {} as Pick<CSSProperties, 'width' | 'textAlign'>,
});

export function AdminListTable<T extends RowData>(props: AdminListTableProps<T>) {
  const { state, columns, page, onPageChange, emptyMessage } = props;
  const lastPage =
    state.status === 'success'
      ? Math.max(1, Math.ceil(state.totalCount / ADMIN_PAGE_SIZE))
      : undefined;

  // 마지막 행이 삭제되어 현재 페이지가 사라지면 유효한 페이지를 다시 요청한다.
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) onPageChange(lastPage);
  }, [lastPage, page, onPageChange]);

  if (state.status === 'error') {
    return <ErrorState onRetry={state.onRetry} retrying={state.retrying} />;
  }
  if (state.status === 'success' && state.totalCount === 0) {
    return <AdminTableEmpty message={emptyMessage} />;
  }
  if (state.status === 'loading' || (lastPage !== undefined && page > lastPage)) {
    return <AdminTableSkeleton columnCount={columns.length} />;
  }

  return <TablePage {...props} state={state} />;
}

function TablePage<T extends RowData>({
  caption,
  columns,
  state: { rows, totalCount },
  getRowId,
  page,
  onPageChange,
  formatTotal,
}: AdminListTableProps<T> & { state: Extract<AdminListState<T>, { status: 'success' }> }) {
  const definitions = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map(({ id, header, cell, width, align }) => ({
        id,
        header,
        cell: ({ row }) => cell(row.original),
        meta: { width, textAlign: align },
      })),
    [columns],
  );

  // 서버가 보낸 한 페이지를 그대로 사용한다. 별도 클라이언트 페이징 모델은 등록하지 않는다.
  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    getRowId,
    manualPagination: true,
    rowCount: totalCount,
    state: { pagination: { pageIndex: page - 1, pageSize: ADMIN_PAGE_SIZE } },
  });

  return (
    <AdminTable
      caption={caption}
      head={table.getHeaderGroups().map((group) => (
        <tr key={group.id}>
          {group.headers.map((header) => (
            <th key={header.id} scope="col" style={header.column.columnDef.meta}>
              <FlexRender header={header} />
            </th>
          ))}
        </tr>
      ))}
      footer={
        <>
          <span>
            {formatTotal ? formatTotal(totalCount) : `전체 ${totalCount.toLocaleString('ko-KR')}건`}
          </span>
          <Pagination totalCount={totalCount} page={page} onPageChange={onPageChange} />
        </>
      }
    >
      {table.getRowModel().rows.map((row) => (
        <tr key={row.id}>
          {row.getAllCells().map((cell) => (
            <td key={cell.id} style={cell.column.columnDef.meta}>
              <FlexRender cell={cell} />
            </td>
          ))}
        </tr>
      ))}
    </AdminTable>
  );
}

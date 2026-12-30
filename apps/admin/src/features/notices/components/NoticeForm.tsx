// 담당 E · A4-1. 조합 이벤트와 커서 복원은 공통 useCharLimit에 맡긴다.
import { useRef } from 'react';
import { useController, useForm } from 'react-hook-form';
import type { PostNoticeDto } from '@gilnyang/api/admin';
import { PatchNoticesIdBody, PostNoticesBody } from '@gilnyang/api/admin/zod';
import { TEXT_LENGTH } from '@gilnyang/shared';
import { Button, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import { isValidNotice } from '../utils/notice-schema';
import { noticeErrorMessage } from '../utils/notice-error';
import { NoticePreview } from './NoticePreview';
import * as pageStyles from './NoticesPage.css';
import * as styles from './NoticeContent.css';

const schemas = {
  create: PostNoticesBody.refine(isValidNotice),
  edit: PatchNoticesIdBody.refine(isValidNotice),
};

interface NoticeFormProps {
  mode: 'create' | 'edit';
  initialValues: PostNoticeDto;
  createdAt?: string;
  pending: boolean;
  onSubmit: (values: PostNoticeDto) => Promise<void>;
  onCancel: () => void;
}

function Counter({ id, count, max }: { id: string; count: number; max: number }) {
  return (
    <span id={id} className={styles.counter}>
      {count.toLocaleString('ko-KR')}/{max.toLocaleString('ko-KR')}
    </span>
  );
}

export function NoticeForm({
  mode,
  initialValues,
  createdAt,
  pending,
  onSubmit,
  onCancel,
}: NoticeFormProps) {
  const editing = mode === 'edit';
  const composingRef = useRef(false);
  const submittingRef = useRef(false);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<PostNoticeDto>({
    defaultValues: { title: initialValues.title, content: initialValues.content },
  });

  const { field: title } = useController({ name: 'title', control });
  const { field: content } = useController({ name: 'content', control });
  const titleLimit = useCharLimit<HTMLInputElement>({ ...title, max: TEXT_LENGTH.noticeTitle.max });
  const contentLimit = useCharLimit<HTMLTextAreaElement>({
    ...content,
    max: TEXT_LENGTH.noticeBody.max,
  });
  const schema = schemas[mode];
  const valid = schema.safeParse({ title: title.value, content: content.value }).success;
  const busy = pending || isSubmitting;

  const submit = handleSubmit(async (values) => {
    if (composingRef.current || submittingRef.current || pending) return;
    const result = schema.safeParse(values);
    if (!result.success) return;

    submittingRef.current = true;
    try {
      await onSubmit(result.data);
    } catch (error) {
      enqueueSnackbar(noticeErrorMessage(error, 'save'));
    } finally {
      submittingRef.current = false;
    }
  });

  return (
    <>
      <header className={pageStyles.header}>
        <h1 className={pageStyles.title}>{editing ? '공지 수정' : '새 공지 작성'}</h1>
        <p className={pageStyles.subtitle}>{editing ? '공지 › 수정' : '공지 › 작성'}</p>
      </header>
      <div className={styles.columns}>
        <form
          className={styles.stack}
          noValidate
          aria-busy={busy}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          onBlur={() => {
            composingRef.current = false;
          }}
          onSubmit={(event) => {
            event.preventDefault();
            if (!composingRef.current && !submittingRef.current && !busy) void submit(event);
          }}
        >
          <div className={styles.field}>
            <label htmlFor="notice-title">제목</label>
            <input
              id="notice-title"
              className={styles.titleInput}
              name={title.name}
              required
              readOnly={busy}
              aria-describedby="notice-title-count"
              {...titleLimit.inputProps}
            />
            <Counter id="notice-title-count" count={titleLimit.count} max={titleLimit.max} />
          </div>
          <div className={styles.field}>
            <label htmlFor="notice-content">본문</label>
            <textarea
              id="notice-content"
              className={styles.bodyInput}
              name={content.name}
              required
              readOnly={busy}
              aria-describedby="notice-content-count"
              {...contentLimit.inputProps}
            />
            <Counter id="notice-content-count" count={contentLimit.count} max={contentLimit.max} />
          </div>
          <p className={editing ? styles.note : styles.warning}>
            {editing
              ? '수정하면 사용자 앱의 공지 내용만 바뀌고 알림은 다시 보내지 않아요.'
              : '게시하면 모든 사용자의 알림함 › 공지 탭에 올라가고, 알림을 켠 사용자에게 웹 알림이 가요. 이미 간 알림은 회수할 수 없어요.'}
          </p>
          <div className={styles.actions}>
            <Button
              appearance="admin"
              size="md"
              variant="secondary"
              className={styles.action}
              disabled={busy}
              onClick={onCancel}
            >
              취소
            </Button>
            <Button
              appearance="admin"
              size="md"
              className={styles.submit}
              type="submit"
              loading={busy}
              disabled={!valid}
            >
              {editing ? '수정하기' : '게시하기'}
            </Button>
          </div>
        </form>
        <NoticePreview title={title.value} content={content.value} createdAt={createdAt} />
      </div>
    </>
  );
}

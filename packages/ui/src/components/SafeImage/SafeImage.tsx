// 담당 E · 정책 00 §4.3, 05 §3.2. 이미지가 없거나 실패한 자리에는 고양이만 표시한다.
'use client';

import { useCallback, useState, type ReactNode } from 'react';
import clsx from 'clsx';

import { getImageState, readImageStatus, type ImageStatus } from './image-state';
import * as styles from './SafeImage.css';

export interface SafeImageRenderProps {
  src: string;
  alt: string;
  className: string;
  onLoad: () => void;
  onError: () => void;
}

export interface SafeImageProps {
  src: string | null | undefined;
  /** 꾸밈용 이미지는 빈 문자열을 넘긴다. */
  alt: string;
  /** 이미지와 대체 화면이 공유하는 바깥 영역의 크기와 모양. */
  className?: string;
  /** 클라이언트에서 next/image 등을 쓸 때 전달받은 속성을 모두 이미지에 연결한다. */
  renderImage?: (props: SafeImageRenderProps) => ReactNode;
}

function ImageContent({ src, alt, className, renderImage }: SafeImageProps) {
  const [status, setStatus] = useState<ImageStatus>('loading');
  const { source, showBackground } = getImageState(src, status);
  const checkImage = useCallback((image: HTMLImageElement | null) => {
    // 캐시나 서버 렌더링으로 이벤트 연결 전에 끝난 요청도 반영한다.
    if (image) setStatus(readImageStatus(image));
  }, []);

  function renderContent() {
    if (source) {
      const props: SafeImageRenderProps = {
        src: source,
        alt,
        className: styles.image,
        onLoad: () => setStatus('loaded'),
        onError: () => setStatus('failed'),
      };
      return renderImage ? renderImage(props) : <img {...props} ref={checkImage} />;
    }

    return (
      <span
        className={styles.fallback}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      >
        <span aria-hidden="true" className={styles.emoji}>
          🐱
        </span>
      </span>
    );
  }

  return (
    <span className={clsx(styles.root, showBackground && styles.placeholder, className)}>
      {renderContent()}
    </span>
  );
}

/**
 * 바깥 span은 position: relative로 next/image의 fill 기준이 된다.
 * 부모에 너비와 높이를 정하거나 className으로 크기 또는 너비와 비율을 지정한다.
 */
export function SafeImage(props: SafeImageProps) {
  // 주소마다 상태를 분리해 이전 요청의 늦은 오류를 막고 A → B → A도 다시 불러온다.
  return <ImageContent key={props.src ?? ''} {...props} />;
}

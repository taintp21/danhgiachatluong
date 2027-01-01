import React, { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { Modal } from './Modal';

export function useUnsavedChangesPrompt(isDirty: boolean) {
  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;
  const blocker = useBlocker(() => dirtyRef.current);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  return {
    isBlocked: blocker.state === 'blocked',
    markClean: () => {
      dirtyRef.current = false;
    },
    stay: () => {
      if (blocker.state === 'blocked') blocker.reset();
    },
    leave: () => {
      if (blocker.state === 'blocked') blocker.proceed();
    },
  };
}

export function UnsavedChangesPrompt({
  open,
  onStay,
  onLeave,
}: {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onStay}
      title="Rời khỏi trang?"
      subtitle="Bạn đã thay đổi thông tin nhưng chưa lưu."
      footer={
        <>
          <button
            type="button"
            onClick={onStay}
            className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
          >
            Ở lại
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="px-4 py-2 rounded-lg bg-error text-white font-label text-[13px] font-semibold hover:opacity-90 transition-opacity"
          >
            Rời khỏi
          </button>
        </>
      }
    >
      <p className="font-body text-[13.5px] leading-6 text-on-surface-variant">
        Nếu rời khỏi trang lúc này, toàn bộ thay đổi trong biểu mẫu sẽ bị mất. Bạn có chắc chắn muốn
        tiếp tục?
      </p>
    </Modal>
  );
}

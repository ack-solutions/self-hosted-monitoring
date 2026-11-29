import { ApiError, useDeleteMonitor, useSetMonitorPaused } from '@shm/data-access';
import type { Monitor } from '@shm/shared';
import { ConfirmDialog } from '@shm/ui';
import { useState } from 'react';
import { useNotify } from '../../app/use-notify.js';

export function useMonitorActions(options: { onDeleted?: () => void } = {}) {
  const notify = useNotify();
  const setPaused = useSetMonitorPaused();
  const remove = useDeleteMonitor();
  const [toDelete, setToDelete] = useState<Monitor | null>(null);

  const togglePaused = (monitor: Monitor) => {
    const paused = monitor.enabled;
    setPaused.mutate(
      { id: monitor.id, paused },
      {
        onSuccess: () =>
          notify(
            paused
              ? `Paused "${monitor.name}".`
              : `Resumed "${monitor.name}". The first check will run shortly.`,
          ),
        onError: (error) =>
          notify(
            error instanceof ApiError
              ? error.message
              : 'Could not update the monitor. Please try again.',
            'error',
          ),
      },
    );
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    const name = toDelete.name;
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(null);
        notify(`Deleted "${name}".`);
        options.onDeleted?.();
      },
      onError: (error) =>
        notify(
          error instanceof ApiError
            ? error.message
            : 'Could not delete the monitor. Please try again.',
          'error',
        ),
    });
  };

  const dialog = (
    <ConfirmDialog
      open={toDelete !== null}
      title="Delete monitor?"
      description={
        <>
          <strong>{toDelete?.name}</strong> and all of its check history and incidents will be
          deleted permanently. This cannot be undone.
        </>
      }
      confirmLabel="Delete monitor"
      destructive
      loading={remove.isPending}
      onConfirm={confirmDelete}
      onClose={() => setToDelete(null)}
    />
  );

  return {
    togglePaused,
    requestDelete: setToDelete,
    pendingPauseId: setPaused.isPending ? setPaused.variables?.id : undefined,
    dialog,
  };
}

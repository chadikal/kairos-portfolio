'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const readClientSnapshot = () => false;
const readDocumentSnapshot = () => true;

/** Keep trusted parser scripts in the initial HTML and its hydration snapshot. */
export function DocumentScript({
  id,
  source,
  type,
}: {
  id: string;
  source: string;
  type?: 'module';
}) {
  const inDocument = useSyncExternalStore(
    subscribe,
    readClientSnapshot,
    readDocumentSnapshot,
  );
  if (!inDocument) return null;

  return (
    <script id={id} type={type}>
      {source}
    </script>
  );
}

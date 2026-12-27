'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { openLink } from '../lib/open-link';

export type Download = { kind: 'template' } | { kind: 'export' | 'import' | 'errors'; id: string };

/** Each download asks for a fresh link; it ends after 5 minutes. */
async function linkOf(download: Exclude<Download, { kind: 'template' }>) {
  const { id } = download;
  switch (download.kind) {
    case 'export':
      return unwrap(
        browserApi().GET('/catalog/exports/{export}/file', { params: { path: { export: id } } })
      );
    case 'import':
      return unwrap(
        browserApi().GET('/catalog/imports/{import}/file', { params: { path: { import: id } } })
      );
    case 'errors':
      return unwrap(
        browserApi().GET('/catalog/imports/{import}/error-file', {
          params: { path: { import: id } }
        })
      );
  }
}

async function run(download: Download) {
  if (download.kind !== 'template') {
    const { data } = await linkOf(download);
    return openLink(data.url, data.file_name);
  }
  // Made fresh by the backend, with a column for each of our own attributes.
  const csv = await unwrap(browserApi().GET('/catalog/imports/template', { parseAs: 'blob' }));
  const url = URL.createObjectURL(csv as Blob);
  openLink(url, 'products-template.csv');
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Downloads a file. What goes wrong is told in a toast. */
export const useDownload = () => useMutation({ mutationFn: run });

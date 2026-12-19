import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from './httpClient';

export type FileCategory = 'avatar' | 'attachment' | 'signature';

export interface ApiFileMetadata {
  id: string;
  category: FileCategory | string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  createdBy: string;
}

export interface ApiFileDownloadLink {
  url: string;
  expiresAt: string;
}

export const filesKeys = {
  all: ['files'] as const,
  detail: (id: string) => [...filesKeys.all, 'detail', id] as const,
  downloadLink: (id: string) => [...filesKeys.all, 'download-link', id] as const,
};

const isMocks =
  import.meta.env.VITE_ENABLE_MOCKS === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS !== 'false');
const canFetchFiles = !isMocks && import.meta.env.MODE !== 'test';

export async function uploadFile(file: File, category: FileCategory): Promise<ApiFileMetadata> {
  const formData = new FormData();
  formData.append('category', category);
  formData.append('file', file);
  return httpClient.post<ApiFileMetadata>('/files', formData);
}

export function fileMetadataQueryOptions(fileId: string | null | undefined) {
  return queryOptions({
    queryKey: filesKeys.detail(fileId ?? ''),
    queryFn: async ({ signal }): Promise<ApiFileMetadata> => {
      return httpClient.get<ApiFileMetadata>(`/files/${fileId}`, { signal });
    },
    enabled: Boolean(fileId) && canFetchFiles,
  });
}

export function fileDownloadLinkQueryOptions(fileId: string | null | undefined) {
  return queryOptions({
    queryKey: filesKeys.downloadLink(fileId ?? ''),
    queryFn: async ({ signal }): Promise<ApiFileDownloadLink> => {
      return httpClient.get<ApiFileDownloadLink>(`/files/${fileId}/download-link`, { signal });
    },
    enabled: Boolean(fileId) && canFetchFiles,
    // Presigned URLs expire (default 600s); refresh every 4 minutes when mounted.
    staleTime: 4 * 60_000,
  });
}

export function useFileMetadataQuery(fileId: string | null | undefined) {
  return useQuery(fileMetadataQueryOptions(fileId));
}

export function useFileDownloadLinkQuery(fileId: string | null | undefined) {
  return useQuery(fileDownloadLinkQueryOptions(fileId));
}

export function useDeleteFileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fileId: string): Promise<void> => {
      await httpClient.delete<void>(`/files/${fileId}`);
    },
    onSuccess: async (_, fileId) => {
      queryClient.removeQueries({ queryKey: filesKeys.detail(fileId) });
      queryClient.removeQueries({ queryKey: filesKeys.downloadLink(fileId) });
    },
  });
}

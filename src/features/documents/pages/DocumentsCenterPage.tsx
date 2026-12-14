import {
  DownloadOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FolderOpenOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Spin } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  needRequestsListQueryOptions,
  toFaDigits,
  type NeedRequestAttachment,
} from '@/features/need-requests';

type DocFilter = 'all' | 'pdf' | 'xls' | 'doc';

interface DocumentRow extends NeedRequestAttachment {
  dossierId: string;
  dossierTrackingCode: string;
  dossierTitle: string;
  extGroup: Exclude<DocFilter, 'all'> | 'other';
  extLabel: string;
}

function resolveExtGroup(fileName: string): {
  group: DocumentRow['extGroup'];
  label: string;
  fxClass: string;
} {
  const ext = (fileName.split('.').pop() ?? '').toLowerCase();
  if (ext === 'pdf') return { group: 'pdf', label: 'PDF', fxClass: 'sokan-fx--pdf' };
  if (ext === 'xls' || ext === 'xlsx') {
    return { group: 'xls', label: ext.toUpperCase(), fxClass: 'sokan-fx--xls' };
  }
  if (ext === 'doc' || ext === 'docx') {
    return { group: 'doc', label: ext.toUpperCase(), fxClass: 'sokan-fx--doc' };
  }
  return {
    group: 'other',
    label: (ext || 'FILE').toUpperCase().slice(0, 4),
    fxClass: 'sokan-fx--img',
  };
}

export function DocumentsCenterPage() {
  const { t, i18n } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<DocFilter>('all');
  const listQuery = useQuery(needRequestsListQueryOptions);
  const isFa = i18n.language === 'fa';

  const allRows: DocumentRow[] = useMemo(() => {
    return (listQuery.data ?? []).flatMap((d) =>
      d.attachments.map((att) => {
        const info = resolveExtGroup(att.fileName);
        return {
          ...att,
          dossierId: d.id,
          dossierTrackingCode: d.trackingCode,
          dossierTitle: d.title,
          extGroup: info.group,
          extLabel: info.label,
        };
      }),
    );
  }, [listQuery.data]);

  const counts = useMemo(
    () => ({
      all: allRows.length,
      pdf: allRows.filter((r) => r.extGroup === 'pdf').length,
      xls: allRows.filter((r) => r.extGroup === 'xls').length,
      doc: allRows.filter((r) => r.extGroup === 'doc').length,
    }),
    [allRows],
  );

  const filteredRows = useMemo(
    () => (filter === 'all' ? allRows : allRows.filter((r) => r.extGroup === filter)),
    [allRows, filter],
  );

  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));
  const docTypeLabel = (code: string) =>
    DOCUMENT_TYPE_OPTIONS.find((o) => o.value === code)?.label ?? code;

  const handleDownload = (row: DocumentRow) => {
    const blob = new Blob(
      [`سامانه سُکان\nپرونده: ${row.dossierTrackingCode}\nفایل: ${row.fileName}`],
      {
        type: 'application/octet-stream',
      },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = row.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    message.info(`دریافت فایل «${row.fileName}» آغاز شد.`);
  };

  const filterTiles: {
    key: DocFilter;
    label: string;
    icon: React.ReactNode;
    count: number;
    hero?: boolean;
  }[] = [
    {
      key: 'all',
      label: t('docs.filterAll'),
      icon: <FolderOpenOutlined aria-hidden />,
      count: counts.all,
      hero: true,
    },
    {
      key: 'pdf',
      label: t('docs.filterPdf'),
      icon: <FilePdfOutlined aria-hidden />,
      count: counts.pdf,
    },
    {
      key: 'xls',
      label: t('docs.filterXls'),
      icon: <FileExcelOutlined aria-hidden />,
      count: counts.xls,
    },
    {
      key: 'doc',
      label: t('docs.filterDoc'),
      icon: <FileWordOutlined aria-hidden />,
      count: counts.doc,
    },
  ];

  return (
    <div className="space-y-5">
      <header className="sokan-band-head flex min-h-[96px] flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <div className="sokan-band-crumbs mb-1 flex items-center gap-1.5 text-[12.5px]">
            <HomeOutlined className="text-[13px]" aria-hidden />
            <span>{t('app.name')}</span>
            <span>/</span>
            <span>{t('nav.documentsShort')}</span>
          </div>
          <h1 className="m-0 text-[28px] leading-[1.35] font-bold sm:text-[34px]">
            {t('needRequests.docsCenterTitle')}
          </h1>
          <p className="m-0 mt-0.5 text-[14px]">{t('needRequests.docsCenterSubtitle')}</p>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {filterTiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            aria-pressed={filter === tile.key}
            onClick={() => setFilter(tile.key)}
            className={`sokan-tile ${tile.hero ? 'sokan-tile--hero' : ''}`}
          >
            <div
              className={`flex items-center gap-2 text-[13px] ${
                tile.hero ? 'sokan-tile-lbl' : 'text-text-muted'
              }`}
            >
              {tile.icon}
              <span>{tile.label}</span>
            </div>
            <div className="mt-2 text-[32px] leading-[1.1] font-bold tabular-nums sm:text-[42px]">
              {fmtNum(tile.count)}
            </div>
          </button>
        ))}
      </section>

      <section className="sokan-card overflow-hidden">
        {listQuery.isPending ? (
          <div className="flex justify-center py-14">
            <Spin />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="sokan-table">
              <thead>
                <tr>
                  <th>{t('docs.colName')}</th>
                  <th>{t('docs.colDossier')}</th>
                  <th>{t('docs.colType')}</th>
                  <th>{t('docs.colSize')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredRows.length > 0 ? (
                  filteredRows.map((row) => {
                    const info = resolveExtGroup(row.fileName);
                    return (
                      <tr key={`${row.dossierTrackingCode}-${row.fileId}`}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className={`sokan-fx h-[38px] w-[32px] ${info.fxClass}`}>
                              {row.extLabel}
                            </span>
                            <b className="font-medium text-text-primary">{row.fileName}</b>
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => void navigate(`/need-requests/${row.dossierId}`)}
                            className="cursor-pointer border-0 bg-transparent p-0 text-start hover:opacity-80"
                          >
                            <span className="sokan-code text-accent">
                              {row.dossierTrackingCode}
                            </span>
                            <span className="block max-w-[280px] truncate text-[12px] text-text-muted">
                              {row.dossierTitle}
                            </span>
                          </button>
                        </td>
                        <td>
                          <span className="sokan-pill sokan-pill--accent">
                            {docTypeLabel(row.documentType)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-text-secondary">
                          {formatFileSize(row.fileSizeBytes)} · v{fmtNum(row.version)}
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            onClick={() => handleDownload(row)}
                            aria-label={`${t('needRequests.downloadFile')} ${row.fileName}`}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-border-base bg-bg-surface text-text-secondary transition-colors hover:bg-chip hover:text-text-primary"
                          >
                            <DownloadOutlined aria-hidden />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-text-muted">
                      {t('docs.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

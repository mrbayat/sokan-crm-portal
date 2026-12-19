import { AppstoreOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MasterDataPanel } from '../components/MasterDataPanel';
import { MASTER_DATA_RESOURCES, type MasterDataKey } from '../config/masterDataCatalog';

export function MasterDataPage() {
  const { t } = useTranslation('common');
  const [selectedKey, setSelectedKey] = useState<MasterDataKey>(MASTER_DATA_RESOURCES[0]!.key);

  const activeResource =
    MASTER_DATA_RESOURCES.find((item) => item.key === selectedKey) ?? MASTER_DATA_RESOURCES[0]!;

  return (
    <div className="sokan-card">
      <div className="sokan-card-header">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex text-[18px] text-accent" aria-hidden>
            <AppstoreOutlined />
          </span>
          <div>
            <h1 className="m-0 text-[17px] font-semibold text-text-primary">
              {t('masterData.title')}
            </h1>
            <p className="m-0 mt-0.5 text-[12.5px] text-text-secondary">
              {t('masterData.subtitle')}
            </p>
          </div>
        </div>
      </div>

      <div className="sokan-card-body">
        <div className="flex flex-col gap-6 lg:flex-row">
          <aside
            aria-label={t('masterData.sidebarTitle')}
            className="w-full shrink-0 lg:w-64 lg:border-e lg:border-border-base lg:pe-5"
          >
            <div className="mb-2 px-2 text-[11.5px] font-semibold text-text-muted">
              {t('masterData.sidebarTitle')}
            </div>
            <nav className="flex flex-col gap-1">
              {MASTER_DATA_RESOURCES.map((resource) => {
                const isActive = resource.key === activeResource.key;
                return (
                  <button
                    key={resource.key}
                    type="button"
                    onClick={() => setSelectedKey(resource.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full cursor-pointer rounded-[10px] border-0 px-3 py-2.5 text-start text-[13.5px] transition-colors ${
                      isActive
                        ? 'bg-accent/10 font-semibold text-accent'
                        : 'bg-transparent font-medium text-text-secondary hover:bg-bg-surface hover:text-text-primary'
                    }`}
                  >
                    {t(resource.labelKey)}
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="min-w-0 flex-1">
            <MasterDataPanel key={activeResource.key} resource={activeResource} />
          </main>
        </div>
      </div>
    </div>
  );
}

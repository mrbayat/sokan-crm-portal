import { SearchOutlined } from '@ant-design/icons';
import { Modal } from 'antd';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface CommandPaletteItem {
  id: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  keywords?: string | undefined;
  shortcut?: string | undefined;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  items: CommandPaletteItem[];
  onClose: () => void;
}

export function CommandPalette({ open, items, onClose }: CommandPaletteProps) {
  const { t } = useTranslation('common');
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false),
    );
  }, [items, query]);

  const safeIndex = filteredItems.length > 0 ? Math.min(activeIndex, filteredItems.length - 1) : 0;

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const handleAfterClose = () => {
    setQuery('');
    setActiveIndex(0);
  };

  const handleRunItem = (item: CommandPaletteItem) => {
    onClose();
    item.onSelect();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      const target = filteredItems[safeIndex];
      if (target) {
        event.preventDefault();
        handleRunItem(target);
      }
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      afterClose={handleAfterClose}
      footer={null}
      closable={false}
      width={640}
      destroyOnHidden
      styles={{
        body: { padding: 0 },
        container: {
          padding: 0,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid var(--app-border-base)',
          background: 'var(--app-bg-surface)',
        },
      }}
      aria-label={t('nav.quickSearch')}
    >
      <div className="relative border-b border-border-subtle">
        <SearchOutlined
          className="pointer-events-none absolute top-1/2 start-5 -translate-y-1/2 text-[17px] text-text-faint"
          aria-hidden
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t('nav.commandPalettePlaceholder')}
          aria-label={t('nav.quickSearch')}
          aria-controls="sokan-command-palette-list"
          className="h-[60px] w-full border-0 bg-transparent ps-12 pe-5 text-[15px] text-text-primary outline-none placeholder:text-text-faint"
        />
      </div>

      <div
        id="sokan-command-palette-list"
        role="listbox"
        className="max-h-[420px] overflow-y-auto p-2"
      >
        {filteredItems.length > 0 ? (
          filteredItems.map((item, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => handleRunItem(item)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] border-0 px-3 py-2.5 text-start transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-text-primary'
                    : 'bg-transparent text-text-primary hover:bg-chip'
                }`}
              >
                <span className="sokan-icon-tile" aria-hidden>
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{item.title}</span>
                  <span className="block truncate text-[12px] text-text-muted">
                    {item.subtitle}
                  </span>
                </span>
                {item.shortcut ? <span className="sokan-kbd">{item.shortcut}</span> : null}
              </button>
            );
          })
        ) : (
          <div className="py-10 text-center text-[13.5px] text-text-muted">
            {t('nav.commandPaletteEmpty')}
          </div>
        )}
      </div>

      <div className="flex items-center gap-5 border-t border-border-subtle bg-bg-subtle px-4 py-2.5 text-[12px] text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="sokan-kbd">↑↓</span>
          <span>{t('nav.keyboardMove')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="sokan-kbd">Enter</span>
          <span>{t('nav.keyboardRun')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="sokan-kbd">Esc</span>
          <span>{t('nav.keyboardClose')}</span>
        </span>
      </div>
    </Modal>
  );
}

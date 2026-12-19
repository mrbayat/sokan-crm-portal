import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Form, Input, Modal, Popconfirm, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import {
  useCreateMasterDataMutation,
  useDeleteMasterDataMutation,
  useMasterDataListQuery,
  useUpdateMasterDataMutation,
  type MasterDataItem,
} from '../api/masterDataApi';
import type { MasterDataResourceConfig } from '../config/masterDataCatalog';
import { buildMasterDataSchema, type MasterDataFormValues } from '../schemas/masterDataSchemas';

export interface MasterDataPanelProps {
  resource: MasterDataResourceConfig;
}

export function MasterDataPanel({ resource }: MasterDataPanelProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<MasterDataFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterDataItem | null>(null);

  const schema = useMemo(() => buildMasterDataSchema(resource), [resource]);
  const translate = (key: string) => t(key);

  const listQuery = useMasterDataListQuery(resource.key, resource.endpoint);
  const createMutation = useCreateMasterDataMutation(resource.key, resource.endpoint);
  const updateMutation = useUpdateMasterDataMutation(resource.key, resource.endpoint);
  const deleteMutation = useDeleteMasterDataMutation(resource.key, resource.endpoint);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    form.resetFields();
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ status: 'active' });
    setModalOpen(true);
  };

  const handleOpenEdit = (item: MasterDataItem) => {
    setEditingItem(item);
    form.setFieldsValue({
      name: item.name,
      abbreviation: item.abbreviation,
      purchaseType: item.purchaseType,
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleDelete = async (item: MasterDataItem) => {
    try {
      await deleteMutation.mutateAsync(item.id);
      if (editingItem?.id === item.id) {
        handleCloseModal();
      }
      message.success(t('masterData.messages.deleted', { name: item.name }));
    } catch (error) {
      if (isHttpError(error)) {
        message.error(error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    }
  };

  const handleSubmit = async (values: MasterDataFormValues) => {
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof MasterDataFormValues,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    const payload: MasterDataFormValues = {
      name: parsed.data.name,
      status: parsed.data.status,
    };
    if (resource.hasAbbreviation && parsed.data.abbreviation) {
      payload.abbreviation = parsed.data.abbreviation;
    }
    if (resource.hasPurchaseType && parsed.data.purchaseType) {
      payload.purchaseType = parsed.data.purchaseType;
    }

    try {
      if (editingItem) {
        const updated = await updateMutation.mutateAsync({
          id: editingItem.id,
          input: payload,
        });
        message.success(t('masterData.messages.updated', { name: updated.name }));
      } else {
        const created = await createMutation.mutateAsync(payload);
        message.success(t('masterData.messages.created', { name: created.name }));
      }
      handleCloseModal();
    } catch (error) {
      if (isHttpError(error)) {
        const formAlert = applyProblemDetailsToAntdForm(form, error.problem);
        message.error(formAlert ?? error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    }
  };

  const columns: ColumnsType<MasterDataItem> = [
    {
      title: t('masterData.fields.name'),
      dataIndex: 'name',
      key: 'name',
    },
    ...(resource.hasAbbreviation
      ? [
          {
            title: t('masterData.fields.abbreviation'),
            dataIndex: 'abbreviation',
            key: 'abbreviation',
            render: (value: string | undefined) => (
              <span className="font-mono text-[12px] font-semibold" dir="ltr">
                {value ?? '—'}
              </span>
            ),
          },
        ]
      : []),
    ...(resource.hasPurchaseType
      ? [
          {
            title: t('masterData.fields.purchaseType'),
            dataIndex: 'purchaseType',
            key: 'purchaseType',
            render: (value: 'domestic' | 'foreign' | undefined) =>
              value === 'domestic'
                ? t('masterData.fields.domestic')
                : value === 'foreign'
                  ? t('masterData.fields.foreign')
                  : '—',
          },
        ]
      : []),
    {
      title: t('masterData.fields.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: 'active' | 'inactive') => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? t('masterData.fields.active') : t('masterData.fields.inactive')}
        </Tag>
      ),
    },
    {
      title: t('masterData.table.actions'),
      key: 'actions',
      width: 140,
      render: (_, record) => (
        <div className="flex items-center gap-1">
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            aria-label={t('masterData.actions.edit')}
            onClick={() => handleOpenEdit(record)}
          />
          <Popconfirm
            title={t('masterData.actions.deleteConfirmTitle')}
            okText={t('masterData.actions.deleteConfirmOk')}
            cancelText={t('masterData.actions.deleteConfirmCancel')}
            onConfirm={() => void handleDelete(record)}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label={t('masterData.actions.delete')}
              loading={deleteMutation.isPending}
            />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-[16px] font-semibold text-text-primary">
            {t(resource.labelKey)}
          </h2>
          <p className="m-0 mt-1 text-[12.5px] text-text-secondary">{t(resource.descriptionKey)}</p>
        </div>

        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreate}>
          {t('masterData.actions.create')}
        </Button>
      </div>

      <Table<MasterDataItem>
        rowKey="id"
        columns={columns}
        dataSource={listQuery.data ?? []}
        loading={listQuery.isLoading}
        pagination={false}
        locale={{ emptyText: t('masterData.table.empty') }}
        size="middle"
      />

      <Modal
        open={modalOpen}
        onCancel={handleCloseModal}
        onOk={() => form.submit()}
        confirmLoading={isSubmitting}
        destroyOnHidden
        title={`${editingItem ? t('masterData.actions.edit') : t('masterData.actions.create')} — ${t(resource.labelKey)}`}
        okText={editingItem ? t('masterData.actions.saveEdit') : t('masterData.actions.create')}
        cancelText={t('masterData.actions.deleteConfirmCancel')}
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ status: 'active' }}
          onFinish={(values) => void handleSubmit(values)}
          className="pt-2"
        >
          <Form.Item
            name="name"
            label={t('masterData.fields.name')}
            rules={[zodFieldRule(schema, 'name', translate)]}
          >
            <Input placeholder={t('masterData.fields.namePlaceholder')} />
          </Form.Item>

          {resource.hasAbbreviation ? (
            <Form.Item
              name="abbreviation"
              label={t('masterData.fields.abbreviation')}
              rules={[zodFieldRule(schema, 'abbreviation', translate)]}
            >
              <Input dir="ltr" placeholder={t('masterData.fields.abbreviationPlaceholder')} />
            </Form.Item>
          ) : null}

          {resource.hasPurchaseType ? (
            <Form.Item
              name="purchaseType"
              label={t('masterData.fields.purchaseType')}
              rules={[{ required: true, message: t('validation.required') }]}
            >
              <Select
                placeholder={t('masterData.fields.purchaseTypePlaceholder')}
                options={[
                  { value: 'domestic', label: t('masterData.fields.domestic') },
                  { value: 'foreign', label: t('masterData.fields.foreign') },
                ]}
              />
            </Form.Item>
          ) : null}

          <Form.Item
            name="status"
            label={t('masterData.fields.status')}
            rules={[zodFieldRule(schema, 'status', translate)]}
          >
            <Select
              options={[
                { value: 'active', label: t('masterData.fields.active') },
                { value: 'inactive', label: t('masterData.fields.inactive') },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

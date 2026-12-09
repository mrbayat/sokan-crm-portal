import { Table, type TableProps } from 'antd';

export type DataTableProps<RecordType extends object = Record<string, unknown>> =
  TableProps<RecordType>;

export function DataTable<RecordType extends object = Record<string, unknown>>({
  scroll = { x: 'max-content' },
  pagination = { showSizeChanger: true },
  ...props
}: DataTableProps<RecordType>) {
  return <Table<RecordType> scroll={scroll} pagination={pagination} {...props} />;
}

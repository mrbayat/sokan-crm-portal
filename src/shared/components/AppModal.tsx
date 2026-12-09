import { Modal, type ModalProps } from 'antd';

export type AppModalProps = ModalProps;

export function AppModal({ centered = true, destroyOnHidden = true, ...props }: AppModalProps) {
  return <Modal centered={centered} destroyOnHidden={destroyOnHidden} {...props} />;
}

import ErrorScreen from '@/components/ui/ErrorScreen';

export default function NotFound() {
  return <ErrorScreen title="Không tìm thấy trang" text="Đường dẫn này không tồn tại hoặc đã được đổi. Kiểm tra lại địa chỉ, hoặc quay về Trang chủ." />;
}

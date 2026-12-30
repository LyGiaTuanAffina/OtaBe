import { User } from '../../../../entities/User';

export class DetailUser extends User {
  // null khi không tìm thấy native version hoặc bundle tương ứng
  nativeVersion!: string | null;
  // Lấy theo bundle hiện tại vì bảng User không lưu nền tảng
  platform!: string | null;
  currentBundleVersion!: string | null;
  targetBundleVersion!: string | null;
}

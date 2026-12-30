import { Bundle } from '../../../../entities/Bundle';
import { BundleLink } from '../../../../entities/BundleLink';

export class DetailBundle extends Bundle {
  bundleLinks!: BundleLink[];
  // Đang là target chung của native version và platform
  isTarget!: boolean;
  // Bundle sẽ chuyển về khi bundle này lỗi, null nếu chưa cấu hình
  rollbackBundle!: { id: string; version: string } | null;
}

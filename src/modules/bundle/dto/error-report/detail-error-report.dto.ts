import { BundleErrorReport } from '../../../../entities/BundleErrorReport';

export class DetailErrorReport extends BundleErrorReport {
  // null khi không tìm thấy bundle hoặc native version tương ứng
  bundleVersion!: string | null;
  platform!: string | null;
  nativeVersionId!: string | null;
  nativeVersion!: string | null;
}

import { Bundle } from '../../../../entities/Bundle';
import { NativeVersion } from '../../../../entities/NativeVersion';
import { TargetBundle } from '../../../../entities/TargetBundle';

export class DetailNativeVersion extends NativeVersion {
  public targetBundles!: TargetBundle[];
  public bundles!: Bundle[];
}

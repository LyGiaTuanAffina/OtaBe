import { Bundle } from '../../../../entities/Bundle';
import { BundleLink } from '../../../../entities/BundleLink';

export class DetailBundle extends Bundle {
  bundleLinks!: BundleLink[];
}

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { unavailableCatalog } from '../../edge/catalog-response';
import { CatalogRecovery } from './states';

/** Only an unavailable document reaches here. Empty results and removed products
 * have their own screens. Local Next previews do not have a Worker context. */
export function Failure({ href = '/', message = 'No pudimos cargar esta página.' }: {
  href?: string;
  message?: string;
}) {
  try {
    unavailableCatalog(getCloudflareContext().env);
  } catch {
    // Outside the Worker the same retry block remains usable.
  }
  return <CatalogRecovery href={href} message={message} />;
}

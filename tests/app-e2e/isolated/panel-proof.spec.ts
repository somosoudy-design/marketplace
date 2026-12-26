// Reuse the read-only quality suite against loopback without a live database.
import { localPanelOnly } from './panel-local';
import '../panel/panel-quality.spec';

localPanelOnly();

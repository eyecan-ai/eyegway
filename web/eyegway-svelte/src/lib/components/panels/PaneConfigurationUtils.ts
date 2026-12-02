import { ConfigurationUtils } from '../utils/ConfigurationUtils.js';
import { type PaneConfiguration, PaneConfigurationSchema } from './PaneModel.js';
import { Parameters } from '$lib/Parameters.js';
import { asset } from '$app/paths';

export class PaneConfigurationUtils extends ConfigurationUtils<PaneConfiguration> {
	constructor() {
		super(
			'EyegwayPaneConfiguration',
			PaneConfigurationSchema,
			Parameters.layouts.split(/;|:/).map((layout) => asset(`/layouts/${layout.trim()}.json`)),
			asset(`/layouts/${Parameters.defaultLayout.trim()}.json`)
		);
	}
}

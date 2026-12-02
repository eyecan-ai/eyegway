import { ConfigurationUtils } from '../../utils/ConfigurationUtils.js';
import { type StyleConfiguration, StyleSettingsSchema } from './StyleModel.js';
import { Parameters } from '$lib/Parameters.js';
import { asset } from '$app/paths';

export class StyleConfigurationUtils extends ConfigurationUtils<StyleConfiguration> {
	constructor() {
		super(
			'EyegwayStyleSettings',
			StyleSettingsSchema,
			Parameters.themes.split(/;|:/).map((theme) => asset(`/themes/${theme.trim()}.json`)),
			asset(`/themes/${Parameters.defaultTheme.trim()}.json`)
		);
	}
}

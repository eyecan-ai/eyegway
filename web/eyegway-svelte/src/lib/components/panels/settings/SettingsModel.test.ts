import { describe, expect, it } from 'vitest';
import {
	GenericSettings,
	ImageSettings,
	MatrixSettings,
	MetadataSettings,
	PlotSettings,
	PointCloudSettings
} from './SettingsModel.js';

const settingsClasses = [
	ImageSettings,
	MatrixSettings,
	MetadataSettings,
	PlotSettings,
	PointCloudSettings
];

describe('view settings defaults', () => {
	it.each(settingsClasses.map((Cls) => [Cls.name, Cls] as const))(
		'%s has the same defaults with no argument or empty settings',
		(_name, Cls) => {
			// "Reset Defaults" builds settings with no argument, a new tile from a layout's settings
			expect(new Cls()).toEqual(new Cls({}));
			expect(new Cls()).toEqual(new Cls(new GenericSettings()));
		}
	);

	it('shows matrices with 3 fraction digits by default', () => {
		expect(new MatrixSettings().numFractionDigits).toBe(3);
		expect(new MatrixSettings({ fit: 'contain' } as never).numFractionDigits).toBe(3);
	});

	it('keeps the values it is given', () => {
		expect(new MatrixSettings({ numFractionDigits: 0, maxElements: 9 })).toEqual(
			expect.objectContaining({ numFractionDigits: 0, maxElements: 9 })
		);
	});
});

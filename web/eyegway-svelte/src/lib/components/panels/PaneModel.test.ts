import { describe, expect, it } from 'vitest';
import { EyegwayImage, EyegwayTensor } from '$lib/Eyegway.js';
import {
	DataExtractor,
	DataImage,
	DataMetadata,
	DataPlot,
	DataPointCloud,
	DataTensor,
	removePane,
	splitPane,
	type PaneConfiguration
} from './PaneModel.js';
import {
	GenericSettings,
	ImageSettings,
	MatrixSettings,
	MetadataSettings,
	PlotSettings,
	PointCloudSettings
} from './settings/SettingsModel.js';

describe('DataExtractor._', () => {
	const data = { camera: { image: 'front', meta: { exposure: 3 } }, count: 2 };

	it('follows a dot-notation path', () => {
		expect(DataExtractor._(data, 'camera.meta.exposure')).toBe(3);
		expect(DataExtractor._(data, 'count')).toBe(2);
	});

	it('returns undefined for a missing key', () => {
		expect(DataExtractor._(data, 'camera.depth')).toBeUndefined();
	});

	it('returns undefined instead of throwing when the path crosses a primitive or null', () => {
		expect(DataExtractor._(data, 'count.value')).toBeUndefined();
		expect(DataExtractor._({ empty: null }, 'empty.value')).toBeUndefined();
		expect(DataExtractor._(undefined, 'anything')).toBeUndefined();
	});
});

describe('DataExtractor.parse', () => {
	const tensor = new EyegwayTensor([0, 0, 0], 'float32', [1, 3]);

	it('recognises images and tensors', () => {
		const image = new EyegwayImage('data:image/png;base64,AAAA', 'png', [1, 1, 3]);

		expect(DataExtractor.parse(image)).toEqual(new DataImage('data:image/png;base64,AAAA'));
		expect(DataExtractor.parse(tensor)).toEqual(new DataTensor(tensor));
	});

	it('recognises point clouds, with or without tensor colors', () => {
		const colors = new EyegwayTensor([1, 1, 1], 'float32', [1, 3]);

		expect(DataExtractor.parse({ vertices: tensor, colors })).toEqual(
			new DataPointCloud(tensor, colors)
		);
		expect(DataExtractor.parse({ vertices: tensor })).toEqual(new DataPointCloud(tensor, null));
		expect(DataExtractor.parse({ vertices: tensor, colors: 'red' })).toEqual(
			new DataPointCloud(tensor, null)
		);
	});

	it('recognises Plotly figures', () => {
		const figure = { data: [{ y: [1, 2] }], layout: { title: 'plot' }, config: {} };

		expect(DataExtractor.parse(figure)).toEqual(
			new DataPlot(figure.data, figure.layout, figure.config)
		);
	});

	it('falls back to metadata for other objects and primitives', () => {
		expect(DataExtractor.parse({ a: 1 })).toEqual(new DataMetadata({ a: 1 }));
		expect(DataExtractor.parse('text')).toEqual(new DataMetadata('text'));
		expect(DataExtractor.parse(0)).toEqual(new DataMetadata(0));
		expect(DataExtractor.parse(false)).toEqual(new DataMetadata(false));
	});

	it('returns null for values it cannot show', () => {
		expect(DataExtractor.parse(undefined)).toBeNull();
		expect(DataExtractor.parse(null)).toBeNull();
	});
});

describe('DataExtractor.pickAndParse', () => {
	it('picks a nested value and parses it', () => {
		expect(DataExtractor.pickAndParse({ meta: { id: 7 } }, 'meta')).toEqual(
			new DataMetadata({ id: 7 })
		);
	});

	it('returns null without data or for a missing key', () => {
		expect(DataExtractor.pickAndParse(null, 'meta')).toBeNull();
		expect(DataExtractor.pickAndParse({}, 'meta')).toBeNull();
	});
});

describe('DataExtractor.getSettingsType', () => {
	const tensor = new EyegwayTensor([0], 'float32', [1]);

	it('picks the settings class matching the data', () => {
		const settings = new GenericSettings();

		expect(DataExtractor.getSettingsType(new DataImage(''), settings)).toBeInstanceOf(
			ImageSettings
		);
		expect(DataExtractor.getSettingsType(new DataTensor(tensor), settings)).toBeInstanceOf(
			MatrixSettings
		);
		expect(DataExtractor.getSettingsType(new DataPointCloud(tensor), settings)).toBeInstanceOf(
			PointCloudSettings
		);
		expect(DataExtractor.getSettingsType(new DataMetadata({}), settings)).toBeInstanceOf(
			MetadataSettings
		);
		expect(DataExtractor.getSettingsType(new DataPlot([], {}, {}), settings)).toBeInstanceOf(
			PlotSettings
		);
	});

	it('keeps values from existing settings', () => {
		const settings = DataExtractor.getSettingsType(
			new DataImage(''),
			new ImageSettings({ fit: 'cover' })
		);

		expect(settings).toEqual(new ImageSettings({ fit: 'cover' }));
	});

	it('returns the given settings when there is no data', () => {
		const settings = new GenericSettings();

		expect(DataExtractor.getSettingsType(null, settings)).toBe(settings);
	});
});

describe('splitPane and removePane', () => {
	function leaf(id: number, name: string): PaneConfiguration {
		return { id, split: '', size: 100, children: [], item: { name, settings: {} } };
	}

	it('splits a pane into a copy of its item and an empty pane', () => {
		const pane = leaf(1, 'camera');

		splitPane(pane, 'vertical');

		expect(pane.split).toBe('vertical');
		expect(pane.children).toHaveLength(2);
		expect(pane.children[0].item.name).toBe('camera');
		expect(pane.children[1].item.name).toBe('');
		expect(pane.children[0].id).not.toBe(pane.children[1].id);
	});

	it('collapses the parent when one child remains', () => {
		const parent: PaneConfiguration = {
			...leaf(1, ''),
			split: 'horizontal',
			children: [leaf(2, 'left'), leaf(3, 'right')]
		};

		expect(removePane(parent, parent.children[0])).toBe(true);

		expect(parent.split).toBe('');
		expect(parent.children).toEqual([]);
		expect(parent.item.name).toBe('right');
	});

	it('removes a pane nested deeper in the tree', () => {
		const nested: PaneConfiguration = {
			...leaf(2, ''),
			split: 'vertical',
			children: [leaf(4, 'top'), leaf(5, 'middle'), leaf(6, 'bottom')]
		};
		const root: PaneConfiguration = {
			...leaf(1, ''),
			split: 'horizontal',
			children: [nested, leaf(3, 'side')]
		};

		expect(removePane(root, leaf(5, 'middle'))).toBe(true);

		expect(nested.children.map((child: PaneConfiguration) => child.item.name)).toEqual([
			'top',
			'bottom'
		]);
	});

	it('returns false when the pane is not in the tree', () => {
		const root: PaneConfiguration = {
			...leaf(1, ''),
			split: 'horizontal',
			children: [leaf(2, 'a'), leaf(3, 'b')]
		};

		expect(removePane(root, leaf(99, 'missing'))).toBe(false);
		expect(root.children).toHaveLength(2);
	});
});

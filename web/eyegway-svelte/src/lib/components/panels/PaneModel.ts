import { EyegwayImage, EyegwayTensor } from '$lib/Eyegway.js';
import {
	ImageSettings,
	MetadataSettings,
	PointCloudSettings,
	MatrixSettings,
	PlotSettings,
	type GenericSettings
} from './settings/SettingsModel.js';
import { z } from 'zod';
import type { Config, Data, Layout } from 'svelte-plotly.js';

export class GenericData {}

export class DataImage extends GenericData {
	url: string = '';
	constructor(url: string) {
		super();
		this.url = url;
	}
}

export class DataTensor extends GenericData {
	tensor: EyegwayTensor;

	constructor(tensor: EyegwayTensor) {
		super();
		this.tensor = tensor;
	}
}

export class DataPointCloud extends GenericData {
	vertices: EyegwayTensor;
	colors: EyegwayTensor | null = null;

	constructor(vertices: EyegwayTensor, colors: EyegwayTensor | null = null) {
		super();
		this.vertices = vertices;
		this.colors = colors;
	}
}

export class DataMetadata extends GenericData {
	data: unknown = {};
	constructor(data: unknown) {
		super();
		this.data = data;
	}
}

export class DataPlot extends GenericData {
	data: Data[] = [];
	layout: Partial<Layout> = {};
	config: Partial<Config> = {};

	constructor(data: Data[], layout: Partial<Layout>, config: Partial<Config>) {
		super();
		this.data = data;
		this.layout = layout;
		this.config = config;
	}
}

export type DataGenericType = DataImage | DataTensor | DataPointCloud | DataMetadata | DataPlot;

/**
 * Extract data from a source object
 */
export class DataExtractor {
	/**
	 * Lodash get like
	 * @param obj The source object
	 * @param dotNotation The dot notation path
	 * @returns The value of the path if exists, undefined otherwise
	 */
	static _(obj: unknown, dotNotation: string): unknown {
		const keys = dotNotation.split('.');
		let value = obj;

		for (const key of keys) {
			if (typeof value === 'object' && value !== null && key in value) {
				value = (value as Record<string, unknown>)[key];
			} else {
				return undefined;
			}
		}

		return value;
	}

	/**
	 * Parse a value to a DataGenericType if possible
	 * @param value The value to parse
	 * @returns The parsed value or null if it's not possible
	 */
	static parse(value: unknown): DataGenericType | null {
		if (value instanceof EyegwayImage) {
			return new DataImage(value.imageUrl());
		} else if (value instanceof EyegwayTensor) {
			return new DataTensor(value);
		} else if (value instanceof Object) {
			const fields = value as Record<string, unknown>;
			if (fields.vertices instanceof EyegwayTensor) {
				const colors = fields.colors instanceof EyegwayTensor ? fields.colors : null;
				return new DataPointCloud(fields.vertices, colors);
			} else if (fields.data && fields.layout && fields.config) {
				return new DataPlot(
					fields.data as Data[],
					fields.layout as Partial<Layout>,
					fields.config as Partial<Config>
				);
			} else {
				return new DataMetadata(value);
			}
		} else {
			if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
				return new DataMetadata(value);
			}
		}
		return null;
	}

	/**
	 * Pick a value from a data object and parse it to a DataGenericType
	 * @param data the source data
	 * @param key the key to pick
	 * @returns the parsed value or null if it's not possible
	 */
	static pickAndParse(data: unknown, key: string): DataGenericType | null {
		if (data === null) {
			return null;
		}
		const pickedData = DataExtractor._(data, key);
		return DataExtractor.parse(pickedData);
	}

	static getSettingsType(data: DataGenericType | null, settings: GenericSettings): GenericSettings {
		if (data instanceof DataImage) {
			return new ImageSettings(settings);
		} else if (data instanceof DataTensor) {
			return new MatrixSettings(settings);
		} else if (data instanceof DataPointCloud) {
			return new PointCloudSettings(settings);
		} else if (data instanceof DataMetadata) {
			return new MetadataSettings(settings);
		} else if (data instanceof DataPlot) {
			return new PlotSettings(settings);
		}
		return settings;
	}
}

export const TileItemSchema = z
	.object({
		name: z.string(),
		settings: z.custom<GenericSettings>()
	})
	.default({ name: '', settings: {} });

export const PaneConfigurationSchema: z.ZodSchema = z
	.object({
		id: z.number().default(() => Date.now()),
		split: z.enum(['', 'horizontal', 'vertical']),
		size: z.number(),
		children: z.lazy(() => z.array(PaneConfigurationSchema)),
		item: TileItemSchema
	})
	.default({
		id: Date.now(),
		split: '',
		size: 100,
		children: [],
		item: TileItemSchema.parse(undefined)
	});

export type TileItem = z.infer<typeof TileItemSchema>;
export type PaneConfiguration = z.infer<typeof PaneConfigurationSchema>;

export function splitPane(pane: PaneConfiguration, direction: 'horizontal' | 'vertical') {
	pane.split = direction;
	pane.children = [
		{
			id: Date.now(),
			split: '',
			size: 100,
			children: [],
			item: { name: pane.item.name, settings: pane.item.settings } // Clone the item
		},
		{
			id: Date.now() + 1,
			split: '',
			size: 100,
			children: [],
			item: { name: '', settings: {} }
		}
	];
}

// Recursive function to remove a pane from the tree
export function removePane(parentPane: PaneConfiguration, paneToDelete: PaneConfiguration) {
	if (!parentPane.children) return false;

	const index = parentPane.children.findIndex(
		(child: PaneConfiguration) => child.id === paneToDelete.id
	);
	if (index !== -1) {
		parentPane.children.splice(index, 1);
		if (parentPane.children.length === 1) {
			// Collapse parent pane if only one child remains
			const remainingChild = parentPane.children[0];
			parentPane.split = remainingChild.split;
			parentPane.children = remainingChild.children;
			parentPane.item = remainingChild.item;
		} else if (parentPane.children.length === 0) {
			parentPane.split = '';
			parentPane.item = { name: '', settings: {} };
		}
		return true;
	}

	// Recursively search in child panes
	for (const child of parentPane.children) {
		if (removePane(child, paneToDelete)) {
			return true;
		}
	}

	return false;
}

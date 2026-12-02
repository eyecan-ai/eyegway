export class GenericSettings {}

export class ImageSettings extends GenericSettings {
	fit: 'contain' | 'cover';

	constructor(settings: Partial<ImageSettings> = {}) {
		super();
		this.fit = settings.fit ?? 'contain';
	}
}

export class MatrixSettings extends GenericSettings {
	numFractionDigits: number;
	maxElements: number;

	constructor(settings: Partial<MatrixSettings> = {}) {
		super();
		this.numFractionDigits = settings.numFractionDigits ?? 3;
		this.maxElements = settings.maxElements ?? 64;
	}
}

export class MetadataSettings extends GenericSettings {
	mode: 'tree' | 'text' | 'table';

	constructor(settings: Partial<MetadataSettings> = {}) {
		super();
		this.mode = settings.mode ?? 'tree';
	}
}

export class PlotSettings extends GenericSettings {
	fillParent: boolean;
	debounce: number;

	constructor(settings: Partial<PlotSettings> = {}) {
		super();
		this.fillParent = settings.fillParent ?? true;
		this.debounce = settings.debounce ?? 10;
	}
}

export class PointCloudSettings extends GenericSettings {
	background: string;
	gridColor: string;
	gridTile: number;
	gridSize: number;
	pointSize: number;
	distance: number;

	constructor(settings: Partial<PointCloudSettings> = {}) {
		super();
		this.background = settings.background ?? '#222';
		this.gridColor = settings.gridColor ?? '#888';
		this.gridTile = settings.gridTile ?? 0.1;
		this.gridSize = settings.gridSize ?? 1;
		this.pointSize = settings.pointSize ?? 0.01;
		this.distance = settings.distance ?? 1.0;
	}
}

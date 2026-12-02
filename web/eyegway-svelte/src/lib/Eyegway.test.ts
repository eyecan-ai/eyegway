import { describe, expect, it } from 'vitest';
import { decode, ExtData } from '@msgpack/msgpack';
import { EyegwayDataTypes, EyegwayImage, EyegwayPacker, EyegwayTensor } from './Eyegway.js';

describe('EyegwayPacker', () => {
	const packer = EyegwayPacker.getInstance();

	it('encodes tensors and images with the 66 and 67 extension codes', () => {
		const tensor = new EyegwayTensor([1, 2, 3], 'float32', [3]);
		const image = new EyegwayImage(new Uint8Array([137, 80, 78, 71]), 'png', [1, 1, 3]);

		const raw = decode(packer.encode({ tensor, image })) as Record<string, ExtData>;

		expect(raw.tensor).toBeInstanceOf(ExtData);
		expect(raw.tensor.type).toBe(EyegwayDataTypes.TENSOR);
		expect(EyegwayDataTypes.TENSOR).toBe(66);
		expect(raw.image).toBeInstanceOf(ExtData);
		expect(raw.image.type).toBe(EyegwayDataTypes.IMAGE);
		expect(EyegwayDataTypes.IMAGE).toBe(67);
	});

	it('round-trips a tensor', () => {
		const tensor = new EyegwayTensor([1.5, -2, 3.25, 4], 'float32', [2, 2]);

		const decoded = packer.decode(packer.encode({ value: tensor })) as { value: EyegwayTensor };

		expect(decoded.value).toBeInstanceOf(EyegwayTensor);
		expect(decoded.value.type).toBe('float32');
		expect(decoded.value.shape).toEqual([2, 2]);
		expect(Array.from(decoded.value.data)).toEqual([1.5, -2, 3.25, 4]);
	});

	it('decodes an image into a base64 data URL', () => {
		const bytes = new Uint8Array([137, 80, 78, 71]);
		const image = new EyegwayImage(bytes, 'png', [1, 1, 3]);

		const decoded = packer.decode(packer.encode(image)) as EyegwayImage;

		expect(decoded).toBeInstanceOf(EyegwayImage);
		expect(decoded.isUint8Array()).toBe(false);
		expect(decoded.shape).toEqual([1, 1, 3]);
		expect(decoded.imageUrl()).toMatch(/;base64,iVBORw==$/);
	});

	it('refuses to encode an image that is not raw bytes', () => {
		const image = new EyegwayImage('data:image/png;base64,AAAA', 'png', [1, 1, 3]);

		expect(() => packer.encode(image)).toThrow('EyegwayImage data must be Uint8Array');
	});
});

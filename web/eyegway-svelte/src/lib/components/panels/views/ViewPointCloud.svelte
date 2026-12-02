<script lang="ts">
	import { Canvas, T } from '@threlte/core';
	import { Grid, OrbitControls } from '@threlte/extras';
	import type { DataPointCloud } from '../PaneModel.js';
	import type { PointCloudSettings } from '../settings/SettingsModel.js';
	import type { BufferAttribute, BufferGeometry, PerspectiveCamera } from 'three';

	export let userData: DataPointCloud | null = null;
	export let userSettings: PointCloudSettings | null = null;
	export let width: number = 100;
	export let height: number = 100;
	let container: HTMLElement;

	function lookAtOrigin({ ref }: { ref: PerspectiveCamera }) {
		ref.lookAt(0, 0, 0);
	}

	function attachAttribute(name: string) {
		return (parent: BufferGeometry, self: BufferAttribute) => {
			parent.setAttribute(name, self);
			return () => {};
		};
	}

	$: {
		if (container && container.parentElement) {
			if (ResizeObserver) {
				const observer = new ResizeObserver((entries) => {
					for (let entry of entries) {
						width = entry.contentRect.width;
						height = entry.contentRect.height;
					}
				});
				observer.observe(container.parentElement);
			}
		}
	}
</script>

{#if userData && userSettings}
	<div
		class="canvas-container"
		bind:this={container}
		style={'background-color: ' + userSettings.background}
	>
		<Canvas size={{ width, height }} colorSpace={'srgb-linear'}>
			<T.PerspectiveCamera
				makeDefault
				fov={35}
				near={0.01}
				far={20000}
				position={[userSettings.distance, userSettings.distance, userSettings.distance]}
				up={[0, 0, 1]}
				on:create={lookAtOrigin}
			>
				<OrbitControls autoRotate />
			</T.PerspectiveCamera>

			<T.Points>
				<T.BufferGeometry>
					<T.BufferAttribute
						args={[userData.vertices.data, 3]}
						attach={attachAttribute('position')}
					/>

					{#if userData.colors != null}
						<T.BufferAttribute args={[userData.colors.data, 3]} attach={attachAttribute('color')} />
					{:else}
						<T.BufferAttribute
							args={[userData.vertices.data, 3]}
							attach={attachAttribute('color')}
						/>
					{/if}
				</T.BufferGeometry>

				<T.PointsMaterial size={userSettings.pointSize} vertexColors={true} />
			</T.Points>

			<Grid
				type={'grid'}
				plane={'xy'}
				cellSize={userSettings.gridTile}
				gridSize={[userSettings.gridSize, userSettings.gridSize]}
				cellThickness={1}
				sectionColor={'#aaa'}
				sectionSize={0}
				cellColor={userSettings.gridColor}
			/>
			<T.AxesHelper />
		</Canvas>
	</div>
{/if}

<style>
	.canvas-container {
		/* width: 500px;
		height: 400px; */
		background-color: #9e9e9e;
	}
</style>

<script lang="ts">
	import PaneNode from './PaneNode.svelte';
	import StyleConfigurationPanel from './style/StyleConfigurationPanel.svelte';
	import { Edit, Palette } from 'lucide-svelte';
	import { PaneConfigurationUtils } from './PaneConfigurationUtils.js';
	import { StyleConfigurationUtils } from './style/StyleConfigurationUtils.js';
	import SerializationControls from '../utils/SerializationControls.svelte';
	import { onMount, tick } from 'svelte';
	import { type Writable } from 'svelte/store';
	import type { PaneConfiguration } from './PaneModel.js';
	import type { StyleConfiguration } from './style/StyleModel.js';

	export let editMode: boolean = true;
	export let styleMode: boolean = false;
	export let dataStream: unknown = {};
	export let controls = true;

	let refreshStyle: boolean = false;
	let refreshPane: boolean = false;

	function toggleEditMode() {
		editMode = !editMode;
	}
	function toggleStyleMode() {
		styleMode = !styleMode;
	}

	function handleUpdate(event: CustomEvent<{ pane?: PaneConfiguration }>) {
		const updated = event.detail?.pane ?? event.detail;
		if (updated && paneConfiguration) {
			paneConfiguration.set({ ...updated, id: Date.now() });
		}
	}

	let paneConfiguration: Writable<PaneConfiguration>;
	let styleConfiguration: Writable<StyleConfiguration>;
	let paneUtils = new PaneConfigurationUtils();
	let styleUtils = new StyleConfigurationUtils();

	onMount(() => {
		paneUtils.getStore().then((config) => {
			paneConfiguration = config;
		});
		styleUtils.getStore().then((config) => {
			styleConfiguration = config;
		});
	});

	// Setting refreshPane re-creates the PaneNode through the #key block below, so that
	// it picks up a configuration loaded by the user; reset it once that has rendered.
	$: if (refreshPane) {
		tick().then(() => {
			refreshPane = false;
		});
	}
</script>

<div class="panels">
	<div class="is-flex p-0 is-align-items-center is-justify-content-center" style="height: 100%">
		{#if paneConfiguration}
			{#key refreshPane}
				<PaneNode
					draggingStep={1}
					pane={$paneConfiguration}
					{editMode}
					{dataStream}
					tips={dataStream ? Object.keys(dataStream) : []}
					on:update={handleUpdate}
				/>
			{/key}
		{/if}
		{#if styleConfiguration}
			<StyleConfigurationPanel
				{styleConfiguration}
				isDisabled={!styleMode}
				bind:refresh={refreshStyle}
			/>
		{/if}
	</div>

	{#if controls}
		<div class="controls p-2" class:controls-hidden={!editMode && !styleMode}>
			<div class="columns is-vcentered is-variable is-1 is-mobile">
				<div class="column is-narrow">
					<div class="columns is-vcentered is-variable is-1 is-mobile">
						<div class="column is-narrow">
							<button
								class="button is-warning is-small"
								disabled={editMode}
								class:is-inverted={styleMode}
								on:click={toggleStyleMode}
								title="{styleMode ? 'Disable' : 'Enable'} Edit Mode"
							>
								<Palette size={16} />
							</button>
						</div>
						<div class="column is-narrow">
							<button
								class="button is-warning is-small"
								disabled={styleMode}
								class:is-inverted={editMode}
								on:click={toggleEditMode}
								title="{editMode ? 'Disable' : 'Enable'} Edit Mode"
							>
								<Edit size={16} />
							</button>
						</div>
					</div>
				</div>
				<div class="column is-narrow">
					{#if styleMode}
						<SerializationControls
							config={styleUtils}
							on:update={() => {
								refreshStyle = true;
							}}
						/>
					{/if}
					{#if editMode}
						<SerializationControls
							config={paneUtils}
							on:update={() => {
								refreshPane = true;
							}}
						/>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.panels {
		height: 100%;
		padding: 5px !important;
	}
	.panels .controls-hidden {
		display: none;
	}
	.panels:hover .controls-hidden {
		display: block;
	}

	/* if touch device display the controls */
	@media (hover: none) {
		.panels .controls-hidden {
			display: block;
		}
	}

	.controls {
		margin-top: 4px;
	}
</style>

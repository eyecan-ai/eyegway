<script lang="ts">
	import { EyegwayHubClient } from '$lib/Eyegway.js';
	import { HubsPreferences, ServerPreferences } from '$lib/Stores.js';
	import { DataExtractor, type DataGenericType } from '$lib/components/panels/PaneModel.js';
	import { GenericSettings } from '$lib/components/panels/settings/SettingsModel.js';
	import ViewGeneric from '$lib/components/panels/views/ViewGeneric.svelte';
	import { JSONEditor, type Content } from 'svelte-jsoneditor';

	let hubName: string = $HubsPreferences.activeHub ? $HubsPreferences.activeHub : '';
	let itemName: string = '';
	let historyOffset: number = 0;
	let wholeData: unknown = null;
	let extractedData: DataGenericType | null = null;
	let errorMessage: string | null = null;
	let variables: Record<string, unknown> | null = null;

	async function clear() {
		hubName = $HubsPreferences.activeHub ? $HubsPreferences.activeHub : '';
		itemName = '';
		historyOffset = 0;
		wholeData = null;
		extractedData = null;
		errorMessage = null;
		variables = null;
	}

	async function update() {
		errorMessage = null;
		wholeData = null;
		extractedData = null;
		variables = null;
		try {
			const hub = new EyegwayHubClient(hubName, $ServerPreferences.host);
			wholeData = await hub.last(historyOffset);
			const variableNames = await hub.listVariables();
			if (variableNames.length > 0) {
				const currentVariables: Record<string, unknown> = {};
				for (let i = 0; i < variableNames.length; i++) {
					currentVariables[variableNames[i]] = await hub.getVariableValue(variableNames[i]);
				}
				variables = { ...currentVariables };
			}
		} catch (e) {
			console.log(e);
			errorMessage = e instanceof Error ? e.message : String(e);
		}
		if (itemName.length > 0) {
			extractedData = DataExtractor.pickAndParse(wholeData, itemName);
		}
		console.log(wholeData);
	}

	async function onVariablesChange(content: Content) {
		console.log('Change', content);
		if (!variables || !('json' in content)) {
			return;
		}
		const edited = content.json as Record<string, unknown>;
		const hub = new EyegwayHubClient(hubName, $ServerPreferences.host);
		// Push the values that differ from the hub's
		for (const [key, value] of Object.entries(edited)) {
			if (value !== variables[key]) {
				await hub.setVariableValue(key, value);
				variables[key] = value;
			}
		}
		// Keys no longer in the editor were deleted
		for (const key of Object.keys(variables)) {
			if (!(key in edited)) {
				await hub.deleteVariable(key);
				delete variables[key];
			}
		}
	}

	$: if (itemName !== undefined) {
		update();
	}

	$: if (historyOffset !== undefined) {
		update();
	}
</script>

<div class="container box mt-2">
	<div class="title is-4">Developers Tools</div>
	<div class="title is-6"><em>Debug Hub data</em></div>
	<div class="field">
		<!-- svelte-ignore a11y-label-has-associated-control -->
		<label class="label">Host:</label>
		<div class="control">
			<input
				class="input"
				type="text"
				placeholder="Hub Rest API Host"
				bind:value={$ServerPreferences.host}
			/>
		</div>
	</div>
	<div class="field">
		<!-- svelte-ignore a11y-label-has-associated-control -->
		<label class="label">Hub Name:</label>
		<div class="control">
			<input class="input" type="text" placeholder="Hub Name" bind:value={hubName} />
		</div>
	</div>

	<div class="field">
		<!-- svelte-ignore a11y-label-has-associated-control -->
		<label class="label">Item Name:</label>
		<div class="control">
			<input
				class="input"
				type="text"
				placeholder="Item name. Leave empty for all items."
				bind:value={itemName}
			/>
		</div>
	</div>

	<div class="field">
		<!-- svelte-ignore a11y-label-has-associated-control -->
		<label class="label">History Offset:</label>
		<div class="control">
			<input class="input" type="number" placeholder="Text input" bind:value={historyOffset} />
		</div>
	</div>
	<div class="field">
		<button class="button" on:click={update}>Test</button>
		<button class="button is-danger is-outlined" on:click={clear}>Clear</button>
	</div>
	{#if errorMessage}
		<div class="notification is-danger">{errorMessage}</div>
	{/if}
</div>

{#if wholeData}
	<div class="container box mt-2">
		<div class="title is-6"><em>Hub Data</em></div>
		<div class="columns">
			<div class="column is-4">
				<!-- iterate wholeData object printing key: typeof value -->
				{#each Object.entries(wholeData) as [key, value]}
					<button
						class="button is-fullwidth"
						class:is-info={key === itemName}
						on:click={() => {
							itemName = key;
						}}>{key}<b>|{value?.constructor.name}</b></button
					>
				{/each}
			</div>
			<div class="column is-8">
				<div class="view-container">
					{#if extractedData}
						<ViewGeneric
							userData={extractedData}
							userSettings={DataExtractor.getSettingsType(extractedData, new GenericSettings())}
						/>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}

{#if variables}
	<div class="container box mt-2">
		<div class="title is-6"><em>Hub Variables</em></div>
		<JSONEditor
			content={{ json: variables }}
			mainMenuBar={false}
			navigationBar={false}
			statusBar={false}
			onChange={onVariablesChange}
		/>
	</div>
{/if}

<style>
	.view-container {
		min-width: 400px;
		height: 400px;
	}
</style>

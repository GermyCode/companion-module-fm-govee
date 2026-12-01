import { combineRgb, splitRgb } from '@companion-module/base';
import colorsys from 'colorsys';

import { processHTTPError } from './main.js'

function parseSegments(raw, availableSegments) {
    const parts = String(raw ?? '').split(',').map(value => value.trim());

    if (parts.some(value => !/^\d+$/.test(value))) {
        throw new Error('Invalid segment list.');
    }

    const segments = [...new Set(parts.map(Number))];

    for (const segment of segments) {
        if (!Object.hasOwn(availableSegments ?? {}, `segment ${segment}`)) {
            throw new Error(`Invalid segment: ${segment}`);
        }
    }
    return segments;
}

function supportsCapability(device, instance) {
    return !Array.isArray(device?.capabilities) ||
        device.capabilities.some(capability => capability?.instance === instance);
}

export default function	initActions() {
	let actions = {};

	actions.power = {
		name: 'Power',
		options: [
			{
				type: 'checkbox',
				label: 'Text Input',
				id: 'use_textinput',
				tooltip: 'Toggle between the dropdown preset options, and custom text input.',
				default: false,
				disableAutoExpression: true
			},
			{
				type: 'dropdown',
				label: 'Power',
				id: 'power_dropdown',
				default: 'on',
				choices: [
					{ id: 'on', label: 'On' },
					{ id: 'off', label: 'Off' },
					{ id: 'toggle', label: 'Toggle' },
				],
				disableAutoExpression: true,
				isVisibleExpression: '$(options:use_textinput) != true'
			},
			{
				type: 'textinput',
				label: 'Power',
				id: 'power_text',
				default: 'on',
				tooltip: '(on = on, off = off, 1 = on, 0 = off, true = on, false = off)',
				useVariables: true,
				isVisibleExpression: '$(options:use_textinput) == true'
			}
		],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				const rawPower = action.options.use_textinput ? action.options.power_text : action.options.power_dropdown

				let set = (() => {
					// Handle actual booleans
					if (rawPower === true) return 'on'
					if (rawPower === false) return 'off'

					// Handle actual numbers
					if (rawPower === 1) return 'on'
					if (rawPower === 0) return 'off'

					// Handle strings
					const str = String(rawPower).trim().toLowerCase()

					if (str === 'on') return 'on'
					if (str === 'off') return 'off'
					if (str === '1') return 'on'
					if (str === '0') return 'off'
					if (str === 'true') return 'on'
					if (str === 'false') return 'off'

					if (str === 'toggle') return 'toggle'
				})()

				if (set === undefined) {
					this.log('warn', `Invalid power value: ${rawPower}`);
					return;
				}

				if (set === 'toggle') set = this.INFO.power === 'off' ? 'on' : 'off'

				let setVal = set === 'on' ? 1 : 0
				await client.setPowerSwitch(setVal).then(() => {
					if (this.GOVEE !== client) return;

					this.INFO.power = set;
					this.checkVariables();
					this.checkAllFeedbacks();
				}).catch((error) => {
					if (this.GOVEE === client) processHTTPError.call(this, error)
				});

				if (this.config.verbose) this.log('debug', 'Setting power to ' + set);
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}
	actions.changeBrightness = {
		name: 'Change Brightness',
		options: [
			{
				type: 'textinput',
				label: 'Brightness',
				id: 'brightness',
				default: '100',
				useVariables: true,
				tooltip: '0-100, variables allowed'
			}
		],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				const raw = action.options.brightness
				let brightness = Number(String(raw).trim());

				if (String(raw ?? '').trim() === '' || !Number.isFinite(brightness)) {
					this.log('warn', `Invalid brightness: ${raw}`)
					return
				}

				brightness = Math.max(0, Math.min(100, Math.round(brightness)));

				if (brightness < 1) {
					brightness = 0;
					await client.setPowerSwitch(0).then(() => {
						if (this.GOVEE !== client) return;

						this.INFO.power = 'off';
						this.checkVariables();
						this.checkAllFeedbacks();
					}).catch((error) => {
						if (this.GOVEE === client) processHTTPError.call(this, error)
					});
				} else {
					await client.setBrightness(brightness).then(() => {
						if (this.GOVEE !== client) return;

						this.INFO.power = 'on';
						this.INFO.brightness = brightness;
						this.checkVariables();
						this.checkAllFeedbacks();
					}).catch((error) => {
						if (this.GOVEE === client) processHTTPError.call(this, error)
					});
				}
				if (this.config.verbose) {
					this.log('debug', 'Setting brightness to ' + brightness.toString() + '%');
				}
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.segmentBrightness = {
		name: 'Change Segment Brightness',
		options: [
			{
				type: 'textinput',
				label: `Segment: 0,1,..,${this.INFO.maxsegments}`,
				id: 'numofseg',
				default: '0,1,2',
				disableAutoExpression: true,
			},
			{
				type: 'textinput',
				label: 'Brightness',
				id: 'segbrightness',
				default: '100',
				useVariables: true,
				tooltip: '0-100, variables allowed'
			}
		],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (!supportsCapability(this.goveeDevice, 'segmentedBrightness')) {
					this.log('warn', 'Device does not support segment brightness.');
					return;
				}

				const raw = action.options.segbrightness
				let brightness = Number(String(raw).trim());

				if (String(raw ?? '').trim() === '' || !Number.isFinite(brightness)) {
					this.log('warn', `Invalid brightness: ${raw}`)
					return
				}

				brightness = Math.max(0, Math.min(100, Math.round(brightness)));

				let segArray;

				try {
					segArray = parseSegments(action.options.numofseg, this.INFO.segments);
				} catch (error) {
					this.log('warn', error.message);
					return;
				}
				try {
					// Convert segment keys to match input format (e.g., "segment 1" -> 1)
					let segmentKeys = Object.keys(this.INFO.segments).map(key => parseInt(key.replace('segment ', '')));
					await client.setSegmentBrightness(brightness, segArray).then(() => {
						if (this.GOVEE !== client) return;
						this.INFO.power = 'on';
						this.INFO.snapshot = '';
						this.checkVariables();
						this.checkAllFeedbacks();
						for (let segId of segArray) {
							if (segmentKeys.includes(segId) && this.INFO.segments[`segment ${segId}`]) {
								this.INFO.segments[`segment ${segId}`].brightness = brightness;
							} else this.log('warn', `Segment ${segId} not found in this.INFO.segments`);
						}
					}).catch((error) => {
						if (this.GOVEE === client) processHTTPError.call(this, error)
					});
					if (this.config.verbose) this.log('debug', `Setting brightness of segments ${JSON.stringify(segArray)} to ${brightness}%`);
				} catch (error) {this.log('error', `Failed to update segments: ${error.message}`);}
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.gradientToggle = {
		name: 'Segment Gradient',
		options: [{
			type: 'dropdown',
			label: 'Gradient',
			id: 'gradienttoggle',
			default: 'off',
			choices: [
				{ id: 'on', label: 'On' },
				{ id: 'off', label: 'Off' },
				{ id: 'toggle', label: 'Toggle' },
			]
		}],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (!supportsCapability(this.goveeDevice, 'gradientToggle')) {
					this.log('warn', 'Device does not support gradient control.');
					return;
				}

				try {
					if (!['on', 'off', 'toggle'].includes(action.options.gradienttoggle)) {
						this.log('warn', 'Invalid gradient value.');
						return;
					}
					let set = action.options.gradienttoggle === 'on'
					if (action.options.gradienttoggle === 'toggle') {
						set = this.INFO.gradienttoggle === false ? true : false
					}
					await client.setGradientToggle(set).then(() => {
						if (this.GOVEE !== client) return;

						this.INFO.gradienttoggle = set;
						this.checkAllFeedbacks()
						this.checkVariables()
					}).catch((error) => {
						if (this.GOVEE === client) processHTTPError.call(this, error)
					});
					if (this.config.verbose) this.log('debug', 'Setting gradient toggle to ' + set);
				} catch (error) {this.log('error', 'Failed to update set gradient toggle');}
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.changeColor = {
		name: 'Change Color',
		options: [
			{
				type: 'dropdown',
				label: 'Select Color Mode',
				id: 'colortype',
				default: 'rgb',
				choices: [
					{ id: 'rgb', label: 'RGB Color' },
					{ id: 'kelvin', label: 'Kelvin Temperature' }
				],
				disableAutoExpression: true
			},
			{
				type: 'colorpicker',
				id: 'colorrgb',
				label: 'Pick a Color',
				default: combineRgb(255, 255, 255),
				isVisibleExpression: '$(options:colortype) == "rgb"', // Only show if RGB is selected
				disableAutoExpression: true
			},
			{
				type: 'number',
					id: 'colorkelvin',
					label: `Kelvin Temperature (${this.INFO.minkelvin} - ${this.INFO.maxkelvin})`,
					default: Math.max(Number(this.INFO.minkelvin) || 2000, Math.min(Number(this.INFO.maxkelvin) || 6500, 3000)),
					min: parseInt(this.INFO.minkelvin) || 2000, // Fallback if undefined
					max: parseInt(this.INFO.maxkelvin) || 6500, // Fallback if undefined
					isVisibleExpression: '$(options:colortype) == "kelvin"' // Only show if Kelvin is selected
				},
		],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (action.options.colortype === 'rgb') {
					if (!supportsCapability(this.goveeDevice, 'colorRgb')) {
						this.log('warn', 'Device does not support RGB color.');
						return;
					}

					let color = splitRgb(action.options.colorrgb);
					try {
						let hex = colorsys.rgbToHex(color.r, color.g, color.b);
						await client.setColor(hex).then(() => {
							if (this.GOVEE !== client) return;

							this.INFO.power = 'on';
							this.INFO.color = '(R:' + color.r + ', G:' + color.g + ', B:' + color.b + ')';
							this.INFO.snapshot = '';
							this.INFO.dynamicscene = '';
							this.INFO.diyscene = '';
							for (let key in this.INFO.segments) {
								this.INFO.segments[key].color = ''; // remove each segment's color
							}
							this.checkVariables();
							this.checkAllFeedbacks();
						}).catch((error) => {
							if (this.GOVEE === client) processHTTPError.call(this, error)
						});
					}
					catch(error) {
						//probably error converting to hex
						this.log('error', 'Error changing color: ' + error.toString());
					}
					if (this.config.verbose) {
						this.log('debug', 'Setting color to (R:' + color.r + ', G:' + color.g + ', B:' + color.b + ')');
					}
				} 
				else if (action.options.colortype === 'kelvin') {
					if (!supportsCapability(this.goveeDevice, 'colorTemperatureK')) {
						this.log('warn', 'Device does not support Kelvin temperature.');
						return;
					}

					const kelvin = Number(action.options.colorkelvin);
					if (!Number.isInteger(kelvin)) {this.log('error', 'Kelvin temperature not a number'); return;}
					if (kelvin < (this.INFO.minkelvin || 2000) || kelvin > (this.INFO.maxkelvin || 6500)) {this.log('error', 'Kelvin temperature not between '+this.INFO.minkelvin+'-'+this.INFO.maxkelvin); return;}
					try {
						await client.setColorTemperature(kelvin).then(() => {
							if (this.GOVEE !== client) return;

							this.INFO.power = 'on';
							this.INFO.color = kelvin + "K";
							this.INFO.snapshot = '';
							this.INFO.dynamicscene = '';
							this.INFO.diyscene = '';
							this.checkVariables();
							this.checkAllFeedbacks();
						}).catch((error) => {
							if (this.GOVEE === client) processHTTPError.call(this, error)
						});
					}
					catch(error) {
						//probably something
						this.log('error', 'Error changing color: ' + error.toString());
					}
					if (this.config.verbose) {
						this.log('debug', 'Setting color temp to ' + kelvin + 'K');
					}
				}
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.segmentColor = {
		name: 'Change Segment Color',
		options: [
			{
				type: 'textinput',
				label: `Segment: 0,1,..,${this.GOVEE?.sku === 'H60A1' ? this.INFO.maxsegments-1 : this.INFO.maxsegments}`,
				id: 'numofseg',
				default: '0,1,2',
				disableAutoExpression: true,
			},
			{
				type: 'colorpicker',
				id: 'segcolorrgb',
				label: 'Pick a Color',
				default: combineRgb(255, 255, 255),
				disableAutoExpression: true,
			},
		],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (!supportsCapability(this.goveeDevice, 'segmentedColorRgb')) {
					this.log('warn', 'Device does not support segment color.');
					return;
				}

				let segArray;

				try {
					segArray = parseSegments(action.options.numofseg, this.INFO.segments);
				} catch (error) {
					this.log('warn', error.message);
					return;
				}
				for (let segId of segArray) {
					if (this.GOVEE.sku === 'H60A1' && segId === 13) {
						this.log('error', 'This device doesnt support changing the main light segment color. Try setting the device color then the other segments separately');
						return;
					} else if (segId > this.INFO.maxsegments){
						this.log('error', 'This device doesnt support that many segments: ' + segId);
						return;
					}
				}
				try {
					// Convert segment keys to match input format (e.g., "segment 1" -> 1)
					let segmentKeys = Object.keys(this.INFO.segments).map(key => parseInt(key.replace('segment ', '')));
					let color = splitRgb(action.options.segcolorrgb);
					try {
						let hex = colorsys.rgbToHex(color.r, color.g, color.b);
						await client.setSegmentColor(hex, segArray).then(() => {
							if (this.GOVEE !== client) return;

							for (let segId of segArray) {
								if (segmentKeys.includes(segId) && this.INFO.segments[`segment ${segId}`]) {
									this.INFO.segments[`segment ${segId}`].color = '(R:' + color.r + ', G:' + color.g + ', B:' + color.b + ')';
								} else {
									this.log('warn', `Segment ${segId} not found in this.INFO.segments`);
								}
							}
							this.INFO.power = 'on';
							this.INFO.snapshot = '';
							this.checkVariables();
							this.checkAllFeedbacks();
						}).catch((error) => {
							if (this.GOVEE === client) processHTTPError.call(this, error)
						});
					}
					catch(error) {
						//probably error converting to hex
						this.log('error', 'Error changing color: ' + error.toString());
					}
					if (this.config.verbose) {
						this.log('debug', `Setting color of segments ${JSON.stringify(segArray)} to (R:` + color.r + ', G:' + color.g + ', B:' + color.b + ')');
					}
				} catch (error) {this.log('error', `Failed to update segments: ${error.message}`);}
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.snapshot = {
		name: 'Snapshot',
		options: [{
			type: 'dropdown',
			label: 'Snapshot',
			id: 'snapshot',
			default: 'select',
			choices: this.SNAPSHOTS
		}],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (action.options.snapshot !== 'select') {
					// Find the matching snapshot object
					let selectedSnapshot = this.SNAPSHOTS.find(snap => snap.id == action.options.snapshot);
					if (selectedSnapshot) {
						// this.log('debug', `Snapshot Selected: ${selectedSnapshot.label} (ID: ${selectedSnapshot.id})`);
						await client.setSnapshot(selectedSnapshot.id).then(() => {
							if (this.GOVEE !== client) return;

							this.INFO.power = 'on';
							this.INFO.color = '';
							this.INFO.snapshot = selectedSnapshot.label;
							this.INFO.dynamicscene = '';
							this.INFO.diyscene = '';
							this.checkVariables();
							this.checkAllFeedbacks();
								this.log('debug', 'Setting snapshot to \'' + selectedSnapshot.label + '\'')
						}).catch((error) => {
							if (this.GOVEE === client) processHTTPError.call(this, error)
						});
					} else this.log('error', `Snapshot with ID ${action.options.snapshot} not found`);
				} else this.log('warn', 'Please select an available snapshot');
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	};


	actions.DIYScene = {
		name: 'DIY Scene',
		options: [{
			type: 'dropdown',
			label: 'Scene',
			id: 'diyscene',
			default: 'select',
			choices: this.DIY_SCENES
		}],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (action.options.diyscene !== 'select') {
					// Find the matching diyscene object
					let selectedDIYScene = this.DIY_SCENES.find(diy => diy.id == action.options.diyscene);
					if (selectedDIYScene) {
						this.log('debug', `DIY Scene Selected: ${selectedDIYScene.label} (ID: ${selectedDIYScene.id})`);
						try {
							await client.setDIYScene(selectedDIYScene.id);
						} catch (error) {
							if (this.GOVEE === client) processHTTPError.call(this, error);
							return;
						}
						if (this.GOVEE !== client) return;

						this.INFO.power = 'on';
						this.INFO.color = '';
						this.INFO.snapshot = '';
						this.INFO.dynamicscene = '';
						this.INFO.diyscene = selectedDIYScene.label;
						this.checkVariables();
						this.checkAllFeedbacks();
					} else this.log('error', `DIY Scene with ID ${action.options.diyscene} not found`);
				} else this.log('warn', 'Please select an available DIY Scene');
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.dynamicScene = {
		name: 'Dynamic Scene',
		options: [{
			type: 'dropdown',
			label: 'Scene',
			id: 'dynamicscene',
			default: 'select',
			choices: this.DYNAMIC_SCENES
		}],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}
			const client = this.GOVEE;
			const release = await client.acquireControl();
			try {
				if (this.GOVEE !== client || !this.deviceReady) return;
				if (action.options.dynamicscene !== 'select') {
					// Find the matching dynamicscene object
					let selectedDynamicScene = this.DYNAMIC_SCENES.find(dyn => dyn.id == action.options.dynamicscene);
					if (selectedDynamicScene) {
						this.log('debug', `Dynamic Scene Selected: ${selectedDynamicScene.label} (ID: ${selectedDynamicScene.id})`);
						try {
							await client.setDynamicScene({
								id: selectedDynamicScene.id,
								paramId: selectedDynamicScene.paramId
							});
						} catch (error) {
							if (this.GOVEE === client) processHTTPError.call(this, error);
							return;
						}
						if (this.GOVEE !== client) return;

						this.INFO.power = 'on';
						this.INFO.color = '';
						this.INFO.snapshot = '';
						this.INFO.dynamicscene = selectedDynamicScene.label;
						this.INFO.diyscene = '';
						this.checkVariables();
						this.checkAllFeedbacks();
					} else this.log('error', `Dynamic Scene with ID ${action.options.dynamicscene} not found`);
				} else this.log('warn', 'Please select an available Dynamic Scene');
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				release();
			}
		}
	}

	actions.refreshDevice = {
		name: 'Refresh Device',
		options: [],
		callback: async (action) => {
			if (!this.deviceReady) {
				this.log('warn', 'Device is not ready.');
				return;
			}

			const client = this.GOVEE;

			if (typeof client?.getInformation !== 'function') return;

			if (client.refreshPending) {
				this.log('debug', 'Device refresh already in progress.');
				return;
			}

			client.refreshPending = true;

			try {
				this.log('debug', 'Refreshing Device');
				await client.getInformation(true, true);

				if (this.GOVEE !== client) return;

				this.log('debug', 'Device refresh complete.');
			} catch (error) {
				if (this.GOVEE === client) processHTTPError.call(this, error);
			} finally {
				client.refreshPending = false;
			}
		}
	}

	actions.getDebugInfo = {
		name: 'Get debug',
		options: [
			{
				type: 'textinput',
				label: 'Debug Key',
				id: 'debugINFO',
				default: 'INFO',
			}
		],
		callback: async (action) => {
			const allowedKeys = [
				'INFO',
				'goveeDevice',
				'GOVEE_DEVICES',
				'SNAPSHOTS',
				'DYNAMIC_SCENES',
				'DIY_SCENES',
				'API_CALLS',
				'deviceReady'
			];

			const key = String(action.options.debugINFO || 'INFO').trim();

			if (!allowedKeys.includes(key)) {
				this.log('warn', `Debug key '${key}' is not allowed.`);
				return;
			}

			this.log('debug', `${key}: ${JSON.stringify(this[key], null, 2)}`);
		}
	};

	this.setActionDefinitions(actions);
}
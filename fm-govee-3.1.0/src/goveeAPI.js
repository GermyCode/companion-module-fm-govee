import axios from 'axios';
import { randomUUID } from 'node:crypto';

export default class GoveeLED {
	constructor(config) {
		this.apiKey = config.apiKey
		this.mac = config.mac
		this.sku = config.sku
		this.basePath = "https://openapi.api.govee.com/router/api/v1"
		this.onRequest = config.onRequest;
		this.isActive = config.isActive ?? (() => true);
		this.controlTail = Promise.resolve();
		this.controlPending = 0;
		this.controlRevision = 0;
	}

	// Reserve the next control slot. Release it in the action's finally block.
	async acquireControl() {
		const previous = this.controlTail;
		let release;
		this.controlTail = new Promise(resolve => { release = resolve; });
		this.controlPending++;
		this.controlRevision++;
		await previous;
		return () => {
			this.controlPending--;
			this.controlRevision++;
			release();
		};
	}

	async request(endpoint, reqData, method) {
		if (!this.isActive()) throw new Error('Govee connection changed.');
		const isDiscovery = endpoint === '/user/devices';

		if (!this.apiKey) throw new Error('No Govee API key provided.');

		if (!isDiscovery) {
			if (!this.mac) throw new Error('No MAC address provided.');
			if (!this.sku) throw new Error('No model provided.');
		}

		this.onRequest?.(endpoint, this.mac);

		const response = await axios({
			method: method,
			url: this.basePath + endpoint,
			timeout: 10000,
			headers: { 
				'Govee-API-Key': this.apiKey, 
				'Content-Type': 'application/json'
			},
			...(method.toLowerCase() !== 'get' && {
				data: {...reqData, requestId: randomUUID()}
			})
		});
		const body = response.data;

		if (!body || Number(body.code) !== 200) {
			const error = new Error(
				body?.msg ??
				body?.message ??
				'Invalid response from Govee'
			);

			error.status = Number(body?.code);
			throw error;
		}

		return body;
	}

	setPowerSwitch(state) {
		if (!Number.isInteger(state)) throw new Error("Power Switch State Provided is Not A Number");
		if (state < 0 || state > 1) throw new Error("Invalid Power Switch State, 0 For Off, 1 For On");
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.on_off",
					"instance": "powerSwitch",
					"value": state
				}
			}
		};

		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	setBrightness(brightnessLevel) {
		if (!Number.isInteger(brightnessLevel)) throw new Error("Brightness Level Provided is Not A Number");
		if (brightnessLevel < 1 || brightnessLevel > 100) throw new Error("Brightness Level Provided is Not From 1-100");
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.range",
					"instance": "brightness",
					"value": brightnessLevel
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	async setSegmentBrightness(brightnessLevel, segment) {
		if (!Number.isInteger(brightnessLevel)) throw new Error("Brightness Level Provided is Not A Number");
		if (brightnessLevel < 0 || brightnessLevel > 100) throw new Error("Brightness Level Provided is Not From 1-100");
		var endpoint = '/device/control';
		let thisseg = [...segment];
		if (this.sku === "H60A1" && thisseg.includes(13) && thisseg.some(id => id !== 13)) {
			const lastSeg = [13];
			thisseg = thisseg.filter(id => id !== 13);
			// do the last segment (main light) first
			var reqData1 = {
				"payload": {
					"sku": this.sku,
					"device": this.mac,
					"capability": {
						"type": "devices.capabilities.segment_color_setting",
						"instance": "segmentedBrightness",
						"value": {
							"segment": lastSeg,
							"brightness": brightnessLevel
						}
					}
				}
			};
			// now do the rest of the segments (ring)
			var reqData = {
				"payload": {
					"sku": this.sku,
					"device": this.mac,
					"capability": {
						"type": "devices.capabilities.segment_color_setting",
						"instance": "segmentedBrightness",
						"value": {
							"segment": thisseg,
							"brightness": brightnessLevel
						}
					}
				}
			};
			await this.request(endpoint, reqData1, "post");
			return await this.request(endpoint, reqData, "post");
		}
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.segment_color_setting",
					"instance": "segmentedBrightness",
					"value": {
						"segment": segment,
						"brightness": brightnessLevel
					}
				}
			}
		};
		return this.request(endpoint, reqData, "post");
	}

	setGradientToggle(toggle) {
		if (toggle) {
			toggle = 1;
		} else {
			toggle = 0
		}
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.toggle",
					"instance": "gradientToggle",
					"value": toggle
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}
	
	setColor(hexCode) {
		var regex = /^#([0-9A-F]{3}){1,2}$/i;
		if (!regex.test(hexCode)) throw new Error("Invalid Hex Color Code");
		
		function hex2rgb(hex) {
			var shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
			hex = hex.replace(shorthandRegex, function(m, r, g, b) {
				return '#' + r + r + g + g + b + b;
			});

			var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
			return result ? {
				r: parseInt(result[1], 16),
				g: parseInt(result[2], 16),
				b: parseInt(result[3], 16)
			} : null;
		}
		
		var RGBconv = hex2rgb(hexCode);
		var APIconv = ((RGBconv.r & 0xFF) << 16) | ((RGBconv.g & 0xFF) << 8) | ((RGBconv.b & 0xFF) << 0);
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.color_setting",
					"instance": "colorRgb",
					"value": APIconv
				}
			}
		};
		var endpoint = '/device/control';
		return (this.request(endpoint, reqData, "post"));
	}

	setColorTemperature(temperatureLevel) {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.color_setting",
					"instance": "colorTemperatureK",
					"value": temperatureLevel
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}
	
	setSegmentColor(hexCode, segment) {
		var regex = /^#([0-9A-F]{3}){1,2}$/i;
		if (!regex.test(hexCode)) throw new Error("Invalid Hex Color Code");
		
		function hex2rgb(hex) {
			var shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
			hex = hex.replace(shorthandRegex, function(m, r, g, b) {
				return '#' + r + r + g + g + b + b;
			});

			var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
			return result ? {
				r: parseInt(result[1], 16),
				g: parseInt(result[2], 16),
				b: parseInt(result[3], 16)
			} : null;
		}

		var RGBconv = hex2rgb(hexCode);
		var APIconv = ((RGBconv.r & 0xFF) << 16) | ((RGBconv.g & 0xFF) << 8) | ((RGBconv.b & 0xFF) << 0);

		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.segment_color_setting",
					"instance": "segmentedColorRgb",
					"value": {
						"segment": segment,
						"rgb": APIconv
					}
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	setSnapshot(snapshot) {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.dynamic_scene",
					"instance": "snapshot",
					"value": snapshot
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	getDynamicScenes() {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
			}
		};
		var endpoint = '/device/scenes';
		return this.request(endpoint, reqData, "post");
	}

	setDynamicScene(scene) {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.dynamic_scene",
					"instance": "lightScene",
					"value": scene
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	getDIYScenes() {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
			}
		};
		var endpoint = '/device/diy-scenes';
		return this.request(endpoint, reqData, "post");
	}

	setDIYScene(scene) {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac,
				"capability": {
					"type": "devices.capabilities.dynamic_scene",
					"instance": "diyScene",
					"value": scene
				}
			}
		};
		var endpoint = '/device/control';
		return this.request(endpoint, reqData, "post");
	}

	async getDevices() {
		const response = await this.request(
			'/user/devices',
			undefined,
			'get'
		);

		if (!Array.isArray(response.data)) {
			throw new Error('Invalid device list received from Govee.');
		}

		return response.data;
	}

	getState() {
		var reqData = {
			"payload": {
				"sku": this.sku,
				"device": this.mac
			}
		};
		var endpoint = `/device/state`;
		return this.request(endpoint, reqData, "post");
	}
};
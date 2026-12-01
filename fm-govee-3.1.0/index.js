import { InstanceBase, InstanceStatus } from '@companion-module/base';

import getConfigFields from './src/config.js';
import initActions from './src/actions.js';
import { initFeedbacks, checkAllFeedbacks } from './src/feedbacks.js';
import { initVariables, checkVariables } from './src/variables.js';
import initPresets from './src/presets.js';

import initConnection from './src/main.js';

export default class goveeInstance extends InstanceBase {
	constructor(internal) {
		super(internal);

		// Assign the methods from the listed files to this class
		Object.assign(this, {
			getConfigFields,
			initActions,
			checkAllFeedbacks,
			initFeedbacks,
			initVariables,
			checkVariables,
			initPresets,
			initConnection,
		});

		this.GOVEE = null;
		this.RETRY_TIMER = null;
		this.retryDelay = 30000;
		this.API_CALLS = []; //used to store the last few API calls
		this.API_INTERVAL = null; //used to track how many API calls have been made in the last minute
		this.INTERVAL = null; //used to poll the device
		
		this.GOVEE_DEVICES = [{ id: 'select', label: 'No Devices Detected. Enter your API key, click "Save", wait a moment, and then return to this config to choose a device.' },];
		this.SNAPSHOTS = [{ id: 'select', label: '(Select a Snapshot)' }];
		this.DYNAMIC_SCENES = [{ id: 'select', label: '(Select a Scene)' }];
		this.DIY_SCENES = [{ id: 'select', label: '(Select a Scene)' }];
		
		this.deviceReady = false

		this.resetDeviceInfo();
	}

	resetDeviceInfo() {
		this.INFO = {
			online: false,
			power: 'off',
			brightness: '',
			color: '',
			reported_rgb: '',
			reported_kelvin: '',
			minkelvin: '',
			maxkelvin: '',
			maxsegments: '',
			segments: {},
			gradienttoggle: false,
			snapshot: '',
			dynamicscene: '',
			diyscene: '',
			api_calls_remaining: '',
			api_calls_last_minute: 0,
			api_state_calls_last_minute: 0,
			device_mac: '',
			sku: '',
			device_name: '',
		};
	}

	recordApiCall(endpoint, mac) {
		this.API_CALLS.push({
			endpoint,
			mac,
			datetime: Date.now()
		});

		this.updateApiStats();
	}

	updateApiStats() {
		const cutoff = Date.now() - 60000;

		this.API_CALLS = this.API_CALLS.filter(call => call.datetime > cutoff);

		const mac = this.GOVEE?.mac;

		const stateCalls = this.API_CALLS.filter(call => call.endpoint === '/device/state' && call.mac === mac).length;

		this.INFO.api_calls_last_minute = this.API_CALLS.length;
		this.INFO.api_state_calls_last_minute = stateCalls;
		this.INFO.api_calls_remaining = mac ? Math.max(0, 30 - stateCalls) : '';

		this.setVariableValues({
			api_calls_remaining: this.INFO.api_calls_remaining,
			api_calls_last_minute: this.INFO.api_calls_last_minute,
			api_state_calls_last_minute: this.INFO.api_state_calls_last_minute
		});
	}

	stopRetry() {
		if (this.RETRY_TIMER !== null) {
			clearTimeout(this.RETRY_TIMER);
			this.RETRY_TIMER = null;
		}
	}

	scheduleRetry(client) {
		if (this.RETRY_TIMER !== null || this.GOVEE !== client) return;
		const delay = this.retryDelay;
		this.retryDelay = Math.min(delay * 2, 300000);
		this.RETRY_TIMER = setTimeout(() => {
			this.RETRY_TIMER = null;
			if (this.GOVEE !== client) return;
			this.updateStatus(InstanceStatus.Connecting, 'Retrying Govee connection');
			void this.initConnection();
		}, delay);
	}

	async destroy() {
		this.stopRetry();
		this.deviceReady = false;
		this.goveeDevice = null;
		this.GOVEE = null;

		if (this.INTERVAL) {
			clearInterval(this.INTERVAL);
			this.INTERVAL = null;
		}

		if (this.API_INTERVAL) {
			clearInterval(this.API_INTERVAL);
			this.API_INTERVAL = null;
		}
	}

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		this.stopRetry();
		this.retryDelay = 30000;
		config = { ...config, api_key: String(config.api_key ?? '').trim() };
		this.deviceReady = false;
		this.goveeDevice = null;
		this.GOVEE = null;

		// Stop device polling
		if (this.INTERVAL !== null) {
			clearInterval(this.INTERVAL);
			this.INTERVAL = null;
		}

		// Reset device information if the device or API key changed
		if (
			this.config?.govee_device !== config.govee_device ||
			this.config?.api_key !== config.api_key ||
			!config.api_key
		) {
			this.resetDeviceInfo();
		}

		// Reset discovery and API statistics if the API key changed
		if (this.config?.api_key !== config.api_key) {
			this.API_CALLS = [];

			this.GOVEE_DEVICES = [{ id: 'select', label: '(Select a Device)' }];
		}

		this.config = config;

		// Validate the polling interval
		const interval = Number(config.intervalAmmount);

		this.config.intervalAmmount =
			Number.isFinite(interval) && interval > 0
				? Math.max(3000, Math.round(interval))
				: 60000;

		// Reset scene lists
		this.SNAPSHOTS = [{ id: 'select', label: '(Select a Snapshot)' }];
		this.DYNAMIC_SCENES = [{ id: 'select', label: '(Select a Scene)' }];
		this.DIY_SCENES = [{ id: 'select', label: '(Select a Scene)' }];

		if (this.config.verbose) this.log('info', 'Verbose mode enabled. Log entries will contain detailed information.');

		// Always register Companion definitions
		this.initVariables();
		this.initFeedbacks();
		this.initActions();
		this.initPresets();

		this.updateApiStats();
		this.checkAllFeedbacks();
		this.checkVariables();

		// Connect only if an API key is provided
		if (this.config.api_key?.trim()) {
			this.updateStatus(InstanceStatus.Connecting, '');

			if (this.API_INTERVAL === null) {
				this.API_INTERVAL = setInterval(() => this.updateApiStats(), 1000);
			}

			await this.initConnection();
		} else {
			if (this.API_INTERVAL !== null) {
				clearInterval(this.API_INTERVAL);
				this.API_INTERVAL = null;
			}

			this.log('warn', 'Please enter your Govee API key.');

			this.updateStatus(InstanceStatus.BadConfig, 'API key required');

			this.GOVEE_DEVICES = [{id: 'select', label: 'Enter your API key and save to discover devices.'}];
		}
	}
}
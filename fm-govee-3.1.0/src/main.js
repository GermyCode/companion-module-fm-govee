import { InstanceStatus }  from '@companion-module/base';

import GoveeLED from './goveeAPI.js';

export default async function initConnection() {
	if (this.config.verbose) this.log('debug', 'Initializing Connection...');
	const apiKey = this.config.api_key;
	const discoveryClient = new GoveeLED({
		apiKey,
		mac: '',
		sku: '',
		onRequest: (endpoint, mac) => this.recordApiCall(endpoint, mac),
		isActive: () => this.GOVEE === discoveryClient
	});
	this.GOVEE = discoveryClient;
	let activeClient = discoveryClient;

	try {
		const devices = await getGoveeDevices.call(this);
		if (this.GOVEE !== discoveryClient) return;
		this.goveeDevice = devices.find(device => device.id === this.config.govee_device && device.id !== 'select') ?? null;
		if (!this.goveeDevice) {
			this.updateStatus(InstanceStatus.Connecting, devices.length > 1
				? 'Select a Govee device' : 'No Govee devices found');
			return;
		}

		this.log('debug', `Connecting to ${this.goveeDevice.label}`);
		const deviceClient = new GoveeLED({
			apiKey,
			mac: this.goveeDevice.id,
			sku: this.goveeDevice.sku,
			onRequest: (endpoint, mac) => this.recordApiCall(endpoint, mac),
			isActive: () => this.GOVEE === deviceClient
		});
		this.GOVEE = deviceClient;
		activeClient = deviceClient;
		this.updateApiStats();
		deviceClient.getInformation = (...args) => {
			if (this.GOVEE !== deviceClient) return;
			return getInformation.call(this, ...args);
		};
		await getInformation.call(this, true);
		if (this.GOVEE !== deviceClient) return;

		this.deviceReady = true;
		this.retryDelay = 30000;
		this.checkAllFeedbacks();
		this.updateStatus(InstanceStatus.Ok, 'Connection Successful');
		setupInterval.call(this);
		if (this.config.verbose) this.log('debug', 'Setup Finished!');
	} catch (error) {
		if (this.GOVEE !== activeClient) return;
		this.deviceReady = false;
		this.checkAllFeedbacks();
		const status = Number(error?.response?.status ?? error?.status);
		this.updateStatus(status === 401 || status === 403
			? InstanceStatus.AuthenticationFailure : InstanceStatus.ConnectionFailure,
			'Govee connection failed');
		processHTTPError.call(this, error);
		// Retry transient transport, server and rate-limit errors, not invalid config.
		if (status === 429 || status >= 500 || (!Number.isFinite(status) && error?.isAxiosError)) {
			this.scheduleRetry(activeClient);
		}
	}
}

function setupInterval() {
	stopInterval.call(this);

	if (this.config.intervalEnabled == true) {
		const client = this.GOVEE;
		this.INTERVAL = setInterval(() => {
			if (this.GOVEE === client && !client.controlPending) void fetchState.call(this);
		}, this.config.intervalAmmount); // default every minute
		this.log('debug', 'Starting Update Interval.');
	}
}

function stopInterval() {
	if (this.INTERVAL !== null) {
		if (this.config.verbose) this.log('debug', 'Stopping Update Interval.');
		clearInterval(this.INTERVAL);
		this.INTERVAL = null;
	}
}

async function getGoveeDevices() {
    const client = this.GOVEE;
    if (this.config.verbose) this.log('debug', 'Getting Devices...');
    const data = await client.getDevices();
    if (this.GOVEE !== client) return [];
    buildDeviceList.call(this, data);
    if (this.config.verbose) this.log('debug', `Devices Fetched: ${this.GOVEE_DEVICES.length - 1}`);
    return this.GOVEE_DEVICES;
}

function buildDeviceList(data) {
	if (this.config.verbose) this.log('debug', 'Building Device List...');

	if (!Array.isArray(data)) throw new Error('Invalid device list received from Govee');

	let devices = [];

	let selectDeviceObj = {};
	selectDeviceObj.id = 'select';
	selectDeviceObj.label = '(Select a Device)';
	devices.push(selectDeviceObj);

	for (let i = 0; i < data.length; i++) {
		if (!data[i]?.device || !data[i]?.sku) continue;
		let deviceObj = { ...data[i] };
		deviceObj.id = data[i].device;
		deviceObj.label = `${data[i].deviceName} (${data[i].sku})`;
		deviceObj.sku = data[i].sku;

		devices.push(deviceObj);
	}
	this.GOVEE_DEVICES = devices;
}

async function getInformation(throwOnError = false, refreshCapabilities = false) {
	// Get all information from Device
	const client = this.GOVEE;
	if (!client || !this.goveeDevice) return;

	if (refreshCapabilities) {
		const devices = await getGoveeDevices.call(this);

		if (this.GOVEE !== client) return;

		const device = devices.find(device => device.id === client.mac);

		if (!device) throw new Error('Selected device no longer exists in the device list.');

		this.goveeDevice = device;
	}

	await fetchState.call(this, throwOnError);
	if (this.GOVEE !== client) return;

	if (this.config.verbose) this.log('debug', 'Getting information...');

	// Loop through capabilities to find kelvin info and maxsegments
	let minkelvin;
	let maxkelvin;
	let maxsegments;

	for (const capability of Array.isArray(this.goveeDevice.capabilities) ? this.goveeDevice.capabilities : []) {
		if (!capability) continue;
		// getting kelvin info
		if (capability.instance === "colorTemperatureK") {
			minkelvin = capability.parameters?.range?.min;
			maxkelvin = capability.parameters?.range?.max;
		}
		// getting the maxsegments
		else if (capability.type === "devices.capabilities.segment_color_setting") {
			for (const field of Array.isArray(capability.parameters?.fields) ? capability.parameters.fields : []) {
				if (!field) continue;
				if (field.fieldName === "segment" && Number.isInteger(field.elementRange?.max)) maxsegments = Math.max(maxsegments ?? 0, field.elementRange.max);
			}
		}
	}
	
	// thing with the H60A1 where it has more segments than the api allows
	// also it shows 12 segments instead of 13, 13 being the main light
	if (this.goveeDevice.sku === 'H60A1' && Number.isInteger(maxsegments)) {
		maxsegments += 1;
	}
	
	this.INFO.maxsegments = maxsegments ?? '';
	this.INFO.minkelvin = minkelvin ?? '';
	this.INFO.maxkelvin = maxkelvin ?? '';
	
	// store to variables
	this.INFO.device_mac = this.goveeDevice.device;
	this.INFO.sku = this.goveeDevice.sku;
	this.INFO.device_name = this.goveeDevice.deviceName ?? '';

	this.checkVariables();
	
	const previousSegments = this.INFO.segments;
	const segments = {};

	if (Number.isInteger(maxsegments) && maxsegments >= 0) {
		for (let i = 0; i <= maxsegments; i++) {
			const key = `segment ${i}`;

			segments[key] = previousSegments[key] ?? {
				brightness: '',
				color: ''
			};
		}
	}

	this.INFO.segments = segments;

	this.SNAPSHOTS = [{ id: 'select', label: '(Select a Snapshot)' }];

	// Loop through capabilities to find snapshots
	for (const capability of Array.isArray(this.goveeDevice.capabilities) ? this.goveeDevice.capabilities : []) {
		if (!capability) continue;
		if (capability.instance === "snapshot") {
			if (capability.parameters?.options?.length > 0) { // atleast 1 snapshot needed
				this.SNAPSHOTS = buildSnapDIYList(capability);
			}
		}
	}

	// get the diy scenes
	// have to do it here since its a different api endpoint
	await client.getDIYScenes().then((data) => {
    	if (this.GOVEE !== client) return;
		const capabilities = data?.payload?.capabilities;
		if (!Array.isArray(capabilities)) throw new Error('Invalid DIY scene list received from Govee.');
		const scene = capabilities.find(capability => capability?.instance === 'diyScene') ?? capabilities.find(capability => Array.isArray(capability?.parameters?.options));
		this.DIY_SCENES = buildSnapDIYList(scene);
	}).catch((error) => {
		if (this.GOVEE === client) processHTTPError.call(this, error);
	});

	if (this.GOVEE !== client) return;

	// get the dynamic scenes
	// also have to do it here since its a different api endpoint
	await client.getDynamicScenes().then((data) => {
		if (this.GOVEE !== client) return;
		const capabilities = data?.payload?.capabilities;
		if (!Array.isArray(capabilities)) throw new Error('Invalid dynamic scene list received from Govee.');
		this.DYNAMIC_SCENES = buildDynamicSceneList(capabilities.find(capability => capability?.instance === 'lightScene'));
	}).catch((error) => {
		if (this.GOVEE === client) processHTTPError.call(this, error)
	});

	if (this.GOVEE !== client) return;

	// reinitialize the actions with the updated info
	this.initActions();
}

function buildSnapDIYList(data) {
    const scenes = [{ id: 'select', label: '(Select a Scene)' }];

    for (const scene of Array.isArray(data?.parameters?.options) ? data.parameters.options : []) {
        if (scene?.value == null || typeof scene.name !== 'string') continue;
        scenes.push({id: scene.value, label: scene.name});
    }
    return scenes;
}

function buildDynamicSceneList(data) {
    const scenes = [];

    for (const scene of Array.isArray(data?.parameters?.options) ? data.parameters.options : []) {
        if (scene?.value?.id == null || typeof scene.name !== 'string') continue;
        scenes.push({ id: scene.value.id, paramId: scene.value.paramId, label: scene.name});
    }
    scenes.sort((a, b) => a.label.localeCompare(b.label));
    return [{ id: 'select', label: '(Select a Scene)' }, ...scenes];
}

async function fetchState(throwOnError = false) {
	let self = this;

	const client = self.GOVEE;

	if (!client?.mac) return;

	if (client.stateRequestPending) {
		try {
			await client.stateRequestPending;
		} catch (error) {
			if (throwOnError && self.GOVEE === client) throw error;
		}
		return;
	}

	if (self.config.verbose) self.log('debug', 'Getting current state...');

	// get the states and do things with it
	const revision = client.controlRevision;
	const pending = client.getState().then((data) => {
    	if (self.GOVEE !== client) return;

		if (self.config.verbose) self.log('debug', 'RAW DEVICE STATE:\n' + JSON.stringify(data.payload, null, 2));

		if (!Array.isArray(data?.payload?.capabilities)) throw new Error('Invalid device state received from Govee.');
		// Do not overwrite a command with a state response started before/during it.
		if (client.controlPending || client.controlRevision !== revision) return;
		self.INFO.reported_rgb = '';
		self.INFO.reported_kelvin = '';

		for (const capability of data.payload.capabilities) {
			const instance = capability?.instance;
			const value = capability?.state?.value;

			if (!instance || value === undefined || value === null || value === '') continue;

			switch (instance) {
				case 'online':
					if ([1, '1', true].includes(value)) self.INFO.online = true;
					else if ([0, '0', false].includes(value)) self.INFO.online = false;
					continue;
				case 'powerSwitch':
					if ([1, '1', true].includes(value)) self.INFO.power = 'on';
					else if ([0, '0', false].includes(value)) self.INFO.power = 'off';
					continue;
				case 'gradientToggle': // gradienttoggle
					if ([1, '1', true].includes(value)) self.INFO.gradienttoggle = true;
					else if ([0, '0', false].includes(value)) self.INFO.gradienttoggle = false;
					continue;
				case 'brightness': // brightness
					if ((typeof value === 'number' || typeof value === 'string') && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100) self.INFO.brightness = Number(value);
					continue;
				case 'segmentedBrightness':
					// no need to do stuff because the api doesnt show anything with it
					continue;
				case 'segmentedColorRgb':
					// no need to do stuff because the api doesnt show anything with it
					continue;
				case 'colorRgb': {
					const rgb = Number(value);
					if ((typeof value === 'number' || typeof value === 'string') && Number.isInteger(rgb) && rgb >= 0 && rgb <= 0xffffff) {
						self.INFO.reported_rgb = `(R:${(rgb >> 16) & 255}, G:${(rgb >> 8) & 255}, B:${rgb & 255})`;
					}
					continue;
				}
				case 'colorTemperatureK': {
					const kelvin = Number(value);
					if (Number.isInteger(kelvin) && kelvin > 0) self.INFO.reported_kelvin = kelvin;
					continue;
				}
				case 'lightScene':
					// do stuff | TODO
					continue;
				case 'musicMode':
					// do stuff | TODO
					continue;
				case 'diyScene':
					// do stuff | TODO
					continue;
				case 'snapshot':
					// do stuff | TODO
					continue;
				case 'mainLightToggle':
					// do stuff | TODO
					continue;
				case 'backgroundLightToggle':
					// do stuff | TODO
					continue;
				default:
					if (self.config.verbose) self.log('debug', `State: Unhandled capability ${instance}`);
					continue;
			}
		}
		if (self.config.verbose) {
			self.log(
				'debug',
				'Device info:\n' +
				JSON.stringify(self.INFO, null, 2)
			);
		}
		self.checkAllFeedbacks();
		self.checkVariables();
	});

	client.stateRequestPending = pending;

	try {
		await pending;
		if (self.GOVEE === client && self.deviceReady && client.pollFailed) {
			client.pollFailed = false;
			self.updateStatus(InstanceStatus.Ok, 'Connection Successful');
		}
	} catch (error) {
		if (self.GOVEE !== client) return;

		if (throwOnError) throw error;

		if (!client.pollFailed) {
			client.pollFailed = true;
			self.updateStatus(InstanceStatus.ConnectionFailure, 'Govee state request failed');
		}
		processHTTPError.call(self, error);
	} finally {
		client.stateRequestPending = null;
	}
}

export function processHTTPError(error) {
	const status = Number(error?.response?.status ?? error?.status);
    const rawMessage = error?.response?.data?.msg ??
		error?.response?.data?.message ?? error?.message ?? 'Unknown error';
	const apiKey = this.config?.api_key;
	const message = apiKey ? String(rawMessage).split(apiKey).join('[REDACTED]') : String(rawMessage);

	switch (status) {
		case 400:
            this.log('error', `Bad Request: ${message}`);
            break;
        case 401:
            this.log('error', 'Invalid or unauthorized Govee API key.');
            break;
        case 403:
            this.log('error', `Access denied: ${message}`);
            break;
        case 404:
            this.log('error', `Not found: ${message}`);
            break;
        case 429:
            this.log('warn', 'Govee API rate limit reached.');
            break;
		default:
            if (error?.code === 'ECONNABORTED' ||
                error?.code === 'ETIMEDOUT') {
                this.log('error', 'Govee API request timed out.');
            } else {
                this.log('error', `Govee API error: ${message}`);
            }
            break;
	}
}
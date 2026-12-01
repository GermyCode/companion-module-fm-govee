export function initVariables() {
	let self = this;

	self.setVariableDefinitions({
		device_mac: { name: 'MAC Address' },
		sku: { name: 'Model' },
		device_name: { name: 'Device Name' },

		online: { name: 'Online' },
		power: { name: 'Last Set Power State' },
		brightness: { name: 'Last Set Brightness' },
		color: { name: 'Last Set Color' },
		reported_rgb: { name: 'API Reported RGB Color' },
		reported_kelvin: { name: 'API Reported Color Temperature (K)' },
		minkelvin: { name: 'Min Kelvin Temperature' },
		maxkelvin: { name: 'Max Kelvin Temperature' },
		maxsegments: { name: 'Max Number of Segments' },
		snapshot: { name: 'Current Snapshot' },
		dynamicscene: { name: 'Current Dynamic Scene' },
		diyscene: { name: 'Current DIY Scene' },

		api_calls_remaining: { name: 'Estimated State Requests Remaining (Local)' },
		api_calls_last_minute: { name: 'API Requests in Last Minute (Local)' },
		api_state_calls_last_minute: { name: 'Device State Requests in Last Minute (Local)' }
	})
}

export function checkVariables() {
	let self = this;

	try {
		let variableObj = {};

		variableObj.device_mac = self.INFO.device_mac;
		variableObj.sku = self.INFO.sku;
		variableObj.device_name = self.INFO.device_name;

		variableObj.online = self.INFO.online;
		variableObj.power = self.INFO.power;
		variableObj.brightness = self.INFO.brightness;
		variableObj.color = self.INFO.color;
		variableObj.reported_rgb = self.INFO.reported_rgb;
		variableObj.reported_kelvin = self.INFO.reported_kelvin;
		variableObj.minkelvin = self.INFO.minkelvin;
		variableObj.maxkelvin = self.INFO.maxkelvin;
		variableObj.maxsegments = self.INFO.maxsegments;
		variableObj.snapshot = self.INFO.snapshot;
		variableObj.dynamicscene = self.INFO.dynamicscene;
		variableObj.diyscene = self.INFO.diyscene;

		variableObj.api_calls_remaining = self.INFO.api_calls_remaining
		variableObj.api_calls_last_minute = self.INFO.api_calls_last_minute;
		variableObj.api_state_calls_last_minute = self.INFO.api_state_calls_last_minute;

		self.setVariableValues(variableObj);
	}
	catch(error) {
		self.log('error', 'Error setting variables: ' + error);
	}
}

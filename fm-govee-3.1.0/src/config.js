export default function	getConfigFields() {
	return [
		{
			type: 'static-text',
			id: 'info',
			width: 12,
			label: 'Information',
			value: 'This module controls Govee lights. See the HELP file for more information and how to get started.',
		},
		{
			type: 'textinput',
			id: 'api_key',
			label: 'Govee API Key',
			width: 12,
			default: '',
		},
		{
			type: 'dropdown',
			id: 'govee_device',
			label: 'Govee Device (Auto Detected)',
			width: 12,
			default: 'select',
    		choices: this.GOVEE_DEVICES.map(({ id, label }) => ({ id, label })),
		},
		{
			type: 'checkbox',
			id: 'intervalEnabled',
			label: 'Enable Update Interval (Periodically request new information from the device)',
			width: 12,
			default: false
		},
		{
			type: 'number',
			id: 'intervalAmmount',
			label: 'How frequently to request data in ms. Default 60000ms = 1 minute. Minimum 3000ms',
			width: 12,
			min: 3000,
			default: 60000,
			isVisibleExpression: '$(options:intervalEnabled) === true'
		},
		{
			type: 'static-text',
			id: 'info2',
			label: 'Verbose Logging',
			width: 12,
			value: `
				<div class="alert alert-info">
					Enabling this option will put more detail in the log, which can be useful for troubleshooting purposes.
				</div>
			`
		},
		{
			type: 'checkbox',
			id: 'verbose',
			label: 'Enable Verbose Logging',
			default: false,
			width: 12
		},
	]
}
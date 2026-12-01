import { combineRgb } from '@companion-module/base';

const FONT_SCALE = 1.5;

export default function initPresets() {
	const presets = {};

	const  gradientPNG = 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAAXNSR0IB2cksfwAAAAlwSFlzAAALEwAACxMBAJqcGAAAAX1QTFRFAAD+AAP7AAf3AAvzAA/vABPrABfnABvjAB/fACPbACfXACvTAC/PADPLADfHADvDAD+/AEO7AEe3AEuzAE+vAFOrAFenAFujAF+fAGObAGeXAGuTAG+PAHOLAHeHAHuDAH9/AIJ8AIZ4AIp0AI5wAJJsAJZoAJpkAJ5gAKJcAKZYAKpUAK5QALJMALZIALpEAL5AAMI8AMY4AMo0AM4wANIsANYoANokAN4gAOIcAOYYAOoUAO4QAPIMAPYIAPoEAwD7BwD3CwDzDwDvEwDrFwDnGwDjHwDfIwDbJwDXKwDTLwDPMwDLNwDHOwDDPwC/QwC7RwC3SwCzTwCvUwCrVwCnWwCjXwCfYwCbZwCXawCTbwCPcwCLdwCHewCDfwB/gwB7hwB3iwBzjwBvkwBrlwBnmwBjnwBfowBbpwBXqwBTrwBPswBLtwBHuwBDvwA/wwA7xwA3ywAzzwAv0wAr1wAn2wAj3wAf4wAb5wAX6wAT7wAP8wAL9wAH+wADn2Q8QQAAASBJREFUeJylzAVWQlEUBVD/zCwsBGwFpLHFllTH9md2WPaPF/e+swewo4WItBiTwRLIYRnksAJyWAU5FEAOayCHdZDDBshhE+SwBXIoghy2QQ4lkEMZ5FABOeyAHHazgXbYywXKYT8f6IYDQ6AaDk2BZjgyBorh2BzIhxNLIB6qtkA61KyBcKjbA9lw6ghEQ8MVSIamMxAMLXfgH9qewDt0fIFv6HoDz9DzB+6hLwicw5kkcA3nosAxXMgC+3ApDKzDlTSwDdfiwDLcyAPzcKsIjMNAE5iGO1VgGO51QX54UAa54VEbZIcndZAZnvVBengJCFLDa0iQHIZBQWIYhQX/wzgw+BsmocHvMA0OfoZZePA9vBHB1/DOBJ/DBxUgngOv5OiKJ52ngwAAAABJRU5ErkJggg=='

	// Define colors
	const white = combineRgb(255, 255, 255);
	const black = combineRgb(0, 0, 0);
	const red = combineRgb(255, 0, 0);
	const dark_red = combineRgb(128, 0, 0);
	const green = combineRgb(0, 255, 0);
	const dark_green = combineRgb(0, 128, 0);
	const blue = combineRgb(0, 0, 255);

	// ##############
	// #### Main ####
	// ##############

	presets['power_on'] = {
		type: 'simple',
		name: 'Power On',
		notes: 'Powers On The Device',
		style: {
			text: 'Power\nOn',
			size: 18 / FONT_SCALE,
			color: white,
			bgcolor: black,
    		alignment: 'center:center',
		},
		steps: [
			{
				down: [
					{
						actionId: 'power',
						options: {
							use_textinput: false,
							power_dropdown: 'on'
						}
					}
				],
				up: []
			}
		],
		feedbacks: [
			{
				feedbackId: 'powerState',
				options: {
					option: 'on',
				},
				style: {
					bgcolor: 0x003300,
					color: white,
				},
			},
		]
	}
	presets['power_off'] = {
		type: 'simple',
		name: 'Power Off',
		notes: 'Powers Off The Device',
		style: {
			text: 'Power\nOff',
			size: 18 / FONT_SCALE,
			color: white,
			bgcolor: black
		},
		steps: [
			{
				down: [
					{
						actionId: 'power',
						options: {
							use_textinput: false,
							power_dropdown: 'off'
						}
					}
				],
				up: []
			}
		],
		feedbacks: [
			{
				feedbackId: 'powerState',
				options: {
					option: 'off',
				},
				style: {
					bgcolor: 0x330000,
					color: white,
				},
			},
		]
	}
	presets['power_toggle'] = {
		type: 'simple',
		name: 'Power Toggle',
		notes: 'Power Toggles The Device. On -> Off, Off -> On',
		style: {
			text: 'Power\nToggle',
			size: 18 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'power',
						options: {
							use_textinput: false,
							power_dropdown: 'toggle'
						},
					},
				],
				up: [],
			},
		],
		feedbacks: [
			{
				feedbackId: 'powerState',
				options: {
					option: 'on',
				},
				style: {
					bgcolor: 0x003300,
					color: white,
				},
			},
			{
				feedbackId: 'powerState',
				options: {
					option: 'off',
				},
				style: {
					bgcolor: 0x330000,
					color: white,
				},
			},
		]
	}

	presets['brightness_100'] = {
		type: 'simple',
		name: 'Brightness_100',
		notes: 'Sets Brightness to 100',
		style: {
			text: 'Set to\n100',
			size: 20 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeBrightness',
						options: {
							brightness: 100,
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['brightness_50'] = {
		type: 'simple',
		name: 'Brightness_50',
		notes: 'Sets Brightness to 50',
		style: {
			text: 'Set to\n50',
			size: 20 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeBrightness',
						options: {
							brightness: 50,
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['brightness_20'] = {
		type: 'simple',
		name: 'Brightness_20',
		notes: 'Sets Brightness to 20',
		style: {
			text: 'Set to\n20',
			size: 20 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeBrightness',
						options: {
							brightness: 20,
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['brightness_0'] = {
		type: 'simple',
		name: 'Brightness_0',
		notes: 'Sets Brightness to 0',
		style: {
			text: 'Set to\n0',
			size: 20 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeBrightness',
						options: {
							brightness: 0,
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	presets['snapshot'] = {
		type: 'simple',
		name: 'snapshot',
		notes: 'Recalls A Snapshot',
		style: {
			text: 'Set\nSnapshot',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'snapshot',
						options: {
							snapshot: 'select',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['dynamic_scene'] = {
		type: 'simple',
		name: 'dynamicScene',
		notes: 'Recalls A Dynamic Scene',
		style: {
			text: 'Dynamic\nScene',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'dynamicScene',
						options: {
							dynamicscene: 'select',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['diy_scene'] = {
		type: 'simple',
		name: 'diyScene',
		notes: 'Recalls A DIY Scene',
		style: {
			text: 'DIY\nScene',
			size: 20 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'DIYScene',
						options: {
							diyscene: 'select',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	presets['gradient_on'] = {
		type: 'simple',
		name: 'gradientOn',
		notes: 'Placeholder',
		style: {
			text: 'Gradient\nOn',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'gradientToggle',
						options: {
							gradienttoggle: 'on',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: [
			{
				feedbackId: 'gradientState',
				options: {
					option: 'on',
				},
				style: {
					bgcolor: black,
					color: white,
					png64: gradientPNG,
				},
			},
		]
	}
	presets['gradient_off'] = {
		type: 'simple',
		name: 'gradientOff',
		notes: 'Placeholder',
		style: {
			text: 'Gradient\nOff',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'gradientToggle',
						options: {
							gradienttoggle: 'off',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: [
			{
				feedbackId: 'gradientState',
				options: {
					option: 'off',
				},
				style: {
					bgcolor: black,
					color: white,
					png64: gradientPNG,
				},
			},
		]
	}
	presets['gradient_toggle'] = {
		type: 'simple',
		name: 'gradientToggle',
		notes: 'Placeholder',
		style: {
			text: 'Gradient\nToggle',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'gradientToggle',
						options: {
							gradienttoggle: 'toggle',
						},
					},
				],
				up: [],
			},
		],
		feedbacks: [
			{
				feedbackId: 'gradientState',
				options: {
					option: 'on',
				},
				style: {
					bgcolor: black,
					color: white,
					png64: gradientPNG,
				},
			},
		]
	}

	presets['color_red'] = {
		type: 'simple',
		name: 'colorRed',
		notes: 'Placeholder',
		style: {
			text: '',
			size: '',
			color: white,
			bgcolor: red,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'rgb',
							colorrgb: red,
							colorkelvin: 3000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_green'] = {
		type: 'simple',
		name: 'colorGreen',
		notes: 'Placeholder',
		style: {
			text: '',
			size: '',
			color: white,
			bgcolor: green,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'rgb',
							colorrgb: green,
							colorkelvin: 3000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_blue'] = {
		type: 'simple',
		name: 'colorBlue',
		notes: 'Placeholder',
		style: {
			text: '',
			size: '',
			color: white,
			bgcolor: blue,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'rgb',
							colorrgb: blue,
							colorkelvin: 3000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_white'] = {
		type: 'simple',
		name: 'colorWhite',
		notes: 'Placeholder',
		style: {
			text: '',
			size: '',
			color: white,
			bgcolor: white,
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'rgb',
							colorrgb: white,
							colorkelvin: 3000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	presets['color_2000K'] = {
		type: 'simple',
		name: 'color2000K',
		notes: 'Placeholder',
		style: {
			text: '2000',
			size: 20 / FONT_SCALE,
			color: black,
			bgcolor: combineRgb(255, 137, 27),
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'kelvin',
							colorrgb: white,
							colorkelvin: 2000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_3700K'] = {
		type: 'simple',
		name: 'color3700K',
		notes: 'Placeholder',
		style: {
			text: '3700',
			size: 20 / FONT_SCALE,
			color: black,
			bgcolor: combineRgb(255, 201, 148),
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'kelvin',
							colorrgb: white,
							colorkelvin: 3700
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_5500K'] = {
		type: 'simple',
		name: 'color5500K',
		notes: 'Placeholder',
		style: {
			text: '5500',
			size: 20 / FONT_SCALE,
			color: black,
			bgcolor: combineRgb(255, 236, 224),
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'kelvin',
							colorrgb: white,
							colorkelvin: 5500
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_7200K'] = {
		type: 'simple',
		name: 'color7200K',
		notes: 'Placeholder',
		style: {
			text: '7200',
			size: 20 / FONT_SCALE,
			color: black,
			bgcolor: combineRgb(240, 241, 255),
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'kelvin',
							colorrgb: white,
							colorkelvin: 7200
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['color_9000K'] = {
		type: 'simple',
		name: 'color9000K',
		notes: 'Placeholder',
		style: {
			text: '9000',
			size: 20 / FONT_SCALE,
			color: black,
			bgcolor: combineRgb(214, 225, 255),
		},
		steps: [
			{
				down: [
					{
						actionId: 'changeColor',
						options: {
							colortype: 'kelvin',
							colorrgb: white,
							colorkelvin: 9000
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	presets['segment_brightness'] = {
		type: 'simple',
		name: 'segmentBrightness',
		notes: 'Placeholder',
		style: {
			text: 'Segment\\n[0,1,2]\\nto 100',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'segmentBrightness',
						options: {
							numofseg: '0,1,2',
							segbrightness: 100
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['segment_color_red'] = {
		type: 'simple',
		name: 'segmentColorRed',
		notes: 'Placeholder',
		style: {
			text: 'Segment\\n[0,1,2]\\nto red',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: dark_red,
		},
		steps: [
			{
				down: [
					{
						actionId: 'segmentColor',
						options: {
							numofseg: '0,1,2',
							segcolorrgb: red
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}
	presets['segment_color_green'] = {
		type: 'simple',
		name: 'segmentColorGreen',
		notes: 'Placeholder',
		style: {
			text: 'Segment\\n[3,4,5]\\nto green',
			size: 16 / FONT_SCALE,
			color: white,
			bgcolor: dark_green,
		},
		steps: [
			{
				down: [
					{
						actionId: 'segmentColor',
						options: {
							numofseg: '3,4,5',
							segcolorrgb: green
						},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	// ###############
	// #### Other ####
	// ###############

	presets['refreshDevice'] = {
		type: 'simple',
		name: 'refreshDevice',
		notes: 'Placeholder',
		style: {
			text: 'Refresh\nDevice',
			size: 18 / FONT_SCALE,
			color: white,
			bgcolor: black,
		},
		steps: [
			{
				down: [
					{
						actionId: 'refreshDevice',
						options: {},
					},
				],
				up: [],
			},
		],
		feedbacks: []
	}

	const structure = [
		{
			id: 'Main',
			name: 'Main',
			definitions: [
				'power_on',
				'power_off',
				'power_toggle',
				'brightness_100',
				'brightness_50',
				'brightness_20',
				'brightness_0',
				'snapshot',
				'dynamic_scene',
				'diy_scene',
				'gradient_on',
				'gradient_off',
				'gradient_toggle',
				'color_red',
				'color_green',
				'color_blue',
				'color_white',
				'color_2000K',
				'color_3700K',
				'color_5500K',
				'color_7200K',
				'color_9000K',
				'segment_brightness',
				'segment_color_red',
				'segment_color_green'
			]
		},
		{
			id: 'other',
			name: 'Other',
			definitions: [
				'refreshDevice'
			]
		}
	]

	this.setPresetDefinitions(structure, presets);
}
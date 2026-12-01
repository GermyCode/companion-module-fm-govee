# FM Govee Lights

This is an updated module of [Repository](https://github.com/bitfocus/companion-module-govee-lights). As it has been outdated with a newer API

This modules repository can be found [Here](https://github.com/GermyCode/companion-module-fm-govee)

This module controls most, if not all, H series Govee lights. [Supported Product Models](https://developer.govee.com/docs/support-product-model)

## To Get Started

In order to control the lights over the network (i.e. with Companion), first you will need to apply for an API key. This can be done through the Govee Home App → Profile → Settings → Apply for API Key.

You will also need to add and configure them via the Govee Home App as well. AKA add them to your profile and connect them to the internet.

Once you have your API key and the device configured, enter the API key into the module config, click "Save", exit the config and repoen the config to refresh the device list. The module will auto-detect the Govee devices added to your profile.

Verbose mode - Can be enabled for more detaled logs, for debug and troubleshooting

Update Interval - Periodically get information from the device at the specified interval

*Note:* The cloud API has endpoint-specific rate limits. State polling has a minimum interval of 3000 ms (default 60000 ms). The API counters are local rolling 60-second estimates, not account-wide quota reports. Commands are not automatically throttled or retried. See the [Govee API documentation](https://developer.govee.com/reference/get-devices-status) for limits.

For snapshots and scenes, you have to make them in the govee app first then they will show up here to use.

### Actions

* Turn device on, off, toggle
* Change device brightness
* Change device color, RGB and kelvin temperatures (if supported)

-- Segments --

* Change segment brightness
* Change segment color, RGB (kelvin is not supproted by segments as far as I know)
* Gradient toggle to make a gradient between segments

-- Scenes --

* Change Snapshots
* Change scenes, dynamic and DIY

-- Other --

* Refresh device to get new snapshots or scenes, or just to refresh device info
* Get debug info, for debugging purposes, use only if you know what you are doing

### Segment Control

* To specify what segments you want to change, use this formatting: 0,1,2. They dont need to be consecutive. To change specific segments 0,1,6,10 or just 3 to change one segment

### Variables

* Device mac
* Device model
* Device user defined name
* Last set power state
* Last set brightness level
* Last set color (unchanged: last successful module color command)
* API-reported RGB and Kelvin values (may both be present; neither implies an active color mode)
* Local API request counters
* Min and Max kelvin color temperatures
* Max number of segments
* Current snapshot
* Current dynamic and DIY scenes

### Feedbacks

* Last set power state
* Segment gradient toggle state

### Presets

* General premade buttons to help with the initial page setup, or just to learn about the features

## Updates

## V3.1.0

* Cloud-only configuration; removed unfinished LAN settings.
* Fixed initial device discovery, configuration lifecycle, preset/action validation, stale requests and polling cleanup.
* Centralized HTTP handling, unique request IDs, timeouts and response validation.
* Improved scene discovery/recall, segment validation, H60A1 main/ring brightness handling and Refresh Device.
* Added local rolling request counters and separate API-reported RGB/Kelvin variables without changing the existing last-set color variable.
* Serialized control actions per connection; stale polls cannot overwrite commands. Transient initialization failures retry with 30-second to 5-minute backoff. Polling remains opt-in; no control retries or quota throttling.
* Preserved existing action, option, variable, feedback, preset and configuration IDs.

## V3.0.0

* Updated to Companion API V2.0
* added variable input to the power and brightness actions
* and a little clean up

## V2.1.1

* Removed the manual mac address input, because if the api can't find the device, then manually inputting the mac wouldn't do anything as the API doesn't recognize it
* Improved verbose logs to actually show what the module is doing

## V2.1.0

* Added segment controls
* Added Snapshot, Dynamic and DIY scene recall

## V1.1.1

* Initial update with newer API and added 'basic' features

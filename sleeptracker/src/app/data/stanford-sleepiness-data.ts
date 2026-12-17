/* from the Stanford Sleepiness Scale */
/* https://web.stanford.edu/~dement/sss.html */

import { SleepData } from './sleep-data';

export class StanfordSleepinessData extends SleepData {
	public static ScaleValues = [undefined,//Sleepiness scale starts at 1
	'Feeling active, vital, alert, or wide awake', //1
	'Functioning at high levels, but not at peak; able to concentrate', //2
	'Awake, but relaxed; responsive but not fully alert', //3
	'Somewhat foggy, let down', //4
	'Foggy; losing interest in remaining awake; slowed down', //5
	'Sleepy, woozy, fighting sleep; prefer to lie down', //6
	'No longer fighting sleep, sleep onset soon; having dream-like thoughts']; //7

	public static ShortLabels = [undefined, 'Wide awake', 'Sharp', 'Relaxed', 'A bit foggy', 'Foggy', 'Sleepy', 'Drifting off'];

	public static ContextTags = ['Just woke up', 'After coffee', 'After a meal', 'After exercise', 'After a nap', 'At work', 'Studying', 'Driving'];

	override readonly type = 'sleepiness' as const;
	private _loggedValue:number;
	tags:string[];
	note:string;

	constructor(loggedValue:number, loggedAt:Date = new Date(), tags:string[] = [], note:string = '') {
		super();
		this._loggedValue = loggedValue;
		this.loggedAt = loggedAt;
		this.tags = tags;
		this.note = note;
	}

	get loggedValue():number { return this._loggedValue; }

	set loggedValue(value:number) {
		if (Number.isInteger(value) && value >= 1 && value <= 7) {
			this._loggedValue = value;
		}
	}

	get shortLabel():string {
		return StanfordSleepinessData.ShortLabels[this._loggedValue] ?? '';
	}

	get description():string {
		return StanfordSleepinessData.ScaleValues[this._loggedValue] ?? '';
	}

	override summaryString():string {
		return this._loggedValue + ": " + StanfordSleepinessData.ScaleValues[this._loggedValue];
	}

	timeString():string {
		return this.loggedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
	}

	override toJSON():any {
		return { ...super.toJSON(), loggedValue: this._loggedValue, tags: this.tags, note: this.note };
	}

	static fromJSON(json:any):StanfordSleepinessData {
		const entry = new StanfordSleepinessData(json.loggedValue, new Date(json.loggedAt), json.tags ?? [], json.note ?? '');
		entry.id = json.id;
		return entry;
	}
}

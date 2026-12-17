import { SleepData } from './sleep-data';

export const QUALITY_LABELS = ['', 'Awful', 'Poor', 'Okay', 'Good', 'Great'];

export class OvernightSleepData extends SleepData {
	override readonly type = 'overnight' as const;
	private _sleepStart:Date;
	private _sleepEnd:Date;
	quality:number;
	note:string;

	constructor(sleepStart:Date, sleepEnd:Date, quality:number = 0, note:string = '') {
		super();
		this._sleepStart = sleepStart;
		this._sleepEnd = sleepEnd;
		this.quality = quality;
		this.note = note;
	}

	get sleepStart():Date { return this._sleepStart; }
	get sleepEnd():Date { return this._sleepEnd; }

	setTimes(sleepStart:Date, sleepEnd:Date) {
		this._sleepStart = sleepStart;
		this._sleepEnd = sleepEnd;
	}

	get durationMinutes():number {
		return Math.max(0, Math.round((this._sleepEnd.getTime() - this._sleepStart.getTime()) / 60000));
	}

	get durationHours():number {
		return this.durationMinutes / 60;
	}

	override get sortTime():Date {
		return this._sleepEnd;
	}

	durationString():string {
		return OvernightSleepData.formatMinutes(this.durationMinutes);
	}

	override summaryString():string {
		var difference_ms = this._sleepEnd.getTime() - this._sleepStart.getTime();
		// Convert to hours and minutes
		return Math.floor(difference_ms / (1000*60*60)) + " hours, " + Math.floor(difference_ms / (1000*60) % 60) + " minutes.";
	}

	override dateString():string {
		return "Night of " + this._sleepStart.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
	}

	static formatMinutes(minutes:number):string {
		const h = Math.floor(minutes / 60);
		const m = Math.round(minutes % 60);
		return h > 0 ? `${h}h ${m.toString().padStart(2, '0')}m` : `${m}m`;
	}

	override toJSON():any {
		return {
			...super.toJSON(),
			sleepStart: this._sleepStart.toISOString(),
			sleepEnd: this._sleepEnd.toISOString(),
			quality: this.quality,
			note: this.note,
		};
	}

	static fromJSON(json:any):OvernightSleepData {
		const entry = new OvernightSleepData(new Date(json.sleepStart), new Date(json.sleepEnd), json.quality ?? 0, json.note ?? '');
		entry.id = json.id;
		entry.loggedAt = new Date(json.loggedAt);
		return entry;
	}
}

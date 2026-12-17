import { nanoid } from 'nanoid';

export type SleepDataType = 'overnight' | 'sleepiness' | 'unknown';

export class SleepData {
	id:string;
	loggedAt:Date;
	readonly type:SleepDataType = 'unknown';

	constructor() {
		//Assign a random (unique) ID. This may be useful for comparison (e.g., are two logged entries the same).
		this.id = nanoid();
		this.loggedAt = new Date();
	}

	summaryString():string {
		return 'Unknown sleep data';
	}

	dateString():string {
		return this.loggedAt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
	}

	get sortTime():Date {
		return this.loggedAt;
	}

	toJSON():any {
		return { id: this.id, type: this.type, loggedAt: this.loggedAt.toISOString() };
	}
}

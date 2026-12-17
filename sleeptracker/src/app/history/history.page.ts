import { Component, OnDestroy } from '@angular/core';
import {
	IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonSegment, IonSegmentButton,
	IonLabel, IonList, IonListHeader, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonNote,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, moon, trash, create, documentTextOutline, chevronForward } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SleepService } from '../services/sleep.service';
import { LogActionsService } from '../services/log-actions.service';
import { SleepData } from '../data/sleep-data';
import { OvernightSleepData, QUALITY_LABELS } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';
import { formatTime, relativeDayLabel } from '../utils/date-utils';

type Filter = 'all' | 'overnight' | 'sleepiness';

interface DayGroup {
	label:string;
	entries:SleepData[];
}

@Component({
	selector: 'app-history',
	templateUrl: './history.page.html',
	styleUrls: ['./history.page.scss'],
	imports: [
		IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonSegment, IonSegmentButton,
		IonLabel, IonList, IonListHeader, IonItem, IonItemSliding, IonItemOptions, IonItemOption, IonNote,
	],
})
export class HistoryPage implements OnDestroy {
	filter:Filter = 'all';
	groups:DayGroup[] = [];
	readonly qualityLabels = QUALITY_LABELS;
	readonly formatTime = formatTime;
	private sub:Subscription;

	constructor(public sleepService:SleepService, public actions:LogActionsService) {
		addIcons({ add, moon, trash, create, documentTextOutline, chevronForward });
		this.sub = this.sleepService.changes$.subscribe(() => this.buildGroups());
	}

	ngOnDestroy() {
		this.sub.unsubscribe();
	}

	onFilterChange(value:unknown) {
		this.filter = (value as Filter) ?? 'all';
		this.buildGroups();
	}

	private buildGroups() {
		const source:SleepData[] =
			this.filter === 'overnight' ? SleepService.AllOvernightData :
			this.filter === 'sleepiness' ? SleepService.AllSleepinessData :
			SleepService.AllSleepData;

		const groups:DayGroup[] = [];
		for (const entry of source) {
			const label = relativeDayLabel(entry.sortTime);
			const last = groups[groups.length - 1];
			if (last && last.label === label) {
				last.entries.push(entry);
			} else {
				groups.push({ label, entries: [entry] });
			}
		}
		this.groups = groups;
	}

	isNight(entry:SleepData):entry is OvernightSleepData {
		return entry instanceof OvernightSleepData;
	}

	asSleepiness(entry:SleepData):StanfordSleepinessData {
		return entry as StanfordSleepinessData;
	}

	asNight(entry:SleepData):OvernightSleepData {
		return entry as OvernightSleepData;
	}

	async edit(entry:SleepData, sliding?:IonItemSliding) {
		await sliding?.close();
		this.actions.edit(entry);
	}

	async remove(entry:SleepData, sliding?:IonItemSliding) {
		await sliding?.close();
		this.actions.deleteWithUndo(entry);
	}

	get emptyMessage():string {
		return this.filter === 'overnight' ? 'No nights logged yet.'
			: this.filter === 'sleepiness' ? 'No sleepiness logs yet.'
			: 'Nothing logged yet.';
	}
}

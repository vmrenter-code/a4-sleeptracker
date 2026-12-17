import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
	IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonList, IonItem, IonLabel,
	IonDatetime, IonDatetimeButton, IonModal, IonTextarea, IonIcon, ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircle, warning, moon, sunny, trashOutline } from 'ionicons/icons';
import { OvernightSleepData, QUALITY_LABELS } from '../../data/overnight-sleep-data';
import { SleepService } from '../../services/sleep.service';
import { toLocalIso } from '../../utils/date-utils';

export type SleepModalMode = 'new' | 'edit' | 'timer';

export interface ModalState {
	dirty:boolean;
}

const HOUR_MS = 60 * 60 * 1000;

@Component({
	selector: 'app-log-sleep-modal',
	templateUrl: './log-sleep-modal.component.html',
	styleUrls: ['./log-sleep-modal.component.scss'],
	imports: [
		FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonList, IonItem,
		IonLabel, IonDatetime, IonDatetimeButton, IonModal, IonTextarea, IonIcon,
	],
})
export class LogSleepModalComponent implements OnInit {
	@Input() mode:SleepModalMode = 'new';
	@Input() entry?:OvernightSleepData;
	@Input() timerStart?:Date;
	@Input() state:ModalState = { dirty: false };

	start = new Date();
	end = new Date();
	quality = 0;
	note = '';
	readonly qualityLabels = QUALITY_LABELS;
	readonly qualityOptions = [1, 2, 3, 4, 5];
	maxIso = toLocalIso(new Date(Date.now() + 60000));

	constructor(private modalCtrl:ModalController, private sleepService:SleepService) {
		addIcons({ alertCircle, warning, moon, sunny, trashOutline });
	}

	ngOnInit() {
		if (this.mode === 'edit' && this.entry) {
			this.start = new Date(this.entry.sleepStart);
			this.end = new Date(this.entry.sleepEnd);
			this.quality = this.entry.quality;
			this.note = this.entry.note;
		} else if (this.mode === 'timer' && this.timerStart) {
			this.start = new Date(this.timerStart);
			this.end = new Date();
		} else {
			this.setSmartDefaults();
		}
	}

	private setSmartDefaults() {
		const now = new Date();
		const usualBed = this.sleepService.averageBedtime(14);
		const usualWake = this.sleepService.averageWakeTime(14);

		const end = new Date(now);
		end.setHours(usualWake?.getHours() ?? 7, usualWake?.getMinutes() ?? 0, 0, 0);
		if (end > now) {
			end.setTime(now.getTime());
		}
		const start = new Date(end);
		start.setHours(usualBed?.getHours() ?? 23, usualBed?.getMinutes() ?? 0, 0, 0);
		if (start >= end) {
			start.setDate(start.getDate() - 1); // bedtime was the evening before
		}
		if (end.getTime() - start.getTime() > 16 * HOUR_MS || end.getTime() - start.getTime() < HOUR_MS) {
			start.setTime(end.getTime() - 8 * HOUR_MS);
		}
		this.start = start;
		this.end = end;
	}

	get title():string {
		if (this.mode === 'timer') {
			return new Date().getHours() < 12 ? 'Good Morning' : 'Welcome Back';
		}
		return this.mode === 'edit' ? 'Edit Night' : 'Log Sleep';
	}

	get startIso():string { return toLocalIso(this.start); }
	get endIso():string { return toLocalIso(this.end); }

	get durationMinutes():number {
		return Math.round((this.end.getTime() - this.start.getTime()) / 60000);
	}

	get durationText():string {
		return this.durationMinutes > 0 ? OvernightSleepData.formatMinutes(this.durationMinutes) : '–';
	}

	get errors():string[] {
		const errors:string[] = [];
		if (this.end <= this.start) {
			errors.push('Wake-up time needs to be after bedtime.');
		}
		if (this.end.getTime() > Date.now() + 60000) {
			errors.push("Wake-up time can't be in the future.");
		}
		if (this.durationMinutes > 24 * 60) {
			errors.push('That is longer than 24 hours. Check the dates.');
		}
		const overlap = SleepService.AllOvernightData.find(n =>
			n.id !== this.entry?.id && n.sleepStart < this.end && n.sleepEnd > this.start);
		if (overlap) {
			errors.push(`Overlaps a night you already logged (${overlap.dateString()}).`);
		}
		return errors;
	}

	get warnings():string[] {
		if (this.errors.length) {
			return [];
		}
		const warnings:string[] = [];
		if (this.durationMinutes < 60) {
			warnings.push('Less than an hour. Was this a nap?');
		} else if (this.durationMinutes > 16 * 60) {
			warnings.push('More than 16 hours. Double-check your times.');
		}
		return warnings;
	}

	onStartChange(value:string | string[] | null | undefined) {
		if (typeof value === 'string') {
			this.start = new Date(value);
			this.state.dirty = true;
		}
	}

	onEndChange(value:string | string[] | null | undefined) {
		if (typeof value === 'string') {
			this.end = new Date(value);
			this.state.dirty = true;
		}
	}

	setQuality(q:number) {
		// Tapping the selected rating again clears it (rating is optional).
		this.quality = this.quality === q ? 0 : q;
		this.state.dirty = true;
	}

	onNoteChange() {
		this.state.dirty = true;
	}

	cancel() {
		this.modalCtrl.dismiss(null, 'cancel');
	}

	save() {
		if (this.errors.length) {
			return;
		}
		const result = new OvernightSleepData(new Date(this.start), new Date(this.end), this.quality, this.note.trim());
		if (this.entry) {
			// Keep the same identity when editing so storage updates the existing record.
			result.id = this.entry.id;
			result.loggedAt = this.entry.loggedAt;
		}
		this.modalCtrl.dismiss(result, 'save');
	}

	remove() {
		this.modalCtrl.dismiss(this.entry, 'delete');
	}
}

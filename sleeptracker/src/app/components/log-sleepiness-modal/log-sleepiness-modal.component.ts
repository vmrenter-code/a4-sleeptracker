import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
	IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonList, IonItem, IonLabel,
	IonDatetime, IonDatetimeButton, IonModal, IonTextarea, IonIcon, IonChip, ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { time, trashOutline, checkmarkCircle } from 'ionicons/icons';
import { StanfordSleepinessData } from '../../data/stanford-sleepiness-data';
import { ModalState } from '../log-sleep-modal/log-sleep-modal.component';
import { toLocalIso } from '../../utils/date-utils';

@Component({
	selector: 'app-log-sleepiness-modal',
	templateUrl: './log-sleepiness-modal.component.html',
	styleUrls: ['./log-sleepiness-modal.component.scss'],
	imports: [
		FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonList, IonItem,
		IonLabel, IonDatetime, IonDatetimeButton, IonModal, IonTextarea, IonIcon, IonChip,
	],
})
export class LogSleepinessModalComponent implements OnInit {
	@Input() entry?:StanfordSleepinessData;
	@Input() preset?:number;
	@Input() state:ModalState = { dirty: false };

	value = 0;
	time = new Date();
	tags:string[] = [];
	note = '';

	readonly levels = [1, 2, 3, 4, 5, 6, 7];
	readonly shortLabels = StanfordSleepinessData.ShortLabels;
	readonly descriptions = StanfordSleepinessData.ScaleValues;
	readonly contextTags = StanfordSleepinessData.ContextTags;
	maxIso = toLocalIso(new Date(Date.now() + 60000));

	constructor(private modalCtrl:ModalController) {
		addIcons({ time, trashOutline, checkmarkCircle });
	}

	ngOnInit() {
		if (this.entry) {
			this.value = this.entry.loggedValue;
			this.time = new Date(this.entry.loggedAt);
			this.tags = [...this.entry.tags];
			this.note = this.entry.note;
		} else if (this.preset) {
			this.value = this.preset;
		}
	}

	get isEdit():boolean {
		return !!this.entry;
	}

	get timeIso():string {
		return toLocalIso(this.time);
	}

	get isFuture():boolean {
		return this.time.getTime() > Date.now() + 60000;
	}

	get canSave():boolean {
		return this.value >= 1 && this.value <= 7 && !this.isFuture;
	}

	select(level:number) {
		this.value = level;
		this.state.dirty = true;
	}

	toggleTag(tag:string) {
		this.tags = this.tags.includes(tag) ? this.tags.filter(t => t !== tag) : [...this.tags, tag];
		this.state.dirty = true;
	}

	onTimeChange(value:string | string[] | null | undefined) {
		if (typeof value === 'string') {
			this.time = new Date(value);
			this.state.dirty = true;
		}
	}

	onNoteChange() {
		this.state.dirty = true;
	}

	cancel() {
		this.modalCtrl.dismiss(null, 'cancel');
	}

	save() {
		if (!this.canSave) {
			return;
		}
		const result = new StanfordSleepinessData(this.value, new Date(this.time), [...this.tags], this.note.trim());
		if (this.entry) {
			result.id = this.entry.id;
		}
		this.modalCtrl.dismiss(result, 'save');
	}

	remove() {
		this.modalCtrl.dismiss(this.entry, 'delete');
	}
}
